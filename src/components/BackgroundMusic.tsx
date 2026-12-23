import { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';

const TRACK_TITLE = 'African Sunset';
const TRACK_ARTIST = 'The Bata Shoeshine Boys';
const PLAYLIST_VIDEO_IDS = [
  '1KpEFpziEZA',
  'JJfJuAt62S0',
  'wvW6c93i50Q',
  'sOvQ1rTkY70',
];
const STORAGE_KEY = 'nero_bgm_muted';
const DEFAULT_VOLUME = 35;

interface YTPlayer {
  playVideo: () => void;
  pauseVideo: () => void;
  mute: () => void;
  unMute: () => void;
  setVolume: (volume: number) => void;
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
  loadVideoById: (videoId: string) => void;
  destroy: () => void;
}

interface YTNamespace {
  Player: new (
    element: HTMLElement | string,
    options: {
      height?: string | number;
      width?: string | number;
      videoId: string;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: () => void;
        onStateChange?: (event: { data: number }) => void;
        onError?: () => void;
      };
    },
  ) => YTPlayer;
  PlayerState?: {
    ENDED: number;
    PLAYING: number;
    PAUSED: number;
  };
}

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

interface BackgroundMusicProps {
  isLightTheme?: boolean;
}

export function BackgroundMusic({ isLightTheme = false }: BackgroundMusicProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YTPlayer | null>(null);
  const videoIdxRef = useRef(0);

  const [muted, setMuted] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [isPlaying, setIsPlaying] = useState(false);
  const [ready, setReady] = useState(false);

  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const isPlayingRef = useRef(isPlaying);
  isPlayingRef.current = isPlaying;

  useEffect(() => {
    let cancelled = false;

    const initPlayer = () => {
      if (cancelled || !containerRef.current || !window.YT?.Player || playerRef.current) {
        return;
      }

      const mountTarget = document.createElement('div');
      containerRef.current.innerHTML = '';
      containerRef.current.appendChild(mountTarget);

      playerRef.current = new window.YT.Player(mountTarget, {
        width: 200,
        height: 200,
        videoId: PLAYLIST_VIDEO_IDS[0],
        playerVars: {
          autoplay: mutedRef.current ? 0 : 1,
          controls: 0,
          disablekb: 1,
          fs: 0,
          iv_load_policy: 3,
          loop: 1,
          modestbranding: 1,
          playlist: PLAYLIST_VIDEO_IDS[0],
          playsinline: 1,
          rel: 0,
          origin: window.location.origin,
        },
        events: {
          onReady: () => {
            if (cancelled || !playerRef.current) return;
            setReady(true);
            playerRef.current.setVolume(DEFAULT_VOLUME);
            if (mutedRef.current) {
              playerRef.current.mute();
              playerRef.current.pauseVideo();
            } else {
              playerRef.current.unMute();
              playerRef.current.playVideo();
            }
          },
          onStateChange: (event) => {
            if (cancelled || !playerRef.current) return;
            const PLAYING = window.YT?.PlayerState?.PLAYING ?? 1;
            const ENDED = window.YT?.PlayerState?.ENDED ?? 0;
            if (event.data === PLAYING) {
              setIsPlaying(true);
            } else if (event.data === ENDED) {
              playerRef.current.seekTo(0, true);
              if (!mutedRef.current) {
                playerRef.current.playVideo();
              }
            } else {
              setIsPlaying(false);
            }
          },
          onError: () => {
            if (cancelled || !playerRef.current) return;
            const nextIdx = videoIdxRef.current + 1;
            if (nextIdx < PLAYLIST_VIDEO_IDS.length) {
              videoIdxRef.current = nextIdx;
              playerRef.current.loadVideoById(PLAYLIST_VIDEO_IDS[nextIdx]);
              if (!mutedRef.current) {
                playerRef.current.unMute();
                playerRef.current.setVolume(DEFAULT_VOLUME);
              }
            }
          },
        },
      });
    };

    if (window.YT?.Player) {
      initPlayer();
    } else {
      const prevCallback = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        prevCallback?.();
        initPlayer();
      };
      if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
        const script = document.createElement('script');
        script.src = 'https://www.youtube.com/iframe_api';
        script.async = true;
        document.head.appendChild(script);
      }
    }

    return () => {
      cancelled = true;
      try {
        playerRef.current?.destroy();
      } catch {
        // Ignore teardown race
      }
      playerRef.current = null;
    };
  }, []);

  // Unlock audio smoothly on first user gesture if browser autoplay was held back
  useEffect(() => {
    if (muted || isPlaying) return;

    const unlock = () => {
      if (mutedRef.current || isPlayingRef.current) return;
      const p = playerRef.current;
      if (!p) return;
      try {
        p.unMute();
        p.setVolume(DEFAULT_VOLUME);
        p.playVideo();
      } catch {
        // Wait for direct click
      }
    };

    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, [muted, isPlaying, ready]);

  const toggleAudio = () => {
    const p = playerRef.current;

    if (!muted && !isPlaying) {
      // Browser blocked autoplay; tapping button starts playback without muting
      if (p) {
        try {
          p.unMute();
          p.setVolume(DEFAULT_VOLUME);
          p.playVideo();
          setIsPlaying(true);
        } catch {
          // Ignore
        }
      }
      return;
    }

    const nextMuted = !muted;
    setMuted(nextMuted);
    try {
      window.localStorage.setItem(STORAGE_KEY, nextMuted ? '1' : '0');
    } catch {
      // Ignore storage error
    }

    if (!p) return;
    try {
      if (nextMuted) {
        p.mute();
        p.pauseVideo();
        setIsPlaying(false);
      } else {
        p.unMute();
        p.setVolume(DEFAULT_VOLUME);
        p.playVideo();
      }
    } catch {
      // Ignore
    }
  };

  return (
    <>
      {/* Minimal off-screen YouTube audio container (kept non-zero size so browsers allow playback) */}
      <div
        ref={containerRef}
        aria-hidden="true"
        className="fixed bottom-0 left-0 w-px h-px opacity-0 pointer-events-none overflow-hidden"
      />

      <button
        type="button"
        onClick={toggleAudio}
        title={`${TRACK_TITLE} — ${TRACK_ARTIST}`}
        aria-label={
          muted
            ? `Unmute background music: ${TRACK_TITLE} by ${TRACK_ARTIST}`
            : isPlaying
              ? `Mute background music: ${TRACK_TITLE} by ${TRACK_ARTIST}`
              : `Play background music: ${TRACK_TITLE} by ${TRACK_ARTIST}`
        }
        className={`fixed bottom-5 right-5 z-40 inline-flex items-center gap-2.5 px-3.5 py-2.5 text-xs font-medium shadow-lg transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 ${
          isLightTheme
            ? 'rounded-none bg-[#0D0D0E] text-[#F5F3EE] border border-black/20 hover:bg-neutral-800 focus-visible:ring-black'
            : 'rounded-full bg-[#111113]/95 backdrop-blur-md text-[#F5F3EE] border border-white/15 hover:border-white/35 shadow-black/60 focus-visible:ring-white'
        }`}
      >
        {muted ? (
          <VolumeX className="w-4 h-4 text-neutral-400 shrink-0" />
        ) : (
          <Volume2 className="w-4 h-4 text-[#F5F3EE] shrink-0" />
        )}

        <span className="hidden sm:inline max-w-[140px] truncate tracking-tight">
          {muted ? 'Music Off' : TRACK_TITLE}
        </span>

        {!muted && isPlaying && (
          <span className="flex items-end gap-[2px] h-3" aria-hidden="true">
            <span className="w-[2px] h-2 bg-[#F5F3EE] animate-pulse" />
            <span className="w-[2px] h-3 bg-[#F5F3EE] animate-pulse [animation-delay:150ms]" />
            <span className="w-[2px] h-1.5 bg-[#F5F3EE] animate-pulse [animation-delay:300ms]" />
          </span>
        )}
      </button>
    </>
  );
}
