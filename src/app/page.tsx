'use client';

import { useState, useEffect, useCallback } from 'react';
import LocationCard from '@/components/LocationCard';
import AddCameraModal from '@/components/AddCameraModal';
import LiveFeedModal from '@/components/LiveFeedModal';
import CamerasController from '@/components/CamerasController';
import ThemeToggle from '@/components/ThemeToggle';
import type { Camera, LocationCategory } from '@/types';
import {
  Plus,
  Camera as CameraIcon,
  Activity,
  Trash2,
  Users,
  LayoutDashboard,
} from 'lucide-react';

const CATEGORIES: LocationCategory[] = ['Mess', 'Bus', 'Lecture Hall', 'Ground'];
const LS_KEY = 'campus_crowd_tracker_cameras';

export default function HomePage() {
  const [cameras, setCameras] = useState<Camera[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [showAdd, setShowAdd] = useState(false);
  const [viewing, setViewing] = useState<Camera | null>(null);
  const [mounted, setMounted] = useState(false);

  /* ── persist ─────────────────────────────────────────────── */
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (raw) setCameras(JSON.parse(raw));
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    if (mounted) localStorage.setItem(LS_KEY, JSON.stringify(cameras));
  }, [cameras, mounted]);

  /* ── handlers ────────────────────────────────────────────── */
  const handleAdd = (cam: Camera) => setCameras((p) => [...p, cam]);

  const handleRemove = (id: string) => {
    setCameras((p) => p.filter((c) => c.id !== id));
    setCounts((p) => { const n = { ...p }; delete n[id]; return n; });
    if (viewing?.id === id) setViewing(null);
  };

  const handleCountUpdate = useCallback((id: string, count: number) => {
    setCounts((p) => ({ ...p, [id]: count }));
  }, []);

  /* ── derived stats ───────────────────────────────────────── */
  const getCat = (cat: LocationCategory) => {
    const cams = cameras.filter((c) => c.category === cat);
    return {
      count: cams.reduce((s, c) => s + (counts[c.id] ?? 0), 0),
      cameraCount: cams.length,
      primary: cams[0] ?? null,
    };
  };

  const totalPeople = Object.values(counts).reduce((a, b) => a + b, 0);

  if (!mounted) return null;

  return (
    <div className="min-h-screen flex flex-col" style={{ fontFamily: 'var(--font-inter)' }}>
      <CamerasController cameras={cameras} onCountUpdate={handleCountUpdate} />

      {/* ── Background blobs ───────────────────────────── */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden -z-10">
        <div className="absolute top-[-200px] right-[-200px] w-[600px] h-[600px] rounded-full bg-blue-600/10 blur-[120px]" />
        <div className="absolute bottom-[-200px] left-[-200px] w-[500px] h-[500px] rounded-full bg-violet-600/10 blur-[120px]" />
      </div>

      {/* ── Top Nav ────────────────────────────────────── */}
      <header className="flex items-center justify-between px-6 md:px-12 py-5 border-b border-white/5 glass-card sticky top-0 z-40">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 shadow-[0_0_20px_rgba(59,130,246,0.4)]">
            <LayoutDashboard className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-extrabold tracking-tight text-white leading-none">
              Campus Crowd Tracker
            </h1>
            <p className="text-[11px] text-zinc-500 font-medium">Smart Campus Management</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {/* Total pill */}
          <div className="hidden md:flex items-center gap-2 px-4 py-2 rounded-full glass-card">
            <Users className="w-4 h-4 text-blue-400" />
            <span className="text-sm font-bold text-white">{totalPeople}</span>
            <span className="text-xs text-zinc-500">total on campus</span>
          </div>
          {/* Theme Toggle */}
          <ThemeToggle />

          <button
            id="add-camera-btn"
            onClick={() => setShowAdd(true)}
            className="group flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white relative overflow-hidden transition-all hover:scale-105 active:scale-95 shadow-[0_0_20px_rgba(37,99,235,0.4)]"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-blue-600 to-blue-500 group-hover:from-blue-500 group-hover:to-blue-400 transition-all" />
            <Plus className="w-4 h-4 relative z-10" />
            <span className="relative z-10">Add Camera</span>
          </button>
        </div>
      </header>

      {/* ── Main ───────────────────────────────────────── */}
      <main className="flex-1 px-6 md:px-12 py-10 max-w-screen-2xl w-full mx-auto">

        {/* Location Grid */}
        <section>
          <h2 className="text-xs font-bold uppercase tracking-widest text-zinc-500 mb-5 flex items-center gap-2">
            <Activity className="w-3.5 h-3.5" /> Live Occupancy
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
            {CATEGORIES.map((cat, i) => {
              const { count, cameraCount, primary } = getCat(cat);
              return (
                <div
                  key={cat}
                  className="animate-in fade-in zoom-in-95 fill-mode-both"
                  style={{ animationDuration: '500ms', animationDelay: `${i * 80}ms` }}
                >
                  <LocationCard
                    category={cat}
                    count={count}
                    cameraCount={cameraCount}
                    onViewFeed={() => primary && setViewing(primary)}
                  />
                </div>
              );
            })}
          </div>
        </section>

        {/* Camera Nodes */}
        {cameras.length > 0 && (
          <section className="mt-14">
            <h2 className="text-xs font-bold uppercase tracking-widest text-zinc-500 mb-5 flex items-center gap-2">
              <CameraIcon className="w-3.5 h-3.5" /> Active CCTV Nodes ({cameras.length})
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {cameras.map((cam, i) => (
                <div
                  key={cam.id}
                  className="glass-card rounded-2xl p-4 flex items-center justify-between group hover:border-white/20 transition-all duration-300 animate-in fade-in fill-mode-both"
                  style={{ animationDelay: `${i * 60}ms` }}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {/* Ping */}
                    <span className="relative flex-shrink-0">
                      <span className="animate-ping absolute inline-flex h-2 w-2 rounded-full bg-emerald-400 opacity-60" />
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                    </span>
                    <div className="min-w-0">
                      <p className="font-semibold text-sm text-white truncate">{cam.name}</p>
                      <p className="text-xs text-zinc-500">{cam.category} • {counts[cam.id] ?? 0} people</p>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1.5 flex-shrink-0 ml-2">
                    <button
                      id={`view-cam-${cam.id.slice(0, 6)}`}
                      onClick={() => setViewing(cam)}
                      title="View Live Feed"
                      className="p-2 rounded-xl text-zinc-400 hover:text-emerald-400 hover:bg-emerald-500/10 border border-transparent hover:border-emerald-500/20 transition-all opacity-0 group-hover:opacity-100"
                    >
                      <Activity className="w-4 h-4" />
                    </button>
                    <button
                      id={`remove-cam-${cam.id.slice(0, 6)}`}
                      onClick={() => handleRemove(cam.id)}
                      title="Remove Camera"
                      className="p-2 rounded-xl text-zinc-400 hover:text-red-400 hover:bg-red-500/10 border border-transparent hover:border-red-500/20 transition-all opacity-0 group-hover:opacity-100"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Empty state */}
        {cameras.length === 0 && (
          <div className="mt-20 flex flex-col items-center gap-4 text-center animate-in fade-in duration-700">
            <div className="p-6 rounded-3xl glass-card">
              <CameraIcon className="w-10 h-10 text-zinc-600" />
            </div>
            <div>
              <p className="font-bold text-zinc-300">No cameras added yet</p>
              <p className="text-sm text-zinc-600 mt-1">
                Click <strong className="text-zinc-400">Add Camera</strong> to start tracking occupancy.
              </p>
            </div>
          </div>
        )}
      </main>

      {/* ── Footer ─────────────────────────────────────── */}
      <footer className="px-6 md:px-12 py-4 border-t border-white/5 flex justify-between items-center text-xs text-zinc-700">
        <span>Campus Crowd Tracker — Hackathon Demo</span>
        <span>{new Date().getFullYear()}</span>
      </footer>

      {/* ── Modals ─────────────────────────────────────── */}
      {showAdd && <AddCameraModal onClose={() => setShowAdd(false)} onAdd={handleAdd} />}
      {viewing && (
        <LiveFeedModal
          camera={viewing}
          onClose={() => setViewing(null)}
          onCountUpdate={handleCountUpdate}
        />
      )}
    </div>
  );
}
