import { useEffect, useRef } from 'react';
import { useGameStore } from '../store/gameStore';
import { synth } from '../audio/synth';

const TICK_INTERVAL_MS = 100; // 10 Hz
const AUTOSAVE_INTERVAL_MS = 5000;

/**
 * Runs the 10 Hz UTC delta-time game loop, autosaves every 5s, persists on
 * `visibilitychange` (document.hidden) & `pagehide` (never `beforeunload`),
 * and triggers offline Reconnect Report on absences >= 15s.
 */
export function useGameLoop(): void {
  const lastTickRef = useRef<number>(Date.now());
  const lastSaveRef = useRef<number>(Date.now());
  const hiddenAtRef = useRef<number | null>(null);

  useEffect(() => {
    synth.bindAutoUnlock();

    const store = useGameStore.getState();
    store.loadFromStorage();

    lastTickRef.current = Date.now();
    lastSaveRef.current = Date.now();

    const intervalId = window.setInterval(() => {
      const now = Date.now();
      const dtSec = (now - lastTickRef.current) / 1000;
      lastTickRef.current = now;

      const s = useGameStore.getState();
      if (dtSec > 0) {
        s.tick(dtSec);
      }

      if (now - lastSaveRef.current >= AUTOSAVE_INTERVAL_MS) {
        lastSaveRef.current = now;
        useGameStore.getState().saveNow();
      }
    }, TICK_INTERVAL_MS);

    const handleVisibilityChange = () => {
      const now = Date.now();
      if (document.hidden) {
        hiddenAtRef.current = now;
        useGameStore.getState().saveNow();
      } else {
        const hiddenAt = hiddenAtRef.current;
        hiddenAtRef.current = null;
        if (hiddenAt !== null) {
          const awaySec = (now - hiddenAt) / 1000;
          lastTickRef.current = now;
          lastSaveRef.current = now;
          if (awaySec >= 15) {
            useGameStore.getState().applyOffline(awaySec);
            useGameStore.getState().saveNow();
          }
        }
      }
    };

    const handlePageHide = () => {
      useGameStore.getState().saveNow();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', handlePageHide);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', handlePageHide);
      useGameStore.getState().saveNow();
    };
  }, []);
}
