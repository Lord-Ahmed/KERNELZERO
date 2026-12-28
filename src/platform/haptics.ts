/**
 * HapticsAdapter isolates tactile feedback so Capacitor builds can swap
 * cleanly to `@capacitor/haptics` (`Haptics.impact`, `Haptics.notification`).
 */
export interface HapticsAdapter {
  setEnabled(enabled: boolean): void;
  tap(): void;
  success(): void;
  warning(): void;
  heavy(): void;
}

class WebHapticsAdapter implements HapticsAdapter {
  private enabled = true;

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  private vibrate(pattern: number | number[]): void {
    if (!this.enabled) return;
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(pattern);
      }
    } catch {
      // Ignore unsupported environments
    }
  }

  tap(): void {
    this.vibrate(8);
  }

  success(): void {
    this.vibrate([12, 30, 18]);
  }

  warning(): void {
    this.vibrate([25, 40, 25]);
  }

  heavy(): void {
    this.vibrate([35, 35, 50]);
  }
}

export const hapticsAdapter: HapticsAdapter = new WebHapticsAdapter();
