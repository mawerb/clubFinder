"use client";

import { useCallback, useRef, useState } from "react";
import {
  initialProgress,
  type ScrapeProgressState,
} from "@/components/ScrapeProgress";
import type { ScrapeResult, ScrapedOrg, FailedOrg, SseEvent } from "./types";

interface UseScrapeOptions {
  onComplete: (result: ScrapeResult) => void;
}

interface ScrapeHookValue {
  progress: ScrapeProgressState;
  isScraping: boolean;
  start: (url: string) => void;
  cancel: () => void;
}

export function useScrape({ onComplete }: UseScrapeOptions): ScrapeHookValue {
  const [progress, setProgress] = useState<ScrapeProgressState>(initialProgress);
  const [isScraping, setIsScraping] = useState(false);
  const esRef = useRef<EventSource | null>(null);

  // Track partial state so we can salvage on cancel.
  const stateRef = useRef<{
    schoolHost: string;
    orgs: ScrapedOrg[];
    failed: FailedOrg[];
    total: number;
  }>({ schoolHost: "", orgs: [], failed: [], total: 0 });

  const finalize = useCallback(() => {
    esRef.current?.close();
    esRef.current = null;
    setIsScraping(false);
  }, []);

  const cancel = useCallback(() => {
    if (!esRef.current) return;
    finalize();

    // We don't have full per-org orgs from SSE (events only carry counts),
    // so partial cancel just stops the stream and leaves whatever we have.
    setProgress((p) => ({ ...p, phase: "cancelled" }));
  }, [finalize]);

  const start = useCallback(
    (url: string) => {
      esRef.current?.close();
      stateRef.current = { schoolHost: "", orgs: [], failed: [], total: 0 };
      setProgress({
        ...initialProgress,
        phase: "listing",
      });
      setIsScraping(true);

      const streamUrl = `/api/scrape?url=${encodeURIComponent(url)}`;
      const es = new EventSource(streamUrl);
      esRef.current = es;

      es.onmessage = (msg) => {
        let event: SseEvent;
        try {
          event = JSON.parse(msg.data) as SseEvent;
        } catch {
          return;
        }
        switch (event.type) {
          case "host":
            stateRef.current.schoolHost = event.schoolHost;
            break;
          case "listing":
            stateRef.current.total = event.total;
            setProgress((p) => ({
              ...p,
              phase: "listing",
              total: event.total,
            }));
            break;
          case "fetching":
            setProgress((p) => ({
              ...p,
              phase: "fetching",
              done: event.done,
              total: event.total,
              failures: event.failures,
            }));
            break;
          case "slowdown":
            setProgress((p) => ({
              ...p,
              concurrency: event.concurrency,
              slowdownReason: event.reason,
            }));
            break;
          case "speedup":
            setProgress((p) => ({
              ...p,
              concurrency: event.concurrency,
              slowdownReason: null,
            }));
            break;
          case "complete":
            stateRef.current.orgs = event.result.orgs;
            stateRef.current.failed = event.result.failedOrgs;
            setProgress((p) => ({
              ...p,
              phase: "complete",
              done: event.result.totalOrgs,
              total: event.result.totalOrgs,
              failures: event.result.failedOrgs.length,
              slowdownReason: null,
            }));
            onComplete(event.result);
            finalize();
            break;
          case "error":
            setProgress((p) => ({
              ...p,
              phase: "error",
              errorMessage: event.message,
            }));
            finalize();
            break;
        }
      };

      es.onerror = () => {
        // EventSource auto-reconnects on transient errors; only surface a
        // failure if we never received a complete event. Closing here
        // ensures we don't loop forever if the route returns 400.
        if (esRef.current === es) {
          if (
            // Only show error if we haven't already finished or user cancelled
            progress.phase !== "complete" &&
            progress.phase !== "cancelled"
          ) {
            setProgress((p) =>
              p.phase === "complete" || p.phase === "cancelled"
                ? p
                : {
                    ...p,
                    phase: "error",
                    errorMessage:
                      p.errorMessage ?? "Connection lost during scrape.",
                  }
            );
          }
          finalize();
        }
      };
    },
    [finalize, onComplete, progress.phase]
  );

  return { progress, isScraping, start, cancel };
}
