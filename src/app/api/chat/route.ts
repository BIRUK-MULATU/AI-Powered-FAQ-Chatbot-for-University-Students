import { streamText, type ModelMessage } from "ai";

import { requireUser } from "@/lib/security/authz";
import { checkRateLimit, RateLimitError } from "@/lib/security/rate-limit";
import { handleApiError } from "@/lib/security/handle-api-error";
import { chatRequestSchema } from "@/lib/validation/schemas";
import { chatModel } from "@/lib/ai/client";
import { generateQueryEmbedding } from "@/lib/ai/embeddings";
import { buildSystemPrompt } from "@/lib/ai/prompts";
import { searchSimilarChunks } from "@/lib/vector-search";
import {
  getChatbotConfig,
  getOrCreateConversation,
  saveUserMessage,
  saveAssistantMessage,
  touchConversation,
  logAiUsage,
  countTodayAiUsage,
  getConversation,
} from "@/services/chat-service";

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    checkRateLimit(`chat:${user.id}`, 20, 5 * 60 * 1000);

    const body = await request.json();
    const { conversationId, message } = chatRequestSchema.parse(body);

    const config = await getChatbotConfig();
    const usedToday = await countTodayAiUsage(user.id);
    if (usedToday >= config.aiUsageLimitPerDay) {
      throw new RateLimitError("You've reached today's AI usage limit. Please try again tomorrow.");
    }

    const conversation = await getOrCreateConversation(user.id, conversationId, message);

    // History prior to this turn, for short-term conversational memory.
    const existing = await getConversation(user.id, conversation.id);
    const history: ModelMessage[] = (existing?.messages ?? [])
      .slice(-10)
      .map((m) => ({ role: m.role === "USER" ? "user" : "assistant", content: m.content }));

    await saveUserMessage(conversation.id, message);

    const queryEmbedding = await generateQueryEmbedding(message);
    const chunks = await searchSimilarChunks(queryEmbedding, {
      topK: config.retrievalTopK,
      minScore: config.retrievalMinScore,
    });

    const systemPrompt = buildSystemPrompt(chunks, config.welcomeMessage);

    const result = streamText({
      model: chatModel(config.modelName),
      system: systemPrompt,
      messages: [...history, { role: "user", content: message }],
      onEnd: async ({ text, usage }) => {
        await saveAssistantMessage(conversation.id, text, chunks);
        await touchConversation(conversation.id);
        await logAiUsage({
          userId: user.id,
          conversationId: conversation.id,
          promptTokens: usage.inputTokens ?? 0,
          completionTokens: usage.outputTokens ?? 0,
          model: config.modelName,
        });
      },
    });

    const citationsPayload = Buffer.from(
      JSON.stringify(
        chunks.map((c) => ({
          documentId: c.documentId,
          documentTitle: c.documentTitle,
          pageNumber: c.pageNumber,
          sectionTitle: c.sectionTitle,
          excerpt: c.content.slice(0, 280),
          score: c.score,
        })),
      ),
    ).toString("base64");

    return result.toTextStreamResponse({
      headers: {
        "x-uniassist-conversation-id": conversation.id,
        "x-uniassist-citations": citationsPayload,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
