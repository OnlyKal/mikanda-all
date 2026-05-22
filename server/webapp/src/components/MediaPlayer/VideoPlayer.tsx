import React, { useState, useRef, useEffect, useCallback, useId } from 'react';
import { createPortal } from 'react-dom';
import {
  FiPlay, FiPause, FiVolume2, FiVolumeX, FiVolume1,
  FiMaximize, FiMinimize, FiX, FiRotateCcw, FiRotateCw,
  FiSettings
} from 'react-icons/fi';

// ====================
// TYPES
// ====================
interface VideoPlayerProps {
  src: string;
  poster?: string;
  caption?: string;
  isFirst?: boolean;
}

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];
const PAUSE_OTHER_VIDEOS_EVENT = 'mk-pause-other-videos';

// ====================
// COMPONENT
// ====================
const VideoPlayer: React.FC<VideoPlayerProps> = ({
  src,
  poster,
  caption,
  isFirst = false
}) => {
  const playerId = useId();

  // ─── MODAL LIFECYCLE ───
  const [modalOpen, setModalOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const closingRef = useRef(false);

  // ─── PLAYER STATE (resets when modal closes) ───
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [buffered, setBuffered] = useState(0);
  const [loading, setLoading] = useState(false);

  // ─── PERSISTENT SETTINGS (survive across open/close) ───
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);

  // ─── UI STATE ───
  const [showControls, setShowControls] = useState(true);
  const [showSpeedMenu, setShowSpeedMenu] = useState(false);
  const [showVolumeSlider, setShowVolumeSlider] = useState(false);
  const [seekPreview, setSeekPreview] = useState<{ percent: number; time: number } | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // ─── REFS ───
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const modalContentRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const volumeBarRef = useRef<HTMLDivElement>(null);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prevVolumeRef = useRef(1);
  const doubleTapRef = useRef({ time: 0, x: 0 });
  const scrollLockedRef = useRef(false);

  // Keep settings in a ref so the video ref-callback always reads current values
  const settingsRef = useRef({ volume: 1, isMuted: false, speed: 1 });
  settingsRef.current.volume = volume;
  settingsRef.current.isMuted = isMuted;
  settingsRef.current.speed = playbackSpeed;

  // ─── HELPERS ───
  const formatTime = (t: number): string => {
    if (!isFinite(t) || isNaN(t)) return '0:00';
    const m = Math.floor(t / 60);
    const s = Math.floor(t % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  // ─── SCROLL LOCK (coordinated with ImageViewer) ───
  const lockScroll = useCallback(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const w = window as any;
    w.__mk_scroll_lock_count = (w.__mk_scroll_lock_count || 0) + 1;
    document.body.style.overflow = 'hidden';
    scrollLockedRef.current = true;
  }, []);

  const unlockScroll = useCallback(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const w = window as any;
    w.__mk_scroll_lock_count = Math.max(0, (w.__mk_scroll_lock_count || 1) - 1);
    if (w.__mk_scroll_lock_count === 0) {
      document.body.style.overflow = '';
    }
    scrollLockedRef.current = false;
  }, []);

  // ─── VIDEO REF CALLBACK ───
  // Called when the modal <video> mounts/unmounts. Applies saved settings immediately.
  const videoRefCallback = useCallback((node: HTMLVideoElement | null) => {
    videoRef.current = node;
    if (node) {
      const s = settingsRef.current;
      node.volume = s.volume;
      node.muted = s.isMuted;
      node.playbackRate = s.speed;
    }
  }, []);

  // ─── MODAL OPEN / CLOSE ───
  const openModal = useCallback(() => {
    if (closingRef.current) return;
    setModalOpen(true);
    setLoading(true);
    lockScroll();
  }, [lockScroll]);

  const closeModal = useCallback(async () => {
    // Prevent double-close
    if (closingRef.current) return;
    closingRef.current = true;

    // 1. Stop video immediately
    const video = videoRef.current;
    if (video) video.pause();

    // 2. Exit fullscreen
    if (document.fullscreenElement) {
      try { await document.exitFullscreen(); } catch { /* ignore */ }
    }

    // 3. Fade-out animation
    setClosing(true);

    // 4. After animation: unmount modal, full reset
    closeTimerRef.current = setTimeout(() => {
      closeTimerRef.current = null;
      setModalOpen(false);
      setClosing(false);
      closingRef.current = false;
      unlockScroll();

      // Reset all player state
      setIsPlaying(false);
      setCurrentTime(0);
      setDuration(0);
      setBuffered(0);
      setLoading(false);
      setShowControls(true);
      setShowSpeedMenu(false);
      setShowVolumeSlider(false);
      setSeekPreview(null);
      setIsFullscreen(false);
    }, 200);
  }, [unlockScroll]);

  // ─── VIDEO EVENT HANDLERS (React event props — no addEventListener) ───
  const handlePlay = useCallback(() => {
    if (closingRef.current) return;
    setIsPlaying(true);
    setLoading(false);
    window.dispatchEvent(new CustomEvent(PAUSE_OTHER_VIDEOS_EVENT, { detail: playerId }));
  }, [playerId]);

  const handlePause = useCallback(() => {
    if (closingRef.current) return;
    setIsPlaying(false);
  }, []);

  const handleTimeUpdate = useCallback(() => {
    if (closingRef.current) return;
    const video = videoRef.current;
    if (video) setCurrentTime(video.currentTime);
  }, []);

  const handleDurationChange = useCallback(() => {
    const video = videoRef.current;
    if (video && isFinite(video.duration)) setDuration(video.duration);
  }, []);

  const handleWaiting = useCallback(() => {
    if (!closingRef.current) setLoading(true);
  }, []);

  const handleCanPlay = useCallback(() => {
    setLoading(false);
    // Safety net: if autoPlay didn't trigger, play manually
    const video = videoRef.current;
    if (video && video.paused && !closingRef.current) {
      video.play().catch(() => {});
    }
  }, []);

  const handleProgress = useCallback(() => {
    const video = videoRef.current;
    if (!video || !video.buffered.length || !video.duration || !isFinite(video.duration)) return;
    const val = (video.buffered.end(video.buffered.length - 1) / video.duration) * 100;
    setBuffered(Math.min(100, Math.max(0, val)));
  }, []);

  const handleLoadedData = useCallback(() => {
    setLoading(false);
  }, []);

  const handleEnded = useCallback(() => {
    if (!closingRef.current) setIsPlaying(false);
  }, []);

  const handleError = useCallback(() => {
    if (!closingRef.current) setLoading(false);
  }, []);

  // ─── PLAYBACK CONTROLS ───
  const togglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video || closingRef.current) return;
    if (video.paused) {
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  }, []);

  const seek = useCallback((seconds: number) => {
    const video = videoRef.current;
    if (!video || closingRef.current) return;
    video.currentTime = Math.max(0, Math.min(video.duration || 0, video.currentTime + seconds));
  }, []);

  const seekTo = useCallback((percent: number) => {
    const video = videoRef.current;
    if (!video || !video.duration || closingRef.current) return;
    video.currentTime = percent * video.duration;
  }, []);

  const setVolumeValue = useCallback((newVol: number) => {
    const video = videoRef.current;
    if (!video) return;
    const v = Math.max(0, Math.min(1, newVol));
    video.volume = v;
    setVolume(v);
    setIsMuted(v === 0);
    video.muted = v === 0;
  }, []);

  const toggleMute = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    if (video.muted) {
      video.muted = false;
      const restored = prevVolumeRef.current > 0 ? prevVolumeRef.current : 0.5;
      video.volume = restored;
      setVolume(restored);
      setIsMuted(false);
    } else {
      prevVolumeRef.current = video.volume > 0 ? video.volume : 0.5;
      video.muted = true;
      setIsMuted(true);
    }
  }, []);

  const changeSpeed = useCallback((speed: number) => {
    const video = videoRef.current;
    if (video) video.playbackRate = speed;
    setPlaybackSpeed(speed);
    setShowSpeedMenu(false);
  }, []);

  // ─── UI INTERACTION HANDLERS ───
  const handleProgressClick = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const bar = progressRef.current;
    if (!bar) return;
    const rect = bar.getBoundingClientRect();
    const percent = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    seekTo(percent);
    setSeekPreview(null);
  }, [seekTo]);

  const handleProgressHover = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const bar = progressRef.current;
    const video = videoRef.current;
    if (!bar || !video?.duration) return;
    const rect = bar.getBoundingClientRect();
    const percent = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    setSeekPreview({ percent, time: percent * video.duration });
  }, []);

  const handleVolumeBarClick = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const bar = volumeBarRef.current;
    if (!bar) return;
    const rect = bar.getBoundingClientRect();
    const percent = 1 - (e.clientY - rect.top) / rect.height;
    setVolumeValue(percent);
  }, [setVolumeValue]);

  // ─── FULLSCREEN ───
  const toggleFullscreen = useCallback(async () => {
    const container = modalContentRef.current;
    if (!container) return;
    try {
      if (!document.fullscreenElement) {
        await container.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch (err) {
      console.error('Fullscreen error:', err);
    }
  }, []);

  useEffect(() => {
    const handler = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', handler);
    return () => document.removeEventListener('fullscreenchange', handler);
  }, []);

  // ─── PAUSE OTHER VIDEOS ───
  useEffect(() => {
    const handler = (e: Event) => {
      if ((e as CustomEvent<string>).detail !== playerId) {
        videoRef.current?.pause();
      }
    };
    window.addEventListener(PAUSE_OTHER_VIDEOS_EVENT, handler);
    return () => window.removeEventListener(PAUSE_OTHER_VIDEOS_EVENT, handler);
  }, [playerId]);

  // ─── KEYBOARD SHORTCUTS (only when modal is open) ───
  useEffect(() => {
    if (!modalOpen || closing) return;

    const handleKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      switch (e.key) {
        case ' ':
        case 'k':
          e.preventDefault();
          togglePlay();
          break;
        case 'Escape':
          closeModal();
          break;
        case 'm':
          toggleMute();
          break;
        case 'f':
          toggleFullscreen();
          break;
        case 'ArrowLeft':
          e.preventDefault();
          seek(-10);
          break;
        case 'ArrowRight':
          e.preventDefault();
          seek(10);
          break;
        case 'ArrowUp':
          e.preventDefault();
          if (videoRef.current) setVolumeValue(videoRef.current.volume + 0.1);
          break;
        case 'ArrowDown':
          e.preventDefault();
          if (videoRef.current) setVolumeValue(videoRef.current.volume - 0.1);
          break;
      }
    };

    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [modalOpen, closing, togglePlay, closeModal, toggleMute, toggleFullscreen, seek, setVolumeValue]);

  // ─── AUTO-HIDE CONTROLS ───
  const resetHideTimer = useCallback(() => {
    setShowControls(true);
    setShowSpeedMenu(false);
    setShowVolumeSlider(false);
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    // Only auto-hide if video is playing (read directly from DOM to avoid stale closure)
    const video = videoRef.current;
    if (video && !video.paused) {
      hideTimerRef.current = setTimeout(() => setShowControls(false), 3000);
    }
  }, []);

  // Show controls when paused
  useEffect(() => {
    if (!isPlaying) {
      setShowControls(true);
      if (hideTimerRef.current) {
        clearTimeout(hideTimerRef.current);
        hideTimerRef.current = null;
      }
    }
  }, [isPlaying]);

  // ─── DOUBLE TAP TO SEEK (mobile) ───
  const handleDoubleTap = useCallback((e: React.TouchEvent) => {
    const now = Date.now();
    const x = e.changedTouches[0]?.clientX ?? e.touches[0]?.clientX ?? 0;
    const width = (e.target as HTMLElement).clientWidth;
    const prev = doubleTapRef.current;

    if (now - prev.time < 300 && Math.abs(x - prev.x) < 80) {
      if (x < width / 3) seek(-10);
      else if (x > (width * 2) / 3) seek(10);
      else togglePlay();
      doubleTapRef.current = { time: 0, x: 0 };
    } else {
      doubleTapRef.current = { time: now, x };
    }
  }, [seek, togglePlay]);

  // ─── CLEANUP ON UNMOUNT ───
  useEffect(() => {
    return () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
      if (videoRef.current) {
        videoRef.current.pause();
        videoRef.current.removeAttribute('src');
        videoRef.current.load();
      }
      if (scrollLockedRef.current) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const w = window as any;
        w.__mk_scroll_lock_count = Math.max(0, (w.__mk_scroll_lock_count || 1) - 1);
        if (w.__mk_scroll_lock_count === 0) document.body.style.overflow = '';
      }
    };
  }, []);

  // ─── COMPUTED VALUES ───
  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;
  const VolumeIcon = isMuted || volume === 0 ? FiVolumeX : volume < 0.5 ? FiVolume1 : FiVolume2;

  // ─── CONTROLS RENDER ───
  const renderControls = () => (
    <div className={`mk-video-controls ${showControls || !isPlaying ? 'visible' : ''}`}>
      {/* Progress Bar */}
      <div
        ref={progressRef}
        className="mk-video-progress-container"
        onClick={handleProgressClick}
        onMouseMove={handleProgressHover}
        onMouseLeave={() => setSeekPreview(null)}
      >
        {seekPreview && (
          <div
            className="mk-video-seek-preview"
            style={{ left: `${seekPreview.percent * 100}%` }}
          >
            {formatTime(seekPreview.time)}
          </div>
        )}
        <div className="mk-video-progress">
          <div className="mk-video-buffer" style={{ width: `${buffered}%` }} />
          <div className="mk-video-progress-fill" style={{ width: `${progress}%` }}>
            <div className="mk-video-progress-thumb" />
          </div>
        </div>
      </div>

      {/* Controls Bar */}
      <div className="mk-video-bar">
        <div className="mk-video-bar-left">
          <button className="mk-video-btn" onClick={togglePlay} title={isPlaying ? 'Pause (k)' : 'Lecture (k)'}>
            {isPlaying ? <FiPause size={20} /> : <FiPlay size={20} />}
          </button>

          <button className="mk-video-btn mk-video-btn-skip" onClick={() => seek(-10)} title="Reculer 10s">
            <FiRotateCcw size={18} />
            <span className="mk-video-skip-label">10</span>
          </button>

          <button className="mk-video-btn mk-video-btn-skip" onClick={() => seek(10)} title="Avancer 10s">
            <FiRotateCw size={18} />
            <span className="mk-video-skip-label">10</span>
          </button>

          <div
            className="mk-video-volume-wrapper"
            onMouseEnter={() => setShowVolumeSlider(true)}
            onMouseLeave={() => setShowVolumeSlider(false)}
          >
            <button className="mk-video-btn" onClick={toggleMute} title="Muet (m)">
              <VolumeIcon size={20} />
            </button>
            {showVolumeSlider && (
              <div className="mk-video-volume-slider">
                <div
                  ref={volumeBarRef}
                  className="mk-video-volume-track"
                  onClick={handleVolumeBarClick}
                >
                  <div
                    className="mk-video-volume-fill"
                    style={{ height: `${(isMuted ? 0 : volume) * 100}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          <span className="mk-video-time">
            {formatTime(currentTime)} / {formatTime(duration)}
          </span>
        </div>

        <div className="mk-video-bar-right">
          <div className="mk-video-speed-wrapper">
            <button
              className="mk-video-btn mk-video-btn-speed"
              onClick={() => setShowSpeedMenu(!showSpeedMenu)}
              title="Vitesse"
            >
              <FiSettings size={18} />
              {playbackSpeed !== 1 && <span className="mk-video-speed-badge">{playbackSpeed}x</span>}
            </button>
            {showSpeedMenu && (
              <div className="mk-video-speed-menu">
                {SPEEDS.map(speed => (
                  <button
                    key={speed}
                    className={`mk-video-speed-option ${speed === playbackSpeed ? 'active' : ''}`}
                    onClick={() => changeSpeed(speed)}
                  >
                    {speed}x
                  </button>
                ))}
              </div>
            )}
          </div>

          <button className="mk-video-btn" onClick={toggleFullscreen} title="Plein écran (f)">
            {isFullscreen ? <FiMinimize size={20} /> : <FiMaximize size={20} />}
          </button>
        </div>
      </div>
    </div>
  );

  // ─── RENDER ───
  return (
    <>
      {/* === INLINE THUMBNAIL (poster + play button, NO playback here) === */}
      <div className="mk-video-container">
        <video
          src={src}
          poster={poster}
          className="mk-video-element"
          preload="metadata"
          muted
          playsInline
        />
        <div
          className={isFirst ? 'mk-video-overlay-top' : 'mk-video-overlay'}
          onClick={openModal}
        >
          <div className="mk-video-play-big">
            <FiPlay size={28} />
          </div>
          {caption && <span className="mk-video-caption">{caption}</span>}
        </div>
      </div>

      {/* === MODAL PLAYER (rendered via portal to escape overflow:hidden) === */}
      {modalOpen && createPortal(
        <div
          className={`mk-video-modal ${closing ? 'closing' : ''}`}
          onClick={(e) => e.target === e.currentTarget && closeModal()}
        >
          <div
            ref={modalContentRef}
            className="mk-video-modal-content"
            onMouseMove={resetHideTimer}
            onMouseLeave={() => { if (videoRef.current && !videoRef.current.paused) setShowControls(false); }}
            onTouchStart={resetHideTimer}
          >
            <button className="mk-video-modal-close" onClick={closeModal} title="Fermer (Esc)">
              <FiX size={24} />
            </button>

            {caption && <div className="mk-video-modal-caption">{caption}</div>}

            <video
              ref={videoRefCallback}
              src={src}
              className="mk-video-modal-element"
              autoPlay
              playsInline
              onClick={togglePlay}
              onTouchEnd={handleDoubleTap}
              onPlay={handlePlay}
              onPause={handlePause}
              onTimeUpdate={handleTimeUpdate}
              onDurationChange={handleDurationChange}
              onWaiting={handleWaiting}
              onCanPlay={handleCanPlay}
              onProgress={handleProgress}
              onLoadedData={handleLoadedData}
              onEnded={handleEnded}
              onError={handleError}
            />

            {loading && (
              <div className="mk-video-loader">
                <div className="mk-video-spinner" />
              </div>
            )}

            {renderControls()}
          </div>
        </div>,
        document.body
      )}
    </>
  );
};

export default VideoPlayer;
