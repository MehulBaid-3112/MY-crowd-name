/**
 * YOLO / Object Detection API Utility
 * ─────────────────────────────────────────────────────────────
 * REAL MODE (default):
 *   Sends a base64 JPEG frame to your local YOLOv8 Flask server
 *   running at http://localhost:5000/detect  (app.py).
 *   Returns the exact person count from real YOLOv8 inference.
 *
 * MOCK MODE (fallback / no Python server):
 *   Set  useMock = true  in the call sites, or if the fetch fails
 *   we gracefully fall back to a smooth simulated count.
 * ─────────────────────────────────────────────────────────────
 */

/** URL of your local Flask/YOLOv8 server */
const getLocalYoloEndpoint = () => {
  if (process.env.NEXT_PUBLIC_YOLO_URL) {
    return `${process.env.NEXT_PUBLIC_YOLO_URL}/detect`;
  }
  if (typeof window !== 'undefined') {
    const host = window.location.hostname === 'localhost' ? '127.0.0.1' : window.location.hostname;
    return `http://${host}:5000/detect`;
  }
  return 'http://127.0.0.1:5000/detect';
};

// Per-camera smoothed count state (keeps fluctuation natural in mock mode)
const _mockState: Record<string, number> = {};

async function callLocalYolo(frameDataUrl: string): Promise<number> {
  const endpoint = getLocalYoloEndpoint();
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ image: frameDataUrl }),
  });

  if (!response.ok) {
    throw new Error(`YOLO server returned ${response.status}`);
  }

  const data = await response.json();

  if (typeof data.personCount !== 'number') {
    throw new Error('Unexpected response format from YOLO server');
  }

  return data.personCount;
}

function smoothedMockCount(cameraId: string): number {
  const prev = _mockState[cameraId] ?? Math.floor(Math.random() * 20) + 10;
  // Walk ±3 each tick so it looks like a real sensor
  const delta = Math.floor(Math.random() * 7) - 3;
  const next = Math.max(0, Math.min(60, prev + delta));
  _mockState[cameraId] = next;
  return next;
}

export async function detectPersonCount(
  frameDataUrl: string,
  useMock = false,
  cameraId = 'default'
): Promise<number> {
  // ── Real YOLOv8 path ─────────────────────────────────────────
  if (!useMock) {
    // Only send a real frame; if no frame captured yet, skip
    if (!frameDataUrl) return _mockState[cameraId] ?? 0;

    try {
      const count = await callLocalYolo(frameDataUrl);
      _mockState[cameraId] = count; // sync mock state so fallback is smooth
      return count;
    } catch (err) {
      console.warn(
        '[YOLO] Could not reach local server — is app.py running?',
        (err as Error).message
      );
      // Graceful fallback: return last known count (no wild jumps)
      return _mockState[cameraId] ?? 0;
    }
  }

  // ── Mock / Demo path ─────────────────────────────────────────
  await new Promise((r) => setTimeout(r, 400 + Math.random() * 300));
  return smoothedMockCount(cameraId);
}
