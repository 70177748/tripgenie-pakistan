'use client';

import React, { useEffect, useState } from 'react';
import { BrandLogo } from './BrandLogo';

export const LoadingScreen: React.FC = () => {
  const [visible, setVisible] = useState(true);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const t1 = setTimeout(() => setFading(true), 650);
    const t2 = setTimeout(() => setVisible(false), 1050);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#061214] transition-opacity duration-400 ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="relative flex flex-col items-center gap-5">
        <div className="absolute -inset-8 rounded-full bg-emerald-500/15 blur-2xl animate-pulse" />
        <div className="relative animate-bounce" style={{ animationDuration: '2.2s' }}>
          <BrandLogo size="lg" showTagline />
        </div>
        <div className="w-44 h-1 rounded-full bg-white/10 overflow-hidden">
          <div className="h-full bg-gradient-to-r from-emerald-400 via-amber-400 to-sky-400 animate-loading-bar" />
        </div>
        <p className="text-xs text-slate-400 tracking-widest uppercase">
          Preparing Karakoram &amp; Heritage Routes
        </p>
      </div>
    </div>
  );
};
