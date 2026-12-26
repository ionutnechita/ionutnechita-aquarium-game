"use client";
import React, { useRef, useEffect } from 'react';
import { FishProps } from '@/app/lib/types';
import { createFishTankSketch, FishTankSketch } from './sketch-initializer';

interface P5FishTankProps {
  width: number;
  height: number;
  playerFish: FishProps;
  aiFishes: FishProps[];
}

export const P5FishTank: React.FC<P5FishTankProps> = ({ width, height, playerFish, aiFishes }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const p5InstanceRef = useRef<FishTankSketch | null>(null);
  // Cea mai recentă stare, pentru ca sketch-ul să pornească cu date actuale
  // chiar dacă p5.js termină de încărcat după câteva re-randări
  const latestStateRef = useRef({ width, height, playerFish, aiFishes });

  // Trimitem dimensiunile și peștii către sketch la fiecare schimbare
  useEffect(() => {
    latestStateRef.current = { width, height, playerFish, aiFishes };

    const p5Instance = p5InstanceRef.current;
    if (!p5Instance) return;

    p5Instance.updateFishState(playerFish, aiFishes);
    p5Instance.updateCanvasSize(width, height);
  }, [width, height, playerFish, aiFishes]);

  // Încărcăm p5.js dinamic (are nevoie de window) și pornim sketch-ul o singură dată
  useEffect(() => {
    let cancelled = false;

    import('p5')
      .then(({ default: P5 }) => {
        // Componenta a fost demontată cât timp se încărca p5.js
        if (cancelled || !containerRef.current) return;

        p5InstanceRef.current = createFishTankSketch(P5, containerRef.current, latestStateRef.current);
      })
      .catch((err) => {
        console.error("Error loading p5.js:", err);
      });

    return () => {
      cancelled = true;
      p5InstanceRef.current?.remove();
      p5InstanceRef.current = null;
    };
  }, []);

  return (
    <div
      ref={containerRef}
      role="img"
      aria-label="Acvariul: peștele tău și ceilalți pești"
      className="w-full h-full"
      style={{ position: 'relative' }}
    />
  );
};
