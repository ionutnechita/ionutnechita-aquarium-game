import type p5 from 'p5';
import { BubbleProps, FishProps } from '@/app/lib/types';
import { createSketch2D } from './renderers/sketch2D';
import { REDUCED_MOTION_QUERY } from './usePrefersReducedMotion';

// Instanța p5 extinsă cu metodele prin care React trimite starea jocului
export interface FishTankSketch extends p5 {
  updateCanvasSize: (newWidth: number, newHeight: number) => void;
  updateFishState: (newPlayerFish: FishProps, newAiFishes: FishProps[]) => void;
}

export interface FishTankSketchState {
  width: number;
  height: number;
  playerFish: FishProps;
  aiFishes: FishProps[];
}

export const createFishTankSketch = (
  P5: typeof p5,
  container: HTMLDivElement,
  initial: FishTankSketchState
): FishTankSketch => {
  const sketch = (instance: p5) => {
    const p = instance as FishTankSketch;

    // Salvăm starea peștilor pentru a fi accesibilă în draw()
    let currentPlayerFish = initial.playerFish;
    let currentAiFishes = initial.aiFishes;
    let currentWidth = initial.width;
    let currentHeight = initial.height;

    // Variabile pentru animații
    let bubbles: BubbleProps[] = [];

    // Inițializăm bulele
    const initializeBubbles = () => {
      bubbles = [];
      for (let i = 0; i < 50; i++) {
        bubbles.push({
          x: p.random(currentWidth),
          y: p.random(currentHeight, currentHeight * 1.2),
          size: p.random(2, 8),
          speed: p.random(0.5, 2)
        });
      }
    };

    p.setup = () => {
      // Creăm canvas 2D
      const canvas = p.createCanvas(currentWidth, currentHeight);

      // Asigurăm-ne că stilurile canvas-ului sunt corecte pentru a ocupa tot spațiul
      canvas.style('display', 'block');
      canvas.style('position', 'absolute');
      canvas.style('top', '0');
      canvas.style('left', '0');
      canvas.style('width', '100%');
      canvas.style('height', '100%');
      canvas.style('z-index', '1');

      // Nuanța în grade (0-360), restul componentelor și alfa în procente
      p.colorMode(p.HSB, 360, 100, 100, 100);
      p.frameRate(60);

      // Generăm bule
      initializeBubbles();
    };

    // Funcție pentru actualizarea dimensiunilor canvas-ului
    p.updateCanvasSize = (newWidth: number, newHeight: number) => {
      if (newWidth !== currentWidth || newHeight !== currentHeight) {
        p.resizeCanvas(newWidth, newHeight);
        currentWidth = newWidth;
        currentHeight = newHeight;
        initializeBubbles(); // Reinițializăm bulele pentru noile dimensiuni
      }
    };

    // Handler pentru redimensionarea ferestrei
    p.windowResized = () => {
      const rect = container.getBoundingClientRect();
      p.updateCanvasSize(rect.width, rect.height);
    };

    // Actualizăm starea peștilor - apelat din exterior
    p.updateFishState = (newPlayerFish: FishProps, newAiFishes: FishProps[]) => {
      currentPlayerFish = newPlayerFish;
      currentAiFishes = newAiFishes;
    };

    // Întrebat la fiecare cadru, ca o schimbare a setării să se vadă pe loc
    const reducedMotion = window.matchMedia(REDUCED_MOTION_QUERY);

    p.draw = () => {
      // Folosim funcțiile din modulul sketch2D
      const sketch2D = createSketch2D(p, currentWidth, currentHeight, bubbles, !reducedMotion.matches);
      sketch2D.drawScene(currentPlayerFish, currentAiFishes);
    };
  };

  // Creăm instanța p5
  return new P5(sketch, container) as FishTankSketch;
};
