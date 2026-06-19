import { NextRequest } from "next/server";
import { scrapeSchool } from "@/lib/campuslink";
import { parseSchoolHost } from "@/lib/parseUrl";
import type { SseEvent } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function sseChunk(event: SseEvent): string {
  return `data: ${JSON.stringify(event)}\n\n`;
}

export async function GET(req: NextRequest) {
  const url = req.nextUrl.searchParams.get("url") ?? "";

  let parsed: { schoolKey: string; baseUrl: string };
  try {
    parsed = parseSchoolHost(url);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Invalid URL.";
    return new Response(
      `data: ${JSON.stringify({ type: "error", message })}\n\n`,
      {
        status: 400,
        headers: {
          "Content-Type": "text/event-stream",
          "Cache-Control": "no-cache, no-transform",
        },
      }
    );
  }

  const encoder = new TextEncoder();
  const ac = new AbortController();
  req.signal.addEventListener("abort", () => ac.abort());

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: SseEvent) => {
        try {
          controller.enqueue(encoder.encode(sseChunk(event)));
        } catch {
          // controller closed (client disconnected)
        }
      };

      const heartbeat = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(": ping\n\n"));
        } catch {
          clearInterval(heartbeat);
        }
      }, 15000);

      try {
        await scrapeSchool({
          baseUrl: parsed.baseUrl,
          schoolHost: parsed.schoolKey,
          signal: ac.signal,
          onEvent: send,
        });
      } catch (err) {
        if (!(err instanceof DOMException && err.name === "AbortError")) {
          send({
            type: "error",
            message: err instanceof Error ? err.message : "Scrape failed.",
          });
        }
      } finally {
        clearInterval(heartbeat);
        try {
          controller.close();
        } catch {
          // already closed
        }
      }
    },
    cancel() {
      ac.abort();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
