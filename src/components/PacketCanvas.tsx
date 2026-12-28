import { useEffect, useRef } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useGameStore } from '../store/gameStore';
import { getHeatParams, isRedlineActive } from '../engine/math';

interface Packet {
  x: number;
  y: number;
  speed: number;
  len: number;
  alpha: number;
  colorIdx: number;
}

const COLORS_NORMAL = ['#10B981', '#06B6D4', '#334155'];
const COLORS_REDLINE = ['#F59E0B', '#FBBF24', '#10B981'];
const COLORS_THROTTLE = ['#EF4444', '#991B1B', '#475569'];

export function PacketCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { reducedMotionSetting, isThrottled, redlineActive, fluxOn, unlockedAct } =
    useGameStore(
      useShallow((s) => ({
        reducedMotionSetting: s.settings.reducedMotion,
        isThrottled: s.isThrottled,
        redlineActive: isRedlineActive(s),
        fluxOn: s.fluxActive && s.fluxSeconds > 0,
        unlockedAct: s.unlockedAct,
      })),
    );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let rafId = 0;
    let lastTime = performance.now();
    let packets: Packet[] = [];

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const width = rect.width || 300;
      const height = rect.height || 28;
      const targetCount = Math.min(34, Math.max(12, Math.floor(width / 32)));
      packets = Array.from({ length: targetCount }, () => ({
        x: Math.random() * width,
        y: 4 + Math.random() * (height - 8),
        speed: 35 + Math.random() * 65,
        len: 8 + Math.random() * 20,
        alpha: 0.25 + Math.random() * 0.6,
        colorIdx: Math.floor(Math.random() * 3),
      }));
    };

    const drawStatic = (width: number, height: number) => {
      ctx.clearRect(0, 0, width, height);
      ctx.strokeStyle = '#1F2937';
      ctx.lineWidth = 1;
      for (let y = 7; y < height; y += 7) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(16, 185, 129, 0.32)';
      for (let i = 0; i < packets.length; i += 1) {
        const p = packets[i];
        ctx.fillRect(p.x % width, p.y, p.len, 2);
      }
    };

    resize();
    const shouldReduce = () => reducedMotionSetting || mediaQuery.matches;

    const frame = (now: number) => {
      const rect = canvas.getBoundingClientRect();
      const width = rect.width || 300;
      const height = rect.height || 28;

      if (shouldReduce() || document.hidden) {
        drawStatic(width, height);
        rafId = 0;
        return;
      }

      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const s = useGameStore.getState();
      const heatParams = getHeatParams(s);
      const isFlux = s.fluxActive && s.fluxSeconds > 0;
      const palette = s.isThrottled
        ? COLORS_THROTTLE
        : heatParams.isInRedline
          ? COLORS_REDLINE
          : COLORS_NORMAL;

      const speedMult =
        (s.isThrottled ? 0.35 : heatParams.isInRedline ? 2.4 : 1) *
        (isFlux ? 1.85 : 1);

      ctx.clearRect(0, 0, width, height);

      // Subtle guide rail
      ctx.strokeStyle = 'rgba(31, 41, 55, 0.55)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, height / 2);
      ctx.lineTo(width, height / 2);
      ctx.stroke();

      for (let i = 0; i < packets.length; i += 1) {
        const p = packets[i];
        p.x += p.speed * speedMult * dt;
        if (p.x > width + p.len) {
          p.x = -p.len - Math.random() * 20;
          p.y = 4 + Math.random() * (height - 8);
        }
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = palette[p.colorIdx] ?? palette[0];
        ctx.fillRect(p.x, p.y, p.len * (isFlux ? 1.25 : 1), 2);
      }
      ctx.globalAlpha = 1;

      rafId = window.requestAnimationFrame(frame);
    };

    const startOrStop = () => {
      const rect = canvas.getBoundingClientRect();
      if (shouldReduce() || document.hidden) {
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
        drawStatic(rect.width || 300, rect.height || 28);
      } else if (!rafId) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(frame);
      }
    };

    startOrStop();
    window.addEventListener('resize', resize);
    mediaQuery.addEventListener('change', startOrStop);
    document.addEventListener('visibilitychange', startOrStop);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      mediaQuery.removeEventListener('change', startOrStop);
      document.removeEventListener('visibilitychange', startOrStop);
    };
  }, [reducedMotionSetting]);

  return (
    <div
      className="w-full h-7 shrink-0 border-b border-border-hairline bg-[#070B10] overflow-hidden relative"
      aria-hidden="true"
    >
      <canvas ref={canvasRef} className="block w-full h-full" />
      <div className="pointer-events-none absolute inset-0 px-2.5 sm:px-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-mono text-[10px] font-bold tracking-widest text-accent-cyan/80 uppercase shrink-0">
            NET::STREAM
          </span>
          <span className="hidden sm:inline font-mono text-[10px] text-text-muted/70 uppercase truncate">
            TUNNEL: AES-256 · ACT_0{unlockedAct}
          </span>
        </div>
        <div className="flex items-center gap-2 font-mono text-[10px] font-bold tracking-wider uppercase shrink-0">
          {fluxOn && (
            <span className="text-accent-amber">2× FLUX</span>
          )}
          <span
            className={
              isThrottled
                ? 'text-accent-red'
                : redlineActive
                  ? 'text-accent-amber'
                  : 'text-accent-emerald/85'
            }
          >
            {isThrottled ? 'THROTTLED' : redlineActive ? 'REDLINE ACTIVE' : 'STREAM: NOMINAL'}
          </span>
        </div>
      </div>
    </div>
  );
}
