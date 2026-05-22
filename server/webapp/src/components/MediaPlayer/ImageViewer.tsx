import React, { useState, useEffect, useCallback, useRef } from 'react';
import { FiX, FiChevronLeft, FiChevronRight, FiZoomIn, FiZoomOut, FiMaximize } from 'react-icons/fi';
import styles from './ImageViewer.module.css';

// ====================
// TYPES
// ====================
interface ImageItem {
  url: string;
  caption?: string;
}

interface ImageViewerProps {
  images: ImageItem[] | string[];
  initialIndex?: number;
  onClose: () => void;
}

// ====================
// COMPONENT
// ====================
const ImageViewer: React.FC<ImageViewerProps> = ({
  images,
  initialIndex = 0,
  onClose,
}) => {
  // Normalize images
  const normalizedImages = React.useMemo<ImageItem[]>(() => 
    images.map(img => typeof img === 'string' ? { url: img } : img),
    [images]
  );

  // Refs
  const imageRef = useRef<HTMLImageElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const touchStartRef = useRef<{ x: number; y: number; distance: number; scale: number }>({ 
    x: 0, y: 0, distance: 0, scale: 1 
  });
  const panStartRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const lastTapRef = useRef<number>(0);

  // State
  const [index, setIndex] = useState(initialIndex);
  const [loading, setLoading] = useState(true);
  const [closing, setClosing] = useState(false);
  const [scale, setScale] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [showZoomControls, setShowZoomControls] = useState(true);

  // Current image
  const current = normalizedImages[index];
  const total = normalizedImages.length;
  const hasMultiple = total > 1;
  const isZoomed = scale > 1;

  // ====================
  // ZOOM CONTROLS
  // ====================
  const zoomIn = useCallback(() => {
    setScale(prev => Math.min(prev + 0.5, 4));
  }, []);

  const zoomOut = useCallback(() => {
    setScale(prev => {
      const newScale = Math.max(prev - 0.5, 1);
      if (newScale === 1) setPosition({ x: 0, y: 0 });
      return newScale;
    });
  }, []);

  const resetZoom = useCallback(() => {
    setScale(1);
    setPosition({ x: 0, y: 0 });
  }, []);

  const fitToScreen = useCallback(() => {
    if (scale === 1) {
      setScale(2);
    } else {
      resetZoom();
    }
  }, [scale, resetZoom]);

  // ====================
  // NAVIGATION
  // ====================
  const goTo = useCallback((newIndex: number) => {
    if (newIndex < 0 || newIndex >= total) return;
    setLoading(true);
    setIndex(newIndex);
    resetZoom();
  }, [total, resetZoom]);

  const goPrev = useCallback(() => {
    if (isZoomed) return;
    goTo(index === 0 ? total - 1 : index - 1);
  }, [goTo, index, total, isZoomed]);

  const goNext = useCallback(() => {
    if (isZoomed) return;
    goTo(index === total - 1 ? 0 : index + 1);
  }, [goTo, index, total, isZoomed]);

  // ====================
  // CLOSE HANDLER
  // ====================
  const handleClose = useCallback(() => {
    setClosing(true);
    setTimeout(() => onClose(), 200);
  }, [onClose]);

  // ====================
  // TOUCH HANDLERS (PINCH & PAN)
  // ====================
  const getDistance = (touches: React.TouchList) => {
    if (touches.length < 2) return 0;
    const dx = touches[0].clientX - touches[1].clientX;
    const dy = touches[0].clientY - touches[1].clientY;
    return Math.hypot(dx, dy);
  };

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      // Pinch start
      const distance = getDistance(e.touches);
      touchStartRef.current = { 
        x: (e.touches[0].clientX + e.touches[1].clientX) / 2,
        y: (e.touches[0].clientY + e.touches[1].clientY) / 2,
        distance,
        scale 
      };
    } else if (e.touches.length === 1) {
      // Single touch - pan or swipe
      const now = Date.now();
      const doubleTap = now - lastTapRef.current < 300;
      lastTapRef.current = now;

      if (doubleTap) {
        // Double tap to zoom
        if (scale > 1) {
          resetZoom();
        } else {
          setScale(2.5);
        }
        return;
      }

      panStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      if (isZoomed) {
        setIsDragging(true);
      }
    }
  }, [scale, isZoomed, resetZoom]);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      // Pinch zoom
      const distance = getDistance(e.touches);
      const scaleFactor = distance / touchStartRef.current.distance;
      const newScale = Math.max(1, Math.min(4, touchStartRef.current.scale * scaleFactor));
      setScale(newScale);
      
      if (newScale === 1) {
        setPosition({ x: 0, y: 0 });
      }
    } else if (e.touches.length === 1 && isDragging && isZoomed) {
      // Pan with bounds
      const deltaX = e.touches[0].clientX - panStartRef.current.x;
      const deltaY = e.touches[0].clientY - panStartRef.current.y;
      const maxPan = (scale - 1) * 200;
      
      setPosition(prev => ({
        x: Math.max(-maxPan, Math.min(maxPan, prev.x + deltaX)),
        y: Math.max(-maxPan, Math.min(maxPan, prev.y + deltaY))
      }));
      
      panStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    }
  }, [isDragging, isZoomed, scale]);

  const handleTouchEnd = useCallback((e: React.TouchEvent) => {
    if (!isDragging && !isZoomed && e.changedTouches.length === 1) {
      // Swipe navigation
      const deltaX = e.changedTouches[0].clientX - panStartRef.current.x;
      const threshold = 60;
      
      if (hasMultiple) {
        if (deltaX > threshold) {
          goPrev();
        } else if (deltaX < -threshold) {
          goNext();
        }
      }
    }
    setIsDragging(false);
  }, [isDragging, isZoomed, hasMultiple, goPrev, goNext]);

  // ====================
  // MOUSE HANDLERS (WHEEL ZOOM & DRAG)
  // ====================
  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.3 : 0.3;
    const newScale = Math.max(1, Math.min(4, scale + delta));
    
    if (newScale === 1) {
      setPosition({ x: 0, y: 0 });
    }
    setScale(newScale);
  }, [scale]);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (!isZoomed) return;
    e.preventDefault();
    panStartRef.current = { x: e.clientX, y: e.clientY };
    setIsDragging(true);
  }, [isZoomed]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!isDragging || !isZoomed) return;
    
    const deltaX = e.clientX - panStartRef.current.x;
    const deltaY = e.clientY - panStartRef.current.y;
    const maxPan = (scale - 1) * 200;
    
    setPosition(prev => ({
      x: Math.max(-maxPan, Math.min(maxPan, prev.x + deltaX)),
      y: Math.max(-maxPan, Math.min(maxPan, prev.y + deltaY))
    }));
    
    panStartRef.current = { x: e.clientX, y: e.clientY };
  }, [isDragging, isZoomed, scale]);

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  // ====================
  // KEYBOARD NAVIGATION
  // ====================
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Prevent conflicts with VideoPlayer modal keyboard shortcuts
      // ImageViewer has higher z-index so it takes priority
      e.stopImmediatePropagation();
      switch (e.key) {
        case 'Escape':
          handleClose();
          break;
        case 'ArrowLeft':
          if (!isZoomed && hasMultiple) goPrev();
          break;
        case 'ArrowRight':
          if (!isZoomed && hasMultiple) goNext();
          break;
        case '+':
        case '=':
          zoomIn();
          break;
        case '-':
          zoomOut();
          break;
        case '0':
          resetZoom();
          break;
      }
    };
    window.addEventListener('keydown', handleKeyDown, true); // capture phase
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [handleClose, goPrev, goNext, hasMultiple, isZoomed, zoomIn, zoomOut, resetZoom]);

  // ====================
  // BODY SCROLL LOCK (coordinated with VideoPlayer)
  // ====================
  useEffect(() => {
    const scrollLockCountKey = '__mk_scroll_lock_count';
    const win = window as unknown as Record<string, number>;
    win[scrollLockCountKey] = (win[scrollLockCountKey] || 0) + 1;
    document.body.style.overflow = 'hidden';
    return () => {
      win[scrollLockCountKey] = Math.max(0, (win[scrollLockCountKey] || 1) - 1);
      if (win[scrollLockCountKey] === 0) {
        document.body.style.overflow = '';
      }
    };
  }, []);

  // ====================
  // PRELOAD IMAGES
  // ====================
  useEffect(() => {
    if (hasMultiple) {
      const prevIdx = index === 0 ? total - 1 : index - 1;
      const nextIdx = index === total - 1 ? 0 : index + 1;
      
      [prevIdx, nextIdx].forEach(i => {
        const img = new Image();
        img.src = normalizedImages[i].url;
      });
    }
  }, [index, normalizedImages, hasMultiple, total]);

  // ====================
  // AUTO-HIDE ZOOM CONTROLS
  // ====================
  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout>;
    const handleActivity = () => {
      setShowZoomControls(true);
      clearTimeout(timeout);
      timeout = setTimeout(() => setShowZoomControls(false), 3000);
    };
    
    handleActivity();
    window.addEventListener('mousemove', handleActivity);
    window.addEventListener('touchstart', handleActivity);
    
    return () => {
      clearTimeout(timeout);
      window.removeEventListener('mousemove', handleActivity);
      window.removeEventListener('touchstart', handleActivity);
    };
  }, []);

  // ====================
  // RENDER
  // ====================
  if (!current) return null;

  return (
    <div 
      className={`${styles.overlay} ${closing ? styles.closing : ''}`}
      onClick={(e) => e.target === e.currentTarget && !isZoomed && handleClose()}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    >
      {/* Close Button */}
      <button 
        className={styles.closeBtn}
        onClick={(e) => { e.stopPropagation(); handleClose(); }}
        aria-label="Fermer"
      >
        <FiX size={24} />
      </button>

      {/* Counter */}
      {hasMultiple && (
        <div className={styles.counter}>
          {index + 1} / {total}
        </div>
      )}

      {/* Zoom Controls */}
      <div className={`${styles.zoomControls} ${showZoomControls ? styles.visible : ''}`}>
        <button 
          className={styles.zoomBtn} 
          onClick={zoomOut} 
          disabled={scale <= 1}
          title="Zoom arrière (-)"
        >
          <FiZoomOut size={20} />
        </button>
        <span className={styles.zoomLevel}>{Math.round(scale * 100)}%</span>
        <button 
          className={styles.zoomBtn} 
          onClick={zoomIn} 
          disabled={scale >= 4}
          title="Zoom avant (+)"
        >
          <FiZoomIn size={20} />
        </button>
        <button 
          className={styles.zoomBtn} 
          onClick={fitToScreen}
          title="Adapter (0)"
        >
          <FiMaximize size={18} />
        </button>
      </div>

      {/* Main Image Container */}
      <div 
        ref={containerRef}
        className={`${styles.imageContainer} ${isDragging ? styles.dragging : ''}`}
        onClick={(e) => e.stopPropagation()}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
      >
        {/* Loading Spinner */}
        {loading && (
          <div className={styles.loader}>
            <div className={styles.spinner} />
          </div>
        )}

        {/* Image */}
        <img
          key={current.url}
          src={current.url}
          alt={current.caption || `Image ${index + 1}`}
          className={`${styles.image} ${!loading ? styles.loaded : ''} ${isZoomed ? styles.zoomed : ''}`}
          style={{
            transform: `scale(${scale}) translate(${position.x / scale}px, ${position.y / scale}px)`,
            cursor: isZoomed ? (isDragging ? 'grabbing' : 'grab') : 'default'
          }}
          onLoad={() => setLoading(false)}
          onError={() => setLoading(false)}
          // Handle cached images that fire onLoad synchronously
          ref={(node) => {
            (imageRef as React.MutableRefObject<HTMLImageElement | null>).current = node;
            if (node?.complete && loading) setLoading(false);
          }}
          draggable={false}
        />
      </div>

      {/* Caption */}
      {current.caption && !isZoomed && (
        <div className={styles.caption} onClick={(e) => e.stopPropagation()}>
          {current.caption}
        </div>
      )}

      {/* Navigation Arrows (Desktop) */}
      {hasMultiple && !isZoomed && (
        <>
          <button
            className={`${styles.navBtn} ${styles.navPrev}`}
            onClick={(e) => { e.stopPropagation(); goPrev(); }}
            aria-label="Image précédente"
          >
            <FiChevronLeft size={28} />
          </button>
          <button
            className={`${styles.navBtn} ${styles.navNext}`}
            onClick={(e) => { e.stopPropagation(); goNext(); }}
            aria-label="Image suivante"
          >
            <FiChevronRight size={28} />
          </button>
        </>
      )}

      {/* Zoom Hint (Mobile) */}
      {!isZoomed && (
        <div className={styles.zoomHint}>
          Double-tap pour zoomer
        </div>
      )}
    </div>
  );
};

export default ImageViewer;
