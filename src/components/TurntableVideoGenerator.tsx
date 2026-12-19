import { useCallback, useEffect, useRef, useState } from 'react';
import { Download, Film, RotateCw, Upload } from 'lucide-react';

interface TurntableVideoGeneratorProps {
  initialFrontUrl?: string;
  initialBackUrl?: string;
}

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not load image for video export.'));
    img.src = src;
  });
}

function drawContainedTurntableFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  frontImg: HTMLImageElement | null,
  backImg: HTMLImageElement | null,
  angleRad: number,
) {
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, width, height);

  // Subtle top-down museum spotlight halo matching the cream hoodie sample video
  const halo = ctx.createRadialGradient(width * 0.5, height * 0.44, 24, width * 0.5, height * 0.48, width * 0.52);
  halo.addColorStop(0, 'rgba(255,255,255,0.08)');
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, width, height);

  // Turntable floor shadow
  const cosVal = Math.cos(angleRad);
  const absCos = Math.abs(cosVal);
  const showFront = cosVal >= 0;
  const activeImg = showFront ? frontImg : backImg || frontImg;
  if (!activeImg) return;

  ctx.save();
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(width * 0.5, height * 0.87, width * 0.22, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Compute contained aspect fit
  const maxW = width * 0.72;
  const maxH = height * 0.72;
  const ratio = Math.min(maxW / activeImg.naturalWidth, maxH / activeImg.naturalHeight);
  const drawW = activeImg.naturalWidth * ratio;
  const drawH = activeImg.naturalHeight * ratio;

  // Perspective foreshortening + slight vertical breathing lift
  const liftY = Math.sin(angleRad * 2) * 5;
  const scaleX = Math.max(0.03, absCos);

  ctx.save();
  ctx.translate(width * 0.5, height * 0.47 + liftY);
  ctx.scale(scaleX, 1);

  // Clip rounded studio edge
  const r = 18;
  const x = -drawW / 2;
  const y = -drawH / 2;
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + drawW - r, y);
  ctx.quadraticCurveTo(x + drawW, y, x + drawW, y + r);
  ctx.lineTo(x + drawW, y + drawH - r);
  ctx.quadraticCurveTo(x + drawW, y + drawH, x + drawW - r, y + drawH);
  ctx.lineTo(x + r, y + drawH);
  ctx.quadraticCurveTo(x, y + drawH, x, y + drawH - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
  ctx.clip();

  if (!showFront && !backImg) {
    ctx.scale(-1, 1);
  }
  ctx.drawImage(activeImg, x, y, drawW, drawH);

  // Dynamic grazing rim shading as the garment turns past 90° / 270°
  const edgeShade = (1 - absCos) * 0.62;
  if (edgeShade > 0.02) {
    ctx.fillStyle = `rgba(0,0,0,${edgeShade.toFixed(3)})`;
    ctx.fillRect(x, y, drawW, drawH);
  }
  ctx.restore();
}

/**
 * In-browser Front + Back 360° Turntable Video Generator.
 * Takes local photo uploads or URLs, previews the continuous spin in real time,
 * and encodes a downloadable .webm 360° loop via canvas.captureStream() + MediaRecorder.
 */
export function TurntableVideoGenerator({
  initialFrontUrl = '',
  initialBackUrl = '',
}: TurntableVideoGeneratorProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const frontImgRef = useRef<HTMLImageElement | null>(null);
  const backImgRef = useRef<HTMLImageElement | null>(null);

  const [frontPreview, setFrontPreview] = useState(initialFrontUrl);
  const [backPreview, setBackPreview] = useState(initialBackUrl);
  const [recording, setRecording] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [genError, setGenError] = useState('');

  useEffect(() => {
    if (initialFrontUrl && !frontPreview) setFrontPreview(initialFrontUrl);
  }, [initialFrontUrl, frontPreview]);

  useEffect(() => {
    if (initialBackUrl && !backPreview) setBackPreview(initialBackUrl);
  }, [initialBackUrl, backPreview]);

  useEffect(() => {
    let active = true;
    if (!frontPreview) {
      frontImgRef.current = null;
      return;
    }
    loadHtmlImage(frontPreview)
      .then((img) => {
        if (active) frontImgRef.current = img;
      })
      .catch(() => {
        if (active) frontImgRef.current = null;
      });
    return () => {
      active = false;
    };
  }, [frontPreview]);

  useEffect(() => {
    let active = true;
    if (!backPreview) {
      backImgRef.current = null;
      return;
    }
    loadHtmlImage(backPreview)
      .then((img) => {
        if (active) backImgRef.current = img;
      })
      .catch(() => {
        if (active) backImgRef.current = null;
      });
    return () => {
      active = false;
    };
  }, [backPreview]);

  // Clean up generated object URLs
  useEffect(() => {
    return () => {
      if (videoUrl) URL.revokeObjectURL(videoUrl);
    };
  }, [videoUrl]);

  // Live preview spin loop
  useEffect(() => {
    if (recording) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    const start = performance.now();
    const render = (now: number) => {
      const elapsedSec = (now - start) / 1000;
      const angleRad = (elapsedSec * Math.PI * 2) / 6;
      drawContainedTurntableFrame(
        ctx,
        canvas.width,
        canvas.height,
        frontImgRef.current,
        backImgRef.current,
        angleRad,
      );
      raf = window.requestAnimationFrame(render);
    };
    raf = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(raf);
  }, [recording, frontPreview, backPreview]);

  const handleFilePick = (side: 'front' | 'back', file: File | null) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (side === 'front') setFrontPreview(dataUrl);
      else setBackPreview(dataUrl);
      setVideoUrl(null);
      setGenError('');
    };
    reader.readAsDataURL(file);
  };

  const generateVideo = useCallback(async () => {
    const canvas = canvasRef.current;
    if (!canvas || !frontImgRef.current) {
      setGenError('Add a front photo first to build the 360° video.');
      return;
    }
    if (typeof MediaRecorder === 'undefined' || !canvas.captureStream) {
      setGenError('This browser does not support video export. Try Chrome, Edge, or Firefox.');
      return;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    setGenError('');
    setRecording(true);
    setProgressPct(0);
    if (videoUrl) {
      URL.revokeObjectURL(videoUrl);
      setVideoUrl(null);
    }

    try {
      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : MediaRecorder.isTypeSupported('video/webm')
        ? 'video/webm'
        : '';

      const stream = canvas.captureStream(30);
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      const chunks: BlobPart[] = [];

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunks.push(e.data);
      };

      const stopped = new Promise<void>((resolve) => {
        recorder.onstop = () => resolve();
      });

      const DURATION_MS = 5200; // Calm, smooth 360° loop
      recorder.start();
      const startTime = performance.now();

      await new Promise<void>((resolve) => {
        const step = (now: number) => {
          const elapsed = now - startTime;
          const t = Math.min(1, elapsed / DURATION_MS);
          const angleRad = t * Math.PI * 2;
          drawContainedTurntableFrame(
            ctx,
            canvas.width,
            canvas.height,
            frontImgRef.current,
            backImgRef.current,
            angleRad,
          );
          setProgressPct(Math.round(t * 100));
          if (t < 1) {
            window.requestAnimationFrame(step);
          } else {
            resolve();
          }
        };
        window.requestAnimationFrame(step);
      });

      recorder.stop();
      await stopped;

      const blob = new Blob(chunks, { type: mimeType || 'video/webm' });
      const url = URL.createObjectURL(blob);
      setVideoUrl(url);
    } catch (err) {
      setGenError(err instanceof Error ? err.message : 'Unable to encode 360° video.');
    } finally {
      setRecording(false);
    }
  }, [videoUrl]);

  return (
    <div className="rounded-xl border border-white/10 bg-black p-4 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-xs font-semibold text-[#F5F3EE] inline-flex items-center gap-1.5">
            <Film className="w-3.5 h-3.5" />
            Create 360° video from front &amp; back photos
          </h3>
          <p className="mt-1 text-[11px] text-neutral-400 leading-relaxed">
            Pick your front and back garment photos to preview and download a smooth rotating <span className="font-mono">.webm</span> clip.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col items-center justify-center gap-1.5 px-3 py-3 rounded-lg border border-dashed border-white/20 hover:border-white/40 cursor-pointer text-[11px] text-neutral-300 transition-colors">
          <Upload className="w-3.5 h-3.5 text-neutral-400" />
          <span>{frontPreview ? 'Replace front photo' : 'Upload front photo'}</span>
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => handleFilePick('front', e.target.files?.[0] ?? null)}
          />
        </label>

        <label className="flex flex-col items-center justify-center gap-1.5 px-3 py-3 rounded-lg border border-dashed border-white/20 hover:border-white/40 cursor-pointer text-[11px] text-neutral-300 transition-colors">
          <Upload className="w-3.5 h-3.5 text-neutral-400" />
          <span>{backPreview ? 'Replace back photo' : 'Upload back photo'}</span>
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => handleFilePick('back', e.target.files?.[0] ?? null)}
          />
        </label>
      </div>

      <div className="relative w-full aspect-[4/3] max-h-[240px] rounded-lg overflow-hidden bg-black border border-white/[0.08] flex items-center justify-center">
        <canvas ref={canvasRef} width={540} height={405} className="w-full h-full object-contain" />
        <span className="pointer-events-none absolute top-2 right-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/75 border border-white/10 text-[9px] font-mono text-[#F5F3EE]">
          <RotateCw className={`w-2.5 h-2.5 ${recording ? 'animate-spin' : ''}`} />
          {recording ? `${progressPct}%` : 'LIVE PREVIEW'}
        </span>
      </div>

      {genError && <p className="text-[11px] text-red-400">{genError}</p>}

      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          disabled={recording || !frontPreview}
          onClick={() => void generateVideo()}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#F5F3EE] text-black hover:bg-[#E6E2D8] disabled:opacity-40"
        >
          <Film className="w-3.5 h-3.5" />
          {recording ? `Recording (${progressPct}%)...` : 'Create 360° video (.webm)'}
        </button>

        {videoUrl && (
          <a
            href={videoUrl}
            download="nero-360-turntable.webm"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg border border-white/20 text-[#F5F3EE] hover:bg-white/10"
          >
            <Download className="w-3.5 h-3.5" />
            Download 360° video
          </a>
        )}
      </div>

      {videoUrl && (
        <div className="pt-2 space-y-2 border-t border-white/10">
          <p className="text-[11px] text-emerald-300">
            Ready! Your seamless 360° clip is generated below. To show it live on the store, paste your hosted link above or save both front &amp; back image URLs for instant 3D rotation.
          </p>
          <video
            src={videoUrl}
            autoPlay
            loop
            muted
            playsInline
            controls
            className="w-full max-h-[200px] rounded-lg bg-black border border-white/10 object-contain"
          />
        </div>
      )}
    </div>
  );
}
