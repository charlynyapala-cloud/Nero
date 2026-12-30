import { useCallback, useEffect, useRef, useState } from 'react';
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

/**
 * Lazy-loads the YouTube IFrame API strictly on first user gesture or explicit tap
 * so initial page load inside mobile/Instagram in-app browsers has zero YouTube lag.
 */
export function BackgroundMusic({ isLightTheme = false }: BackgroundMusicProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YTPlayer | null>(null);
  const videoIdxRef = useRef(0);
  const loadRequestedRef = useRef(false);
  const mountedRef = useRef(true);

  const [muted, setMuted] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [isPlaying, setIsPlaying] = useState(false);

  const mutedRef = useRef(muted);
  mutedRef.current = muted;

  const ensurePlayerLoaded = useCallback(() => {
    if (loadRequestedRef.current || !mountedRef.current) return;
    loadRequestedRef.current = true;

    const initPlayer = () => {
      if (!mountedRef.current || !containerRef.current || !window.YT?.Player || playerRef.current) {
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
            if (!mountedRef.current || !playerRef.current) return;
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
            if (!mountedRef.current || !playerRef.current) return;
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
            if (!mountedRef.current || !playerRef.current) return;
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
  }, []);

  // Wait for first user gesture before fetching YouTube iframe_api so initial load stays ultra-fast
  useEffect(() => {
    mountedRef.current = true;
    if (muted) return () => {
      mountedRef.current = false;
    };

    const onFirstGesture = () => {
      if (!mutedRef.current) {
        ensurePlayerLoaded();
        if (playerRef.current) {
          try {
            playerRef.current.unMute();
            playerRef.current.setVolume(DEFAULT_VOLUME);
            playerRef.current.playVideo();
          } catch {
            // Wait for direct button click
          }
        }
      }
    };

    window.addEventListener('pointerdown', onFirstGesture, { passive: true, once: true });
    window.addEventListener('keydown', onFirstGesture, { passive: true, once: true });
    return () => {
      mountedRef.current = false;
      window.removeEventListener('pointerdown', onFirstGesture);
      window.removeEventListener('keydown', onFirstGesture);
      try {
        playerRef.current?.destroy();
      } catch {
        // Ignore teardown race
      }
      playerRef.current = null;
    };
  }, [ensurePlayerLoaded, muted]);

  const toggleAudio = () => {
    const p = playerRef.current;

    if (!p && !muted) {
      ensurePlayerLoaded();
      return;
    }

    if (p && !muted && !isPlaying) {
      try {
        p.unMute();
        p.setVolume(DEFAULT_VOLUME);
        p.playVideo();
        setIsPlaying(true);
      } catch {
        // Ignore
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

    if (!nextMuted && !p) {
      ensurePlayerLoaded();
      return;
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
        className={`fixed bottom-4 right-4 z-40 inline-flex items-center gap-2.5 px-3.5 py-2.5 text-xs font-medium shadow-lg transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 ${
          isLightTheme
            ? 'rounded-none bg-[#0D0D0E] text-[#F5F3EE] border border-black/20 hover:bg-neutral-800 focus-visible:ring-black'
            : 'rounded-full bg-[#111113]/95 md:backdrop-blur-md text-[#F5F3EE] border border-white/15 hover:border-white/35 shadow-black/60 focus-visible:ring-white'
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
