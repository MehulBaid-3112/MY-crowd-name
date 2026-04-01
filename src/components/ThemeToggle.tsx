'use client';

import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';

export default function ThemeToggle() {
  const [isLight, setIsLight] = useState(false);

  useEffect(() => {
    // Check local storage or system preference on mount
    const saved = localStorage.getItem('theme-mode');
    if (saved === 'light') {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setIsLight(true);
      document.body.classList.add('light');
    }
  }, []);

  const toggle = () => {
    setIsLight((prev) => {
      const next = !prev;
      if (next) {
        document.body.classList.add('light');
        localStorage.setItem('theme-mode', 'light');
      } else {
        document.body.classList.remove('light');
        localStorage.setItem('theme-mode', 'dark');
      }
      return next;
    });
  };

  return (
    <button
      onClick={toggle}
      className="p-2.5 rounded-xl glass-card text-zinc-400 hover:text-white hover:bg-white/10 transition-colors flex items-center justify-center shadow-lg"
      title="Toggle Light/Dark Mode"
    >
      {isLight ? <Moon className="w-5 h-5 text-indigo-500" /> : <Sun className="w-5 h-5 text-amber-400" />}
    </button>
  );
}
