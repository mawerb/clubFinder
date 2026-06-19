"use client";

import type { ScrapedOrg } from "@/lib/types";
import type { ColumnOptions } from "@/lib/markdown";

interface ResultsTableProps {
  orgs: ScrapedOrg[];
  host: string;
  columns: ColumnOptions;
}

function profileUrl(host: string, websiteKey: string | null): string | null {
  if (!websiteKey) return null;
  return `https://${host}/organization/${websiteKey}`;
}

export function ResultsTable({ orgs, host, columns }: ResultsTableProps) {
  if (orgs.length === 0) {
    return (
      <div className="rounded-md border border-dashed border-[var(--color-border)] bg-[var(--color-bg-elev)] p-6 text-center text-sm text-[var(--color-text-dim)]">
        No organizations match the current filters.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-elev)]">
      <table className="w-full min-w-[700px] table-fixed text-left text-sm">
        <thead className="bg-[var(--color-bg-elev-2)] text-xs uppercase tracking-wider text-[var(--color-text-muted)]">
          <tr>
            <Th className="w-[28%]">Name</Th>
            <Th className="w-[16%]">Instagram</Th>
            <Th className="w-[24%]">Email</Th>
            {columns.instagramSource && <Th className="w-[10%]">IG Source</Th>}
            {columns.category && <Th className="w-[20%]">Category</Th>}
            {columns.campusLinkUrl && <Th className="w-[14%]">Profile</Th>}
            <Th className="w-[10%]">Type</Th>
          </tr>
        </thead>
        <tbody>
          {orgs.map((o) => {
            const url = profileUrl(host, o.websiteKey);
            return (
              <tr
                key={o.id}
                className="border-t border-[var(--color-border)] transition hover:bg-[var(--color-bg-elev-2)]"
              >
                <Td className="font-medium text-[var(--color-text)]">
                  {o.name}
                </Td>
                <Td>
                  {o.instagramHandle ? (
                    <a
                      href={`https://instagram.com/${o.instagramHandle}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[var(--color-accent)] hover:underline"
                    >
                      @{o.instagramHandle}
                    </a>
                  ) : (
                    <span className="text-[var(--color-text-dim)]">—</span>
                  )}
                </Td>
                <Td>
                  {o.email ? (
                    <a
                      href={`mailto:${o.email}`}
                      className="text-[var(--color-text)] hover:underline"
                    >
                      {o.email}
                    </a>
                  ) : (
                    <span className="text-[var(--color-text-dim)]">—</span>
                  )}
                </Td>
                {columns.instagramSource && (
                  <Td>
                    <span className="text-[var(--color-text-muted)]">
                      {o.instagramSource ?? "—"}
                    </span>
                  </Td>
                )}
                {columns.category && (
                  <Td>
                    <span className="text-[var(--color-text-muted)]">
                      {o.categoryNames.join(", ") || "—"}
                    </span>
                  </Td>
                )}
                {columns.campusLinkUrl && (
                  <Td>
                    {url ? (
                      <a
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[var(--color-accent)] hover:underline"
                      >
                        Open
                      </a>
                    ) : (
                      <span className="text-[var(--color-text-dim)]">—</span>
                    )}
                  </Td>
                )}
                <Td className="text-[var(--color-text-muted)]">
                  {o.organizationType}
                </Td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function Th({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <th className={`px-3 py-2 font-medium ${className ?? ""}`}>{children}</th>
  );
}

function Td({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <td className={`truncate px-3 py-2 align-top ${className ?? ""}`}>
      {children}
    </td>
  );
}
