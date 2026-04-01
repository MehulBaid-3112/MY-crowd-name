'use client';

import { useState } from 'react';
import { X, Camera, Link2, Webcam } from 'lucide-react';
import type { Camera as CameraType, LocationCategory } from '@/types';

const CATEGORIES: LocationCategory[] = ['Mess', 'Bus', 'Lecture Hall', 'Ground'];

interface Props {
  onClose: () => void;
  onAdd: (cam: CameraType) => void;
}

export default function AddCameraModal({ onClose, onAdd }: Props) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<LocationCategory>('Mess');
  const [useWebcam, setUseWebcam] = useState(false);
  const [streamUrl, setStreamUrl] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) { setError('Camera name is required.'); return; }
    if (!useWebcam && !streamUrl.trim()) { setError('Provide a stream URL or enable webcam mode.'); return; }

    onAdd({
      id: crypto.randomUUID(),
      name: name.trim(),
      category,
      streamUrl: useWebcam ? '' : streamUrl.trim(),
      useWebcam,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(8px)' }}
    >
      <div className="glass-card w-full max-w-md rounded-2xl p-6 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <Camera className="w-5 h-5 text-blue-400" />
            Add New Camera
          </h2>
          <button
            onClick={onClose}
            id="add-camera-close-btn"
            className="p-1.5 rounded-full text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {/* Camera Name */}
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-zinc-300">Camera Name</label>
            <input
              id="camera-name-input"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Mess Hall — East Entrance"
              className="px-3 py-2.5 rounded-xl bg-white/5 border border-white/10 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-blue-500/50"
            />
          </div>

          {/* Category */}
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-zinc-300">Location Category</label>
            <select
              id="camera-category-select"
              value={category}
              onChange={(e) => setCategory(e.target.value as LocationCategory)}
              className="px-3 py-2.5 rounded-xl bg-zinc-900 border border-white/10 text-sm text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c} className="bg-zinc-900">
                  {c}
                </option>
              ))}
            </select>
          </div>

          {/* Webcam Toggle */}
          <label className="flex items-center justify-between p-3 rounded-xl bg-white/5 border border-white/10 cursor-pointer hover:bg-white/10 transition-colors">
            <span className="flex items-center gap-2 text-sm font-medium text-zinc-300">
              <Webcam className="w-4 h-4 text-blue-400" />
              Use Local Webcam (Demo Mode)
            </span>
            <div
              id="webcam-toggle"
              onClick={() => setUseWebcam((p) => !p)}
              className={`relative inline-flex w-11 h-6 rounded-full transition-colors ${useWebcam ? 'bg-blue-600' : 'bg-zinc-700'}`}
            >
              <span
                className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white shadow transition-transform ${useWebcam ? 'translate-x-5' : ''}`}
              />
            </div>
          </label>

          {/* Stream URL */}
          {!useWebcam && (
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-zinc-300 flex items-center gap-2">
                <Link2 className="w-3.5 h-3.5" />
                Stream URL
              </label>
              <input
                id="camera-stream-url-input"
                type="text"
                value={streamUrl}
                onChange={(e) => setStreamUrl(e.target.value)}
                placeholder="https://… or http://cam-ip/stream.mjpg"
                className="px-3 py-2.5 rounded-xl bg-white/5 border border-white/10 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-blue-500/50"
              />
            </div>
          )}

          {/* Error */}
          {error && <p className="text-xs text-red-400">{error}</p>}

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-sm font-medium text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
            >
              Cancel
            </button>
            <button
              id="add-camera-submit-btn"
              type="submit"
              className="px-5 py-2.5 rounded-xl text-sm font-bold bg-blue-600 hover:bg-blue-500 text-white shadow-[0_0_20px_rgba(37,99,235,0.4)] transition-all hover:scale-105 active:scale-95"
            >
              Add Camera
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
