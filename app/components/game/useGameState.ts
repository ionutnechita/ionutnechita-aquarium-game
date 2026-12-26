"use client"
// /components/game/useGameState.ts
import { useState, useEffect, useCallback, useRef } from 'react';
import { GameState } from '@/app/lib/types';
import { createInitialGameState, setPlayerTarget, stepGame } from '@/app/lib/game';
import { useSound } from './useSound';

export const useGameState = (containerWidth: number, containerHeight: number) => {
  const { playEatSound, playGameOverSound, playVictorySound } = useSound();
  const [gameState, setGameState] = useState<GameState>(() => createInitialGameState(containerWidth, containerHeight));

  // Valorile din randarea anterioară, folosite doar pentru a declanșa sunetele
  const prevFishCountRef = useRef(gameState.aiFishes.length);
  const prevGameOverRef = useRef(gameState.gameOver);

  useEffect(() => {
    // Verificăm dacă a fost mâncat un pește
    if (gameState.aiFishes.length < prevFishCountRef.current) {
      playEatSound();
    }

    // Verificăm dacă jocul s-a terminat
    if (gameState.gameOver && !prevGameOverRef.current) {
      if (gameState.aiFishes.length === 0) {
        playVictorySound();
      } else {
        playGameOverSound();
      }
    }

    prevFishCountRef.current = gameState.aiFishes.length;
    prevGameOverRef.current = gameState.gameOver;
  }, [gameState.aiFishes.length, gameState.gameOver, playEatSound, playGameOverSound, playVictorySound]);

  // Spune peștelui încotro să înoate; se deplasează acolo în updateGame
  const movePlayerFish = useCallback((x: number, y: number) => {
    setGameState(prevState => setPlayerTarget(prevState, x, y));
  }, []);

  const updateGame = useCallback(() => {
    setGameState(prevState => stepGame(prevState, containerWidth, containerHeight));
  }, [containerWidth, containerHeight]);

  const resetGame = useCallback(() => {
    setGameState(createInitialGameState(containerWidth, containerHeight));
  }, [containerWidth, containerHeight]);

  return {
    gameState,
    movePlayerFish,
    updateGame,
    resetGame
  };
};
