"use client";
import React, { useState, useEffect, useRef } from 'react';
import { useGameState } from './useGameState';
import { usePageHidden } from './usePageHidden';
import { isGamePaused } from '@/app/lib/game';
import { P5FishTank } from './P5FishTank';
import { PlayerFish } from './PlayerFish';
import { AiFish } from './AiFish';
import { AquariumBackground } from './AquariumBackground';
import { Button } from "@/app/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/app/components/ui/dialog";

export const FishTank: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const helpButtonRef = useRef<HTMLButtonElement>(null);
  const [dimensions, setDimensions] = useState({ width: 800, height: 600 });
  const { gameState, movePlayerFish, updateGame, resetGame } = useGameState(dimensions.width, dimensions.height);
  const [showStartDialog, setShowStartDialog] = useState(true);
  const [showTutorial, setShowTutorial] = useState(false);
  const [useP5Rendering, setUseP5Rendering] = useState(true);
  const pageHidden = usePageHidden();
  const paused = isGamePaused({ start: showStartDialog, help: showTutorial, pageHidden });

  // Acvariul are mărimea containerului său, care se poate schimba și fără ca
  // fereastra să-și schimbe mărimea (apare o bară de derulare, se schimbă
  // așezarea paginii), așa că urmărim containerul, nu fereastra
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const updateDimensions = () => {
      const { width, height } = container.getBoundingClientRect();
      // Un container ascuns nu are mărime: păstrăm ultima cunoscută
      if (width === 0 || height === 0) return;
      setDimensions(previous =>
        previous.width === width && previous.height === height ? previous : { width, height }
      );
    };

    updateDimensions();
    const observer = new ResizeObserver(updateDimensions);
    observer.observe(container);

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (paused) return;

    // updateGame se schimbă odată cu dimensiunile acvariului, așa că bucla
    // trebuie repornită pentru ca peștii să folosească marginile actuale
    const gameLoop = setInterval(updateGame, 1000 / 60); // 60 FPS

    return () => clearInterval(gameLoop);
  }, [paused, updateGame]);

  const mouseMoveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastMousePosRef = useRef({ x: 0, y: 0 });

  // După o atingere browserul trimite și evenimente de mouse „de compatibilitate”
  // în același punct; le ignorăm, altfel apăsarea unui buton ar da peștelui o direcție
  const lastTouchTimeRef = useRef(Number.NEGATIVE_INFINITY);

  const handleMouseMove = (e: React.MouseEvent) => {
    if (gameState.gameOver || paused) return;
    if (e.timeStamp - lastTouchTimeRef.current < 800) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    // Stocăm poziția curentă a mouse-ului
    lastMousePosRef.current = { x, y };

    // Implementăm throttling pentru a limita actualizările
    if (!mouseMoveTimeoutRef.current) {
      mouseMoveTimeoutRef.current = setTimeout(() => {
        // Folosim poziția din referință pentru a ne asigura că avem cea mai recentă poziție
        movePlayerFish(lastMousePosRef.current.x, lastMousePosRef.current.y);
        mouseMoveTimeoutRef.current = null;
      }, 16); // ~60fps
    }
  };

  useEffect(() => {
    return () => {
      if (mouseMoveTimeoutRef.current) {
        clearTimeout(mouseMoveTimeoutRef.current);
      }
    };
  }, []);

  // Folosit și la atingere, și la glisare: peștele înoată spre deget
  const handleTouch = (event: React.TouchEvent) => {
    lastTouchTimeRef.current = event.timeStamp;
    if (gameState.gameOver || paused) return;

    // Butoanele din acvariu se apasă, nu dau peștelui o direcție
    if (event.target instanceof Element && event.target.closest('button')) return;

    const touch = event.touches[0];
    if (!touch) return;
    const rect = containerRef.current!.getBoundingClientRect();
    const x = touch.clientX - rect.left;
    const y = touch.clientY - rect.top;
    movePlayerFish(x, y);
  };

  const startGame = () => {
    setShowStartDialog(false);
    resetGame();
  };

  const restartGame = () => {
    resetGame();
  };

  const toggleRendering = () => {
    setUseP5Rendering(!useP5Rendering);
  };

  return (
    <div className="relative w-full h-full">
      <div
        ref={containerRef}
        className="relative w-full h-[80vh] bg-blue-900 overflow-hidden cursor-none touch-none rounded-lg shadow-lg"
        onMouseMove={handleMouseMove}
        onTouchStart={handleTouch}
        onTouchMove={handleTouch}
        onTouchEnd={(event) => { lastTouchTimeRef.current = event.timeStamp; }}
      >
        {/* Folosim P5FishTank pentru rendering */}
        {useP5Rendering ? (
          <P5FishTank
            width={dimensions.width}
            height={dimensions.height}
            playerFish={gameState.playerFish}
            aiFishes={gameState.aiFishes}
          />
        ) : (
          <>
            {/* Alternativ folosim metoda veche de rendering */}
            <AquariumBackground width={dimensions.width} height={dimensions.height} />

            {/* Pești AI */}
            {gameState.aiFishes.map(fish => (
              <AiFish key={fish.id} {...fish} />
            ))}

            {/* Peștele jucător */}
            <PlayerFish {...gameState.playerFish} />
          </>
        )}

        {/* Overlay game over */}
        {gameState.gameOver && !showStartDialog && (
          <div
            role="alertdialog"
            aria-labelledby="game-over-title"
            aria-describedby="game-over-result"
            className="absolute inset-0 flex flex-col items-center justify-center bg-black bg-opacity-70 z-20"
          >
            <h2 id="game-over-title" className="text-4xl font-bold text-white mb-4">
              {gameState.aiFishes.length === 0 ? 'Ai câștigat!' : 'Game Over'}
            </h2>
            <div id="game-over-result" className="text-center">
              <p className="text-xl text-white mb-2">Scor: {gameState.score}</p>
              <p className="text-lg text-white mb-6">Mărime finală: {Math.round(gameState.playerFish.size)}</p>
            </div>
            {/* Primește focusul la apariție: sfârșitul jocului este anunțat și
                cititoarelor de ecran, iar Enter sau Space pornesc un joc nou */}
            <Button
              autoFocus
              className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded"
              onClick={restartGame}
            >
              Joacă din nou
            </Button>
          </div>
        )}

        {/* UI pentru scor și mărime */}
        <div className="absolute top-4 left-4 bg-black bg-opacity-50 text-white px-4 py-2 rounded z-10">
          Scor: {gameState.score}
        </div>

        <div className="absolute top-4 right-4 bg-black bg-opacity-50 text-white px-4 py-2 rounded z-10">
          Mărime: {Math.round(gameState.playerFish.size)}
        </div>

        {/* Butoane de ajutor, toggle și muzică */}
        <div className="absolute bottom-4 right-4 flex space-x-2 z-10">
          <Button
            ref={helpButtonRef}
            variant="outline"
            size="sm"
            className="bg-black bg-opacity-50 text-white border-white"
            onClick={() => setShowTutorial(true)}
          >
            Ajutor
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="bg-black bg-opacity-50 text-white border-white"
            onClick={toggleRendering}
          >
            {useP5Rendering ? 'Grafică simplă' : 'Grafică avansată'}
          </Button>
        </div>
      </div>

      {/* Dialog de start */}
      {/* Oricum ar fi închis (buton, Escape, X, clic alături), jocul începe
          la fel: cu pești așezați în acvariul de pe ecran, nu în cel de 800x600
          presupus înainte ca pagina să-i afle mărimea */}
      <Dialog open={showStartDialog} onOpenChange={(open) => { if (!open) startGame(); }}>
        <DialogContent className="sm:max-w-md max-h-[calc(100dvh-1rem)] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Bine ai venit la Acvariul Interactiv!</DialogTitle>
            <DialogDescription>
              Pregătește-te să explorezi acvariul și să devii cel mai mare pește!
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <h3 className="font-medium mb-2">Cum se joacă:</h3>
            <ul className="list-disc pl-5 space-y-1">
              <li>Mișcă mouse-ul sau glisează cu degetul pentru a controla peștele tău</li>
              <li>Mănâncă pești mai mici pentru a crește</li>
              <li>Evită peștii mai mari - te pot mânca!</li>
              <li>Scopul este să mănânci toți cei 30 de pești</li>
            </ul>
          </div>
          <DialogFooter>
            <Button onClick={startGame}>Începe jocul</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog tutorial */}
      <Dialog open={showTutorial} onOpenChange={setShowTutorial}>
        {/* Dialogul nu are un „trigger” Radix, așa că la închidere focusul
            s-ar pierde pe <body>; îl dăm înapoi butonului care l-a deschis */}
        <DialogContent
          className="sm:max-w-md max-h-[calc(100dvh-1rem)] overflow-y-auto"
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            helpButtonRef.current?.focus();
          }}
        >
          <DialogHeader>
            <DialogTitle>Cum se joacă</DialogTitle>
            <DialogDescription>Regulile jocului și comenzile lui.</DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <ul className="list-disc pl-5 space-y-2">
              <li><strong>Mișcare:</strong> Deplasează mouse-ul sau glisează cu degetul în acvariu; peștele tău înoată spre acel punct</li>
              <li><strong>Creștere:</strong> Mănâncă pești mai mici pentru a crește în dimensiune</li>
              <li><strong>Pericol:</strong> Evită peștii mai mari care te pot mânca</li>
              <li><strong>Scopul jocului:</strong> Mănâncă toți cei 30 de pești pentru a câștiga</li>
              <li><strong>Indiciu:</strong> Cu cât ești mai mare, cu atât poți mânca pești mai mari</li>
              <li><strong>Mod grafic:</strong> Poți schimba între grafică simplă și avansată folosind butonul din colțul din dreapta jos</li>
            </ul>
          </div>
          <DialogFooter>
            <Button onClick={() => setShowTutorial(false)}>Am înțeles</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <div className="mt-4 text-center">
        <p className="text-lg">
          {showStartDialog ?
            "Apasă butonul \"Începe jocul\" pentru a începe" :
            "Mișcă mouse-ul sau glisează cu degetul pentru a controla peștele. Mănâncă pești mai mici pentru a crește."
          }
        </p>
      </div>
    </div>
  );
};
