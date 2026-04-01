import { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const url = request.nextUrl.searchParams.get("url");

  if (!url) {
    return new Response('Missing "url" query parameter', { status: 400 });
  }

  try {
    const parsedUrl = new URL(url);

    if (!["http:", "https:"].includes(parsedUrl.protocol)) {
      return new Response("Only http/https stream URLs are supported.", { status: 400 });
    }

    // Use a long timeout and stream the response body directly through.
    // AbortSignal.timeout must NOT be used here — MJPEG/streams never "finish".
    const upstream = await fetch(parsedUrl.toString(), {
      cache: "no-store",
      // No timeout: MJPEG streams are infinite — let the client disconnect naturally.
    });

    if (!upstream.ok) {
      return new Response(
        `Upstream camera returned HTTP ${upstream.status}`,
        { status: upstream.status }
      );
    }

    const contentType = upstream.headers.get("content-type") ?? "application/octet-stream";

    // Pipe the entire response body (works for both MJPEG and static images)
    return new Response(upstream.body, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "no-store, no-cache, must-revalidate",
        "Access-Control-Allow-Origin": "*",
        "Cross-Origin-Resource-Policy": "cross-origin",
        // Allow browser canvas to read the pixels (needed for frame extraction)
        "Cross-Origin-Embedder-Policy": "require-corp",
      },
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error("[Stream Proxy] Error:", msg);
    return new Response(`Proxy error: ${msg}`, { status: 502 });
  }
}
