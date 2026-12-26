"use client"
// /components/game/AquariumBackground.tsx
import React, { useEffect, useMemo, useState } from 'react';
import { usePrefersReducedMotion } from './usePrefersReducedMotion';

interface Bubble {
  id: number;
  x: number;
  offset: number;
  size: number;
  speed: number;
}

interface WaterPlant {
  id: number;
  x: number;
  height: number;
  width: number;
  color: string;
  swayAmount: number;
}

interface AquariumBackgroundProps {
  width: number;
  height: number;
}

const PLANT_COLORS = ['#0d9b76', '#0a8967', '#06725c', '#0b9e5f', '#085c43', '#128470'];

// Distanța (în px) cu care bulele pornesc sub acvariu și dispar deasupra lui
const BUBBLE_START_MARGIN = 50;
const BUBBLE_END_MARGIN = 20;

// Generator pseudo-aleator cu seed (mulberry32): decorul rămâne identic între
// randări și poate fi calculat direct în timpul randării, fără stare suplimentară
const createRandom = (seed: number) => {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

export const AquariumBackground: React.FC<AquariumBackgroundProps> = ({ width, height }) => {
  // Numărul de pași de animație scurși (un pas la 50ms)
  const [tick, setTick] = useState(0);

  const { bubbles, plants, gravel } = useMemo(() => {
    const random = createRandom(Math.round(width) * 7919 + Math.round(height));
    const travel = height + BUBBLE_START_MARGIN + BUBBLE_END_MARGIN;

    const gravel = {
      gradientPos1: `${Math.floor(random() * 100)}%`,
      gradientPos2: `${Math.floor(random() * 100)}%`,
    };

    // Generăm bule: o bulă la fiecare ~50px
    const bubbles: Bubble[] = Array.from({ length: Math.floor(width / 50) }, (_, i) => ({
      id: i,
      x: random() * width,
      offset: random() * travel, // Poziția de pornire pe traseul bulei
      size: random() * 8 + 2, // Între 2px și 10px
      speed: random() * 2 + 1, // Între 1 și 3
    }));

    // Generăm plante acvatice: mai puține decât bulele
    const plants: WaterPlant[] = Array.from({ length: Math.floor(width / 150) }, (_, i) => ({
      id: i,
      x: random() * width,
      height: random() * (height * 0.4) + (height * 0.2), // Între 20% și 60% din înălțimea acvariului
      width: random() * 20 + 10, // Lățime între 10px și 30px
      color: PLANT_COLORS[Math.floor(random() * PLANT_COLORS.length)],
      swayAmount: random() * 10 + 5, // Cantitatea de legănare
    }));

    return { bubbles, plants, gravel };
  }, [width, height]);

  // Animăm bulele, dacă utilizatorul nu a cerut mai puțină mișcare pe ecran
  const reducedMotion = usePrefersReducedMotion();
  useEffect(() => {
    if (reducedMotion) return;

    const interval = setInterval(() => setTick(prevTick => prevTick + 1), 50);
    return () => clearInterval(interval);
  }, [reducedMotion]);

  // Bulele urcă de sub acvariu până deasupra lui, apoi o iau de la capăt
  const bubbleTravel = height + BUBBLE_START_MARGIN + BUBBLE_END_MARGIN;
  const bubblePosition = (bubble: Bubble) => {
    const y = height + BUBBLE_START_MARGIN - ((bubble.offset + bubble.speed * tick) % bubbleTravel);
    return {
      x: bubble.x + Math.sin(y / 30) * 5, // Mișcare ușoară stânga-dreapta
      y,
    };
  };

  return (
    <div className="absolute inset-0 overflow-hidden">
      {/* Fundul acvariului - pietriș */}
      <div 
        className="absolute bottom-0 w-full"
        style={{ 
          height: '10%', 
          background: 'linear-gradient(to bottom, #95735c 0%, #b5967c 100%)',
          backgroundImage: `radial-gradient(circle at ${gravel.gradientPos1} ${gravel.gradientPos2}, rgba(255,255,255,0.1) 0%, rgba(0,0,0,0.1) 100%), radial-gradient(circle at ${gravel.gradientPos2} ${gravel.gradientPos1}, rgba(255,255,255,0.1) 0%, rgba(0,0,0,0.1) 100%)`,
          backgroundSize: '10px 10px'
        }}
      />
      
      {/* Plante acvatice */}
      {plants.map(plant => (
        <div 
          key={`plant-${plant.id}`}
          style={{
            position: 'absolute',
            bottom: 0,
            left: plant.x,
            width: plant.width,
            height: plant.height,
            backgroundColor: plant.color,
            borderRadius: '100% 100% 0 0 / 50% 50% 0 0',
            transformOrigin: 'bottom center',
            animation: `sway ${2 + plant.swayAmount / 5}s ease-in-out infinite alternate`,
            zIndex: 1
          }}
        >
          {/* Detalii ale plantei */}
          <div 
            style={{
              position: 'absolute',
              top: '10%',
              left: '20%',
              width: '60%',
              height: '70%',
              backgroundColor: 'rgba(0,0,0,0.1)',
              borderRadius: '0 100% 100% 0 / 0 50% 50% 0',
              transform: 'rotate(10deg)'
            }}
          />
        </div>
      ))}
      
      {/* Bule de aer */}
      {bubbles.map(bubble => {
        const { x, y } = bubblePosition(bubble);
        return (
          <div
            key={`bubble-${bubble.id}`}
            style={{
              position: 'absolute',
              left: x,
              top: y,
              width: bubble.size,
              height: bubble.size,
              borderRadius: '50%',
              backgroundColor: 'rgba(255, 255, 255, 0.3)',
              boxShadow: 'inset -1px -1px 1px rgba(0, 0, 0, 0.1), inset 1px 1px 1px rgba(255, 255, 255, 0.3)',
              zIndex: 2
            }}
          />
        );
      })}

      {/* Reflexii de lumină pe suprafața apei */}
      <div 
        className="absolute top-0 left-0 right-0"
        style={{
          height: '5%',
          background: 'linear-gradient(to bottom, rgba(255,255,255,0.2) 0%, rgba(255,255,255,0) 100%)',
          opacity: 0.7,
          animation: 'shimmer 5s infinite alternate'
        }}
      />
      
      {/* Decorațiuni suplimentare - pietre */}
      <div 
        className="absolute bottom-0 left-1/4 w-16 h-10 rounded-full"
        style={{ 
          backgroundColor: '#777',
          backgroundImage: 'radial-gradient(circle at 30% 30%, rgba(255,255,255,0.2) 0%, rgba(0,0,0,0.2) 100%)',
          transform: 'rotate(10deg)',
          zIndex: 1
        }}
      />
      
      <div 
        className="absolute bottom-0 right-1/3 w-20 h-8 rounded-full"
        style={{ 
          backgroundColor: '#888',
          backgroundImage: 'radial-gradient(circle at 30% 30%, rgba(255,255,255,0.2) 0%, rgba(0,0,0,0.2) 100%)',
          transform: 'rotate(-15deg)',
          zIndex: 1
        }}
      />
    </div>
  );
};

