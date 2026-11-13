import { ChevronLeft, ChevronRight } from "lucide-react";

export function AuthIllustration({
  quote = "Finally, an assistant my students actually trust.",
  source = "Dean of Student Affairs",
}: {
  quote?: string;
  source?: string;
}) {
  return (
    <div className="relative h-full w-full overflow-hidden bg-[linear-gradient(165deg,oklch(0.42_0.1_280)_0%,oklch(0.5_0.14_300)_38%,oklch(0.68_0.13_40)_78%,oklch(0.78_0.12_70)_100%)]">
      {/* stars */}
      <div
        className="absolute inset-0 opacity-70"
        style={{
          backgroundImage:
            "radial-gradient(1.5px 1.5px at 20% 18%, white, transparent), radial-gradient(1.5px 1.5px at 65% 10%, white, transparent), radial-gradient(1px 1px at 80% 22%, white, transparent), radial-gradient(1px 1px at 40% 8%, white, transparent), radial-gradient(1.5px 1.5px at 90% 30%, white, transparent)",
        }}
      />

      {/* glowing sun/moon */}
      <div className="absolute left-1/2 top-[22%] size-28 -translate-x-1/2 rounded-full bg-[radial-gradient(circle,oklch(0.95_0.05_70)_0%,oklch(0.9_0.1_60/0.5)_45%,transparent_72%)]" />

      {/* hill silhouettes */}
      <svg className="absolute inset-x-0 bottom-0 h-2/3 w-full" viewBox="0 0 400 300" preserveAspectRatio="none">
        <path d="M0 160 L60 120 L130 170 L200 100 L260 150 L330 110 L400 150 L400 300 L0 300 Z" fill="oklch(0.3 0.08 280 / 0.55)" />
        <path d="M0 210 L80 170 L150 215 L230 160 L300 205 L400 175 L400 300 L0 300 Z" fill="oklch(0.22 0.06 280 / 0.75)" />
        <path d="M0 250 L90 225 L180 260 L260 220 L400 245 L400 300 L0 300 Z" fill="oklch(0.16 0.045 280 / 0.9)" />
      </svg>

      {/* caption card */}
      <div className="absolute inset-x-6 bottom-6 rounded-2xl bg-black/25 p-4 text-white backdrop-blur-sm ring-1 ring-white/10">
        <p className="text-sm font-medium leading-snug">&ldquo;{quote}&rdquo;</p>
        <p className="mt-1 text-xs text-white/70">{source}</p>
        <div className="mt-3 flex items-center justify-between">
          <div className="flex gap-1.5">
            <span className="size-1.5 rounded-full bg-white/90" />
            <span className="size-1.5 rounded-full bg-white/40" />
          </div>
          <div className="flex gap-1.5">
            <span className="flex size-6 items-center justify-center rounded-full bg-white/15 text-white/80">
              <ChevronLeft className="size-3.5" />
            </span>
            <span className="flex size-6 items-center justify-center rounded-full bg-white/15 text-white/80">
              <ChevronRight className="size-3.5" />
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
