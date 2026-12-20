import { useCallback, useEffect, useRef, useState, type PointerEvent } from 'react';
import { MoveHorizontal, Pause, Play, RotateCw, Volume2, VolumeX } from 'lucide-react';
import { SafeImage } from './SafeImage';
import type { ProductCategory } from '../types/store';

interface Product360ViewerProps {
  title: string;
  imageUrl: string;
  backImageUrl?: string | null;
  videoUrl?: string | null;
  category?: ProductCategory;
  aspectClass?: string;
  surface?: 'dark' | 'light';
  compact?: boolean;
}

/**
 * Displays fashion product media cleanly:
 * - Video items play smoothly with optional horizontal drag-scrubbing for 360° clips.
 * - Static images display flat and still (no 360° rotation on photos), with a simple
 *   Front / Back switch in detail view when a back photo is attached.
 */
export function Product360Viewer({
  title,
  imageUrl,
  backImageUrl,
  videoUrl,
  category = 'fashion',
  aspectClass = 'aspect-[4/3]',
  surface = 'dark',
  compact = false,
}: Product360ViewerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const dragRef = useRef<{ active: boolean; startX: number; startTime: number }>({
    active: false,
    startX: 0,
    startTime: 0,
  });

  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(true);
  const [duration, setDuration] = useState(0);
  const [progress, setProgress] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [activeSide, setActiveSide] = useState<'front' | 'back'>('front');

  const hasVideo = Boolean(
    !compact &&
      videoUrl &&
      (videoUrl.startsWith('blob:') || /\.(mp4|webm|mov)(\?.*)?$/i.test(videoUrl)),
  );
  const hasDistinctBack = Boolean(
    backImageUrl && backImageUrl.trim() && backImageUrl.trim() !== imageUrl.trim(),
  );

  useEffect(() => {
    setActiveSide('front');
  }, [imageUrl, backImageUrl]);

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid || !hasVideo) return;
    const onLoaded = () => {
      if (Number.isFinite(vid.duration) && vid.duration > 0) setDuration(vid.duration);
    };
    const onTime = () => {
      if (vid.duration > 0 && !dragRef.current.active) {
        setProgress(vid.currentTime / vid.duration);
      }
    };
    vid.addEventListener('loadedmetadata', onLoaded);
    vid.addEventListener('timeupdate', onTime);
    return () => {
      vid.removeEventListener('loadedmetadata', onLoaded);
      vid.removeEventListener('timeupdate', onTime);
    };
  }, [hasVideo]);

  const togglePlay = useCallback(() => {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.paused) {
      void vid.play().then(() => setIsPlaying(true)).catch(() => {});
    } else {
      vid.pause();
      setIsPlaying(false);
    }
  }, []);

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!hasVideo) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startTime: videoRef.current?.currentTime ?? 0,
    };
    if (videoRef.current) {
      videoRef.current.pause();
      setIsPlaying(false);
    }
    setIsDragging(true);
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!hasVideo || !dragRef.current.active || !videoRef.current || duration <= 0) return;
    const dx = e.clientX - dragRef.current.startX;
    const deltaTime = (dx / 300) * duration;
    let nextTime = (dragRef.current.startTime + deltaTime) % duration;
    if (nextTime < 0) nextTime += duration;
    videoRef.current.currentTime = nextTime;
    setProgress(nextTime / duration);
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
    setIsDragging(false);
  };

  const displayAngle = Math.round(progress * 360) % 360;
  const bgClass = surface === 'light' ? 'bg-[#ECEAE4]' : 'bg-black';
  const controlText = surface === 'light' ? 'text-neutral-700' : 'text-neutral-400';

  if (!hasVideo) {
    const shownImage =
      activeSide === 'back' && hasDistinctBack && backImageUrl ? backImageUrl : imageUrl;

    return (
      <div className="relative flex flex-col w-full">
        <div
          className={`relative w-full ${aspectClass} overflow-hidden flex items-center justify-center ${bgClass}`}
        >
          <SafeImage
            src={shownImage}
            alt={activeSide === 'back' ? `${title} back` : title}
            category={category}
            className="w-full h-full object-contain transition-transform duration-300 group-hover:scale-[1.02]"
          />
        </div>

        {!compact && hasDistinctBack && (
          <div className="mt-2.5 flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => setActiveSide('front')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                activeSide === 'front'
                  ? surface === 'light'
                    ? 'bg-black border-black text-white'
                    : 'bg-[#F5F3EE] border-[#F5F3EE] text-black'
                  : surface === 'light'
                  ? 'bg-white border-black/15 text-neutral-700 hover:border-black'
                  : 'bg-black border-white/15 text-neutral-300 hover:border-white/40'
              }`}
            >
              Front
            </button>
            <button
              type="button"
              onClick={() => setActiveSide('back')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                activeSide === 'back'
                  ? surface === 'light'
                    ? 'bg-black border-black text-white'
                    : 'bg-[#F5F3EE] border-[#F5F3EE] text-black'
                  : surface === 'light'
                  ? 'bg-white border-black/15 text-neutral-700 hover:border-black'
                  : 'bg-black border-white/15 text-neutral-300 hover:border-white/40'
              }`}
            >
              Back
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="relative flex flex-col w-full select-none">
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={`relative w-full ${aspectClass} overflow-hidden flex items-center justify-center bg-black ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
        aria-label={`${title} 360° video view`}
      >
        <video
          ref={videoRef}
          src={videoUrl ?? undefined}
          autoPlay
          loop
          muted={isMuted}
          playsInline
          preload="auto"
          className="w-full h-full object-contain pointer-events-none bg-black"
        />

        <span className="pointer-events-none absolute top-2.5 right-2.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono tabular-nums backdrop-blur-sm bg-black/75 text-[#F5F3EE] border border-white/10">
          <RotateCw className="w-2.5 h-2.5" />
          360°
        </span>
      </div>

      {!compact && (
        <div className={`mt-2 flex items-center gap-2.5 text-[11px] ${controlText}`}>
          <button
            type="button"
            onClick={togglePlay}
            aria-label={isPlaying ? 'Pause video' : 'Play video'}
            className="p-1 hover:opacity-100 opacity-80 transition-opacity shrink-0"
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </button>

          <input
            type="range"
            min={0}
            max={1}
            step={0.002}
            value={progress}
            onChange={(e) => {
              const ratio = Number(e.target.value);
              if (videoRef.current && duration > 0) {
                videoRef.current.pause();
                setIsPlaying(false);
                videoRef.current.currentTime = ratio * duration;
                setProgress(ratio);
              }
            }}
            aria-label="Scrub video"
            className="turntable-range flex-1"
          />

          <span className="font-mono tabular-nums w-8 text-right shrink-0">{displayAngle}°</span>

          <button
            type="button"
            onClick={() => {
              if (!videoRef.current) return;
              videoRef.current.muted = !videoRef.current.muted;
              setIsMuted(videoRef.current.muted);
            }}
            aria-label={isMuted ? 'Unmute video' : 'Mute video'}
            className="p-1 hover:opacity-100 opacity-80 transition-opacity shrink-0"
          >
            {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      )}

      {!compact && (
        <p className={`mt-1 inline-flex items-center gap-1 text-[10px] ${controlText} opacity-75`}>
          <MoveHorizontal className="w-3 h-3" />
          Drag horizontally to rotate video
        </p>
      )}
    </div>
  );
}
