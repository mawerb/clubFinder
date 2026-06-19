"use client";

interface FirstRunModalProps {
  open: boolean;
  onAcknowledge: () => void;
}

export function FirstRunModal({ open, onAcknowledge }: FirstRunModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="first-run-title"
    >
      <div className="w-full max-w-lg rounded-xl border border-[var(--color-border-strong)] bg-[var(--color-bg-elev)] p-6 shadow-2xl">
        <h2
          id="first-run-title"
          className="text-xl font-semibold tracking-tight"
        >
          Use responsibly
        </h2>
        <div className="mt-4 space-y-3 text-sm text-[var(--color-text-muted)]">
          <p>
            This is a local tool that reads CampusLink&rsquo;s public
            organization directory. It only fetches information already
            visible on the school&rsquo;s public website &mdash; no login,
            no scraping of private pages.
          </p>
          <p>
            By using it you agree to:
          </p>
          <ul className="list-disc space-y-1 pl-5">
            <li>Respect each school&rsquo;s terms of service.</li>
            <li>
              Treat contact emails responsibly &mdash; no spam, no bulk
              unsolicited outreach.
            </li>
            <li>
              Sanity-check Instagram handles before reaching out; the
              extraction is best-effort.
            </li>
          </ul>
        </div>
        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onAcknowledge}
            className="rounded-md bg-[var(--color-accent)] px-4 py-2 text-sm font-medium text-white transition hover:bg-[var(--color-accent-hover)]"
          >
            I understand
          </button>
        </div>
      </div>
    </div>
  );
}
