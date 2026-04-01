'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { X, Users, Activity, AlertTriangle, Video } from 'lucide-react';
import type { Camera } from '@/types';
import { detectPersonCount } from '@/utils/yoloApi';

interface Props {
  camera: Camera;
  onClose: () => void;
  onCountUpdate: (id: string, count: number) => void;
}

/**
 * Resolve the correct display URL for a camera stream:
 *  • rtsp://  → Python Flask /stream bridge on port 5000
 *               (OpenCV reads it, re-serves as MJPEG)
 *  • http(s):// → Next.js /api/proxy (adds CORS headers & transparently pipes)
 *  • empty   → empty string (webcam mode)
 */
function resolveStreamSrc(url: string): string {
  if (!url) return '';
  
  if (process.env.NEXT_PUBLIC_YOLO_URL) {
    return `${process.env.NEXT_PUBLIC_YOLO_URL}/stream?url=${encodeURIComponent(url)}`;
  }

  // Route ALL streams (RTSP and HTTP) through the Python Flask bridge!
  // Next.js Turbopack dev server buffers infinite streams (fetch), which breaks MJPEG.
  // Flask's stream_with_context works perfectly.
  let host = typeof window !== 'undefined' ? window.location.hostname : '127.0.0.1';
  if (host === 'localhost') host = '127.0.0.1';
  return `http://${host}:5000/stream?url=${encodeURIComponent(url)}`;
}


export default function LiveFeedModal({ camera, onClose, onCountUpdate }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const imgRef   = useRef<HTMLImageElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [count, setCount]     = useState<number | null>(null);
  const [error, setError]     = useState<string | null>(null);
  const [ready, setReady]     = useState(false);
  const [ts, setTs]           = useState('');
  const [yoloMode, setYoloMode] = useState<'real' | 'fallback'>('real');

  // ── Webcam init ──────────────────────────────────────────────
  useEffect(() => {
    if (!camera.useWebcam) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setReady(true);
      return;
    }

    navigator.mediaDevices
      .getUserMedia({ video: { width: 1280, height: 720 }, audio: false })
      .then((stream) => {
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.onloadedmetadata = () => setReady(true);
        }
      })
      .catch(() =>
        setError(
          'Webcam access denied. Click the camera icon in your browser address bar → Allow, then try again.'
        )
      );

    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, [camera.useWebcam]);

  // ── Frame extraction + YOLO call every 2 s ───────────────────
  const processFrame = useCallback(async () => {
    let frameData = '';
    const canvas = canvasRef.current;

    if (canvas) {
      const ctx = canvas.getContext('2d');

      if (camera.useWebcam && videoRef.current && videoRef.current.readyState >= 2 && videoRef.current.videoWidth > 0) {
        // Webcam → draw from <video>
        canvas.width  = videoRef.current.videoWidth;
        canvas.height = videoRef.current.videoHeight;
        ctx?.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
        try {
          frameData = canvas.toDataURL('image/jpeg', 0.95);
        } catch {
          // Canvas tainted — shouldn't happen for webcam
        }
      } else if (!camera.useWebcam && imgRef.current && imgRef.current.naturalWidth > 0) {
        // Stream URL proxied through /api/proxy → canvas reads are allowed
        canvas.width  = imgRef.current.naturalWidth  || 640;
        canvas.height = imgRef.current.naturalHeight || 480;
        try {
          ctx?.drawImage(imgRef.current, 0, 0, canvas.width, canvas.height);
          frameData = canvas.toDataURL('image/jpeg', 0.95);
        } catch {
          // Still tainted? Fall through with empty frame
          frameData = '';
        }
      }
    }

    try {
      const result = await detectPersonCount(frameData, false, camera.id);
      setCount(result);
      setYoloMode('real');
      onCountUpdate(camera.id, result);
    } catch {
      // yoloApi handles internally
    }
    setTs(new Date().toLocaleTimeString());
  }, [camera.id, camera.useWebcam, onCountUpdate]);

  useEffect(() => {
    if (!ready || !!error) return;
    let isActive = true;

    const poll = async () => {
      if (!isActive) return;
      // eslint-disable-next-line react-hooks/set-state-in-effect
      await processFrame();
      if (isActive) {
        setTimeout(poll, 1000);
      }
    };

    poll();

    return () => {
      isActive = false;
    };
  }, [ready, error, processFrame]);

  // ── Stream URL to use ────────────────────────────────────────
  // Always proxy to fix CORS + enable canvas frame reads
  const streamSrc = camera.streamUrl ? resolveStreamSrc(camera.streamUrl) : '';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(12px)' }}
    >
      <div className="w-full max-w-4xl glass-card rounded-2xl overflow-hidden shadow-2xl">

        {/* ── Header ──────────────────────────────────────────── */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/5 bg-black/30">
          <div className="flex items-center gap-3">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-500" />
            </span>
            <p className="font-semibold text-sm">{camera.name}</p>
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-zinc-400 uppercase tracking-wider">
              {camera.category}
            </span>
          </div>
          <button
            id="live-feed-close-btn"
            onClick={onClose}
            className="p-1.5 rounded-full text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* ── Video area ──────────────────────────────────────── */}
        <div className="relative aspect-video bg-black flex items-center justify-center">

          {error ? (
            <div className="flex flex-col items-center gap-4 p-8 max-w-lg text-center">
              <AlertTriangle className="w-14 h-14 text-red-500 mb-2" />
              <h3 className="text-xl font-bold text-white">Connection Failed</h3>
              
              {camera.useWebcam ? (
                <div className="text-sm text-zinc-300 space-y-3 bg-red-500/10 p-5 rounded-xl border border-red-500/20 text-left">
                  <p className="font-semibold text-red-400">Your laptop webcam is currently locked or blocked.</p>
                  <ol className="list-decimal pl-4 space-y-1">
                    <li>Close any other apps using the camera (Zoom, Teams, Discord, Windows Camera).</li>
                    <li>Check browser permissions (Click the 🔒 icon in the URL bar and ensure Camera is &quot;Allowed&quot;).</li>
                    <li>Refresh this page or recreate the camera.</li>
                  </ol>
                  <p className="text-xs text-zinc-500 mt-2 font-mono">{error}</p>
                </div>
              ) : (
                <div className="text-sm text-zinc-300 space-y-3 bg-red-500/10 p-5 rounded-xl border border-red-500/20 text-left">
                  <p className="font-semibold text-red-400">The stream URL could not be reached.</p>
                  <p><strong>Attempted URL:</strong> <code className="bg-black/50 px-2 py-1 rounded">{camera.streamUrl}</code></p>
                  <ol className="list-decimal pl-4 space-y-1">
                    <li>If using IP Webcam (phone), verify your laptop and phone are on the <strong>exact same WiFi network</strong>.</li>
                    <li>Open that URL in a new browser tab to see if it even works.</li>
                    <li>For IP Webcam, ensure the URL ends with <code>/video</code>.</li>
                  </ol>
                </div>
              )}
            </div>
          ) : camera.useWebcam ? (
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover"
            />
          ) : (
            /*
             * MJPEG / static stream — routed through /api/proxy so:
             *  • CORS is handled server-side
             *  • Canvas can read pixels for YOLO frame extraction
             *  crossOrigin="anonymous" is required for canvas.toDataURL to work
             */
            // eslint-disable-next-line @next/next/no-img-element
            <img
              ref={imgRef}
              src={streamSrc}
              alt="Live stream"
              crossOrigin="anonymous"
              className="w-full h-full object-cover"
              onLoad={() => setReady(true)}
              onError={() =>
                setError(
                  'Stream failed to load. Verify the URL is correct and the camera is reachable. ' +
                  'RTSP streams are not supported directly — use an MJPEG or HTTP stream URL.'
                )
              }
            />
          )}

          {/* Hidden canvas for frame extraction */}
          <canvas ref={canvasRef} className="hidden" />

          {/* ── Overlay: YOLO count ─────────────────────────── */}
          {!error && (
            <div className="absolute top-4 right-4 flex flex-col gap-2 pointer-events-none">
              <div className="glass-card rounded-xl px-4 py-3 flex items-center gap-3 shadow-xl">
                <div className="p-2 rounded-lg bg-blue-500/20">
                  <Users className="w-5 h-5 text-blue-400" />
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">
                    People Count
                  </p>
                  <p className="text-3xl font-black font-mono text-white leading-none tabular-nums count-anim">
                    {count !== null ? count : '—'}
                  </p>
                </div>
              </div>

              <div className={`glass-card rounded-lg px-3 py-1.5 flex items-center gap-2 border ${yoloMode === 'real' ? 'border-emerald-500/20' : 'border-amber-500/20'}`}>
                <Activity className={`w-3 h-3 ${yoloMode === 'real' ? 'text-emerald-400' : 'text-amber-400'}`} />
                <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-300">
                  {yoloMode === 'real' ? 'YOLOv8 · Live Inference' : 'YOLOv8 · Offline Fallback'}
                </span>
              </div>
            </div>
          )}

          {/* ── Overlay: connecting spinner ──────────────────── */}
          {!ready && !error && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/60">
              <div className="flex flex-col items-center gap-3">
                <Video className="w-8 h-8 text-zinc-500 animate-pulse" />
                <p className="text-sm text-zinc-400">Connecting to stream…</p>
              </div>
            </div>
          )}
        </div>

        {/* ── Footer ──────────────────────────────────────────── */}
        <div className="flex items-center justify-between px-5 py-2.5 border-t border-white/5 bg-black/20 text-[11px] font-mono text-zinc-600">
          <span>ID: {camera.id.slice(0, 8).toUpperCase()}</span>
          {ts && <span>Last inference: {ts}</span>}
        </div>
      </div>
    </div>
  );
}
