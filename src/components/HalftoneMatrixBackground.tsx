import { useEffect, useRef } from 'react';

interface HalftoneMatrixBackgroundProps {
  className?: string;
}

/**
 * Watermark-free animated monochrome square-dot halftone wave matrix.
 * Renders smoothly on a full-bleed HTML5 canvas behind the Fashion section.
 */
export function HalftoneMatrixBackground({ className = '' }: HalftoneMatrixBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

    let rafId = 0;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let cols = 0;
    let rows = 0;
    let step = 18;
    let offsetX = 0;
    let offsetY = 0;
    let paused = document.hidden;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Keep dot density consistent with the reference LED matrix across viewports
      step = width < 640 ? 15 : width < 1280 ? 18 : 20;
      cols = Math.ceil(width / step) + 1;
      rows = Math.ceil(height / step) + 1;
      offsetX = (width - (cols - 1) * step) / 2;
      offsetY = (height - (rows - 1) * step) / 2;
    };

    const drawFrame = (timeSeconds: number) => {
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, width, height);

      const maxSquare = step * 0.56;
      const minSquare = step * 0.14;
      const range = maxSquare - minSquare;

      for (let r = 0; r < rows; r++) {
        const y = offsetY + r * step;
        const ny = r / Math.max(rows - 1, 1);

        for (let c = 0; c < cols; c++) {
          const x = offsetX + c * step;
          const nx = c / Math.max(cols - 1, 1);

          // Layered drifting diagonal & radial interference waves matching the halftone pulse
          const waveA = Math.sin(nx * 6.2 + ny * 3.1 - timeSeconds * 1.15);
          const waveB = Math.cos(nx * 4.4 - ny * 5.8 + timeSeconds * 0.85);
          const dx = nx - (0.5 + Math.sin(timeSeconds * 0.35) * 0.18);
          const dy = ny - (0.5 + Math.cos(timeSeconds * 0.28) * 0.16);
          const dist = Math.sqrt(dx * dx + dy * dy);
          const radial = Math.sin(dist * 10.5 - timeSeconds * 1.35);

          // Normalize combined intensity to [0, 1] with dark breathing valleys
          const raw = waveA * 0.4 + waveB * 0.32 + radial * 0.28;
          const intensity = Math.max(0, Math.min(1, (raw + 1) * 0.5));
          const shaped = Math.pow(intensity, 1.45);

          // Fade very dim valleys slightly toward pure black like the reference clip
          if (shaped < 0.06) continue;

          const size = minSquare + shaped * range;
          const alpha = 0.22 + shaped * 0.72;
          ctx.fillStyle = `rgba(245, 243, 238, ${alpha.toFixed(3)})`;
          ctx.fillRect(x - size * 0.5, y - size * 0.5, size, size);
        }
      }
    };

    resize();
    drawFrame(1.4);

    let start = performance.now();
    const tick = (now: number) => {
      if (paused) return;
      const elapsed = (now - start) * 0.001 + 1.4;
      drawFrame(elapsed);
      rafId = window.requestAnimationFrame(tick);
    };

    const onVisibilityChange = () => {
      paused = document.hidden;
      if (paused) {
        window.cancelAnimationFrame(rafId);
      } else if (!reducedMotion) {
        start = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    };

    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', onVisibilityChange);

    if (!reducedMotion && !paused) {
      rafId = window.requestAnimationFrame(tick);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`fixed inset-0 w-full h-full pointer-events-none select-none z-0 ${className}`}
    />
  );
}
