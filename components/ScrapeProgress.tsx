"use client";

export interface ScrapeProgressState {
  phase: "idle" | "listing" | "fetching" | "complete" | "error" | "cancelled";
  total: number;
  done: number;
  failures: number;
  concurrency: number;
  slowdownReason: string | null;
  errorMessage: string | null;
}

export const initialProgress: ScrapeProgressState = {
  phase: "idle",
  total: 0,
  done: 0,
  failures: 0,
  concurrency: 8,
  slowdownReason: null,
  errorMessage: null,
};

interface ScrapeProgressProps {
  state: ScrapeProgressState;
}

export function ScrapeProgress({ state }: ScrapeProgressProps) {
  if (state.phase === "idle") return null;

  if (state.phase === "error") {
    return (
      <div className="rounded-md border border-[var(--color-danger)]/40 bg-[var(--color-danger)]/10 px-4 py-3 text-sm text-[var(--color-danger)]">
        {state.errorMessage ?? "Something went wrong."}
      </div>
    );
  }

  const pct =
    state.total > 0 ? Math.min(100, (state.done / state.total) * 100) : 0;

  const label =
    state.phase === "listing"
      ? "Listing organizations…"
      : state.phase === "fetching"
        ? `Fetching details ${state.done}/${state.total}`
        : state.phase === "cancelled"
          ? `Cancelled — kept ${state.done} of ${state.total}`
          : `Done — ${state.total} organizations`;

  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between text-sm">
        <span className="text-[var(--color-text)]">{label}</span>
        <span className="text-[var(--color-text-dim)]">
          {state.failures > 0 && `${state.failures} failed · `}
          concurrency {state.concurrency}
        </span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--color-bg-elev-2)]">
        <div
          className="h-full bg-[var(--color-accent)] transition-all duration-200"
          style={{ width: `${pct}%` }}
        />
      </div>
      {state.slowdownReason && state.phase === "fetching" && (
        <p className="text-xs text-[var(--color-warning)]">
          Slowing down due to {state.slowdownReason}.
        </p>
      )}
    </div>
  );
}
