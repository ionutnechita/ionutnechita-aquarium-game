"use client"
import { useSyncExternalStore } from 'react';

const subscribe = (onChange: () => void) => {
  document.addEventListener('visibilitychange', onChange);
  return () => document.removeEventListener('visibilitychange', onChange);
};

// Spune dacă pagina este ascunsă: în alt tab sau într-o fereastră minimizată
export const usePageHidden = (): boolean =>
  useSyncExternalStore(subscribe, () => document.hidden, () => false);
