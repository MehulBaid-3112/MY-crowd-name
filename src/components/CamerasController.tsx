'use client';

import { useEffect, useCallback } from 'react';
import type { Camera } from '@/types';
import { detectPersonCount } from '@/utils/yoloApi';

/**
 * Headless background component.
 * Polls the real YOLOv8 Flask server (app.py) every 2 s for ALL cameras.
 * Falls back gracefully (returns last-known count) if server is unreachable.
 *
 * NOTE: No live frame is sent from here — the accurate pixel-level count
 * comes from LiveFeedModal when it's open. This keeps the dashboard counts
 * alive between modal sessions using the server's last valid result.
 */
export default function CamerasController({
  cameras,
  onCountUpdate,
}: {
  cameras: Camera[];
  onCountUpdate: (id: string, count: number) => void;
}) {
  const tick = useCallback(async () => {
    const results = await Promise.all(
      cameras.map(async (cam) => {
        try {
          // useMock=false → tries real local Flask server on port 5000
          // Empty frameData → server returns 0, yoloApi.ts returns last-known count
          const count = await detectPersonCount('', false, cam.id);
          return { id: cam.id, count };
        } catch (err) {
          console.error('[CamerasController] YOLO error for', cam.name, err);
          return null;
        }
      })
    );

    // Call state updates synchronously so React 18 batches them into a single render,
    // making the section totals on the cards accurate rather than staggered.
    for (const res of results) {
      if (res) {
        onCountUpdate(res.id, res.count);
      }
    }
  }, [cameras, onCountUpdate]);

  useEffect(() => {
    if (cameras.length === 0) return;
    let isActive = true;

    const poll = async () => {
      if (!isActive) return;
      await tick();
      if (isActive) {
        setTimeout(poll, 1000);
      }
    };

    poll();

    return () => {
      isActive = false;
    };
  }, [tick, cameras.length]);

  return null;
}
