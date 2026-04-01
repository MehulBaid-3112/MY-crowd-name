'use client';

import { MapPin, Users, Video, TrendingUp, AlertTriangle } from 'lucide-react';
import type { LocationCategory } from '@/types';

const CATEGORY_META: Record<
  LocationCategory,
  { icon: string; gradient: string; glow: string; accent: string }
> = {
  Mess: {
    icon: '🍽️',
    gradient: 'from-orange-500/10 to-transparent',
    glow: 'rgba(249,115,22,0.15)',
    accent: 'text-orange-400',
  },
  Bus: {
    icon: '🚌',
    gradient: 'from-sky-500/10 to-transparent',
    glow: 'rgba(14,165,233,0.15)',
    accent: 'text-sky-400',
  },
  'Lecture Hall': {
    icon: '🎓',
    gradient: 'from-violet-500/10 to-transparent',
    glow: 'rgba(139,92,246,0.15)',
    accent: 'text-violet-400',
  },
  Ground: {
    icon: '⚽',
    gradient: 'from-emerald-500/10 to-transparent',
    glow: 'rgba(16,185,129,0.15)',
    accent: 'text-emerald-400',
  },
};

interface Props {
  category: LocationCategory;
  count: number;
  cameraCount: number;
  onViewFeed: () => void;
}

export default function LocationCard({ category, count, cameraCount, onViewFeed }: Props) {
  const meta = CATEGORY_META[category];
  const occupied = count > 0;

  return (
    <div
      className="relative overflow-hidden rounded-3xl glass-card p-6 flex flex-col gap-5 h-[260px] group transition-all duration-500 hover:border-white/20"
      style={{ boxShadow: occupied ? `0 0 40px ${meta.glow}` : 'none' }}
    >
      {/* Ambient gradient */}
      <div
        className={`absolute inset-0 bg-gradient-to-br ${meta.gradient} opacity-60 pointer-events-none transition-opacity duration-500 ${occupied ? 'opacity-80' : 'opacity-30'}`}
      />

      {/* Top row */}
      <div className="relative flex items-start justify-between z-10">
        <div className="flex items-center gap-3">
          <div className="text-3xl leading-none">{meta.icon}</div>
          <div>
            <h3 className="font-bold text-white text-lg leading-tight">{category}</h3>
            <div className="flex items-center gap-1.5 mt-1">
              <span
                className={`w-2 h-2 rounded-full ${occupied ? 'bg-emerald-400 pulse-dot' : 'bg-zinc-600'}`}
              />
              <span
                className={`text-xs font-semibold uppercase tracking-wider ${occupied ? 'text-emerald-400' : 'text-zinc-500'}`}
              >
                {occupied ? 'Occupied' : 'Empty'}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/30 border border-white/5">
          <TrendingUp className="w-3 h-3 text-zinc-500" />
          <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Live</span>
        </div>
      </div>

      {/* Count */}
      <div className="relative z-10 flex flex-col items-center flex-1 justify-center">
        <p className="text-[10px] font-semibold uppercase tracking-widest text-zinc-500 mb-1 flex items-center gap-1.5">
          <Users className="w-3 h-3" /> Total People
        </p>
        <p className={`text-6xl font-black font-mono tabular-nums leading-none ${meta.accent}`}>
          {count}
        </p>
      </div>

      {/* Footer */}
      <div className="relative z-10 flex items-center justify-between pt-4 border-t border-white/5">
        <span className="flex items-center gap-1.5 text-xs text-zinc-500">
          <MapPin className="w-3.5 h-3.5" />
          {cameraCount} camera{cameraCount !== 1 ? 's' : ''}
        </span>
        <button
          id={`view-feed-${category.replace(/ /g, '-').toLowerCase()}`}
          onClick={onViewFeed}
          disabled={cameraCount === 0}
          className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            cameraCount > 0
              ? 'bg-white/10 hover:bg-white/20 text-white border border-white/10 hover:scale-105 active:scale-95'
              : 'bg-white/5 text-zinc-600 cursor-not-allowed border border-white/5'
          }`}
        >
          {cameraCount === 0 ? (
            <AlertTriangle className="w-3.5 h-3.5" />
          ) : (
            <Video className="w-3.5 h-3.5" />
          )}
          {cameraCount === 0 ? 'No Camera' : 'View Feed'}
        </button>
      </div>
    </div>
  );
}
