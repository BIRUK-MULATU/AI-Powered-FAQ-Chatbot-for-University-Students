import { neonConfig } from "@neondatabase/serverless";
import { PrismaNeon } from "@prisma/adapter-neon";
import { Prisma, PrismaClient } from "@prisma/client";
import ws from "ws";

// Node's native WebSocket (used by @neondatabase/serverless by default on
// Node 22+) intermittently throws an unhandled `ErrorEvent` against Neon's
// connection proxy, crashing the request. The `ws` package is the
// Neon-recommended, battle-tested implementation for Node environments.
neonConfig.webSocketConstructor = ws;

function createPrismaClient() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set");
  }
  const adapter = new PrismaNeon(
    // Plain requests to the Neon host have measured 4-5s round trips on a
    // degraded connection; a WebSocket handshake needs more than a GET, so
    // this must stay well above that to avoid cutting off a connection that
    // would have succeeded. Still well short of the OS's default TCP
    // timeout (~30s), so the retry wrapper below still gets to try again.
    { connectionString, connectionTimeoutMillis: 15000 },
    {
      // Without this, a dropped pooled connection (e.g. the Neon compute
      // waking from idle) emits an 'error' event on the underlying Pool
      // with no listener attached, which Node treats as an uncaught
      // exception and crashes the in-flight request.
      onPoolError: (err) => {
        console.error("[neon] pool error (connection will be retried):", err);
      },
    },
  );
  return new PrismaClient({ adapter });
}

// A deny-list, not an allow-list: connection failures over an unstable
// network show up in many shapes (ETIMEDOUT, ErrorEvent, or even an opaque
// "[object Object]" from the Neon driver), too many to match by keyword
// reliably. Only Prisma's own well-defined query errors — a constraint
// violation, bad input — are excluded, since those are deterministic and
// retrying them just wastes time. Everything else is treated as a
// connectivity blip worth retrying.
function isRetryableConnectionError(err: unknown): boolean {
  return !(
    err instanceof Prisma.PrismaClientKnownRequestError ||
    err instanceof Prisma.PrismaClientValidationError
  );
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function withConnectionRetry(client: PrismaClient) {
  return client.$extends({
    name: "retry-on-connection-error",
    query: {
      async $allOperations({ args, query }) {
        const maxAttempts = 3;
        for (let attempt = 1; attempt <= maxAttempts; attempt++) {
          try {
            return await query(args);
          } catch (err) {
            if (attempt === maxAttempts || !isRetryableConnectionError(err)) {
              throw err;
            }
            console.warn(
              `[prisma] query failed on attempt ${attempt}/${maxAttempts}, retrying:`,
              err instanceof Error ? err.message : err,
            );
            await sleep(400 * attempt);
          }
        }
        throw new Error("unreachable");
      },
    },
  });
}

declare global {
  var prismaGlobal: ReturnType<typeof withConnectionRetry> | undefined;
}

export const prisma = globalThis.prismaGlobal ?? withConnectionRetry(createPrismaClient());

if (process.env.NODE_ENV !== "production") {
  globalThis.prismaGlobal = prisma;
}
