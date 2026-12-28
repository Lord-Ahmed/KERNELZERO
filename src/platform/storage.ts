/**
 * StorageAdapter abstracts persistence so the web build can cleanly swap
 * to `@capacitor/preferences` on iOS/Android without touching game logic.
 *
 * Capacitor swap example:
 *   import { Preferences } from '@capacitor/preferences';
 *   async load(key) { return (await Preferences.get({ key })).value; }
 *   async save(key, value) { await Preferences.set({ key, value }); }
 */
export interface StorageAdapter {
  load(key: string): Promise<string | null>;
  save(key: string, value: string): Promise<void>;
  remove(key: string): Promise<void>;
  /** Synchronous best-effort write for `pagehide` / `visibilitychange`. */
  saveSync(key: string, value: string): void;
  loadSync(key: string): string | null;
}

export const SAVE_STORAGE_KEY = 'kernel_zero_save_v1';

export class WebLocalStorageAdapter implements StorageAdapter {
  loadSync(key: string): string | null {
    try {
      if (typeof window === 'undefined' || !window.localStorage) return null;
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  saveSync(key: string, value: string): void {
    try {
      if (typeof window === 'undefined' || !window.localStorage) return;
      window.localStorage.setItem(key, value);
    } catch {
      // Ignore quota / private mode failures gracefully
    }
  }

  async load(key: string): Promise<string | null> {
    return this.loadSync(key);
  }

  async save(key: string, value: string): Promise<void> {
    this.saveSync(key, value);
  }

  async remove(key: string): Promise<void> {
    try {
      if (typeof window === 'undefined' || !window.localStorage) return;
      window.localStorage.removeItem(key);
    } catch {
      // Ignore removal errors
    }
  }
}

export const storageAdapter: StorageAdapter = new WebLocalStorageAdapter();
