// made by supratim gogoi
import { useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, SkipForward, X } from 'lucide-react';

export function RoseBloomModal({ open, onClose, activeTrack, isPlaying, onTogglePlay }) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const sceneApiRef = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const [introDone, setIntroDone] = useState(false);
  const [spot, setSpot] = useState(null);
  const [progress, setProgress] = useState(0);
  const [phase, setPhase] = useState('bud');
  const [contextError, setContextError] = useState(false);

  useEffect(() => {
    if (!open) {
      setIntroDone(false);
      setSpot(null);
      setProgress(0);
      setPhase('bud');
      setContextError(false);
      return;
    }

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // Show the themed "getting into the dreamy world" transition before unveiling the rose
    const introTimer = setTimeout(() => {
      setIntroDone(true);
    }, 2400);

    let cancelled = false;
    const canvas = canvasRef.current;

    const handleContextLost = (e) => {
      e.preventDefault();
      if (!cancelled) setContextError(true);
    };

    if (canvas && containerRef.current) {
      canvas.addEventListener('webglcontextlost', handleContextLost, false);
      import('../rose/createRoseScene')
        .then(({ createRoseScene }) => {
          if (cancelled) return null;
          return createRoseScene(canvas, containerRef.current, {
            onSpot: (s) => {
              if (!cancelled) setSpot(s);
            },
            onProgress: (p) => {
              if (!cancelled) setProgress(p);
            },
            onPhase: (ph) => {
              if (!cancelled) setPhase(ph);
            }
          });
        })
        .then((api) => {
          if (!api) return;
          if (cancelled) {
            api.dispose();
          } else {
            sceneApiRef.current = api;
          }
        })
        .catch(() => {
          if (!cancelled) setContextError(true);
        });
    }

    const onKey = (e) => {
      if (e.key === 'Escape') onCloseRef.current?.();
    };
    window.addEventListener('keydown', onKey);

    return () => {
      cancelled = true;
      clearTimeout(introTimer);
      window.removeEventListener('keydown', onKey);
      canvas?.removeEventListener('webglcontextlost', handleContextLost, false);
      document.body.style.overflow = prevOverflow;
      sceneApiRef.current?.dispose();
      sceneApiRef.current = null;
    };
  }, [open]);

  if (!open) return null;

  return (
    <div className="dreamy-overlay" role="dialog" aria-modal="true" aria-label="Rose bloom surprise">
      {/* Pure, frameless 3D rose bloom canvas (no Botanical Love header/frame) */}
      <div className="dreamy-canvas-wrap" ref={containerRef}>
        <canvas ref={canvasRef} className="dreamy-canvas" />

        {contextError && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              zIndex: 15,
              display: 'grid',
              placeItems: 'center',
              background: 'radial-gradient(circle at 50% 45%, #3a0818 0%, #050304 70%)',
              color: '#fbf2e1',
              textAlign: 'center',
              padding: '24px'
            }}
          >
            <div>
              <p style={{ margin: '0 0 14px', fontSize: '1rem', opacity: 0.9 }}>
                your device paused the 3d flower to save memory.
              </p>
              <button
                type="button"
                className="dreamy-pill-btn is-primary"
                onClick={() => onCloseRef.current?.()}
              >
                back to heyme
              </button>
            </div>
          </div>
        )}

        {/* Minimal heyme-themed controls */}
        <div className="dreamy-controls">
          {phase !== 'explore' && (
            <button
              type="button"
              className="dreamy-pill-btn"
              onClick={() => sceneApiRef.current?.skip()}
            >
              <SkipForward size={13} />
              <span>skip</span>
            </button>
          )}
          <button
            type="button"
            className="dreamy-pill-btn"
            onClick={() => sceneApiRef.current?.replay()}
          >
            <RotateCcw size={13} />
            <span>replay</span>
          </button>
          <button
            type="button"
            className="dreamy-pill-btn is-primary"
            onClick={onClose}
            aria-label="Close rose bloom"
          >
            <X size={14} />
            <span>back</span>
          </button>
        </div>

        {/* Zoom-in language spotlight (Assamese, Hindi, English, Nepali, Bengali) */}
        {spot && spot.alpha > 0.02 && (
          <aside
            className="dreamy-spot"
            style={{ opacity: spot.alpha }}
            aria-live="polite"
          >
            <span className="dreamy-spot-lang">{spot.name}</span>
            <span
              className="dreamy-spot-phrase"
              style={{ fontFamily: spot.fontFamily }}
            >
              {spot.phrase}
            </span>
          </aside>
        )}

        {/* Quiet music pill in bottom-left (tucks away during language spotlight) */}
        {activeTrack && !(spot && spot.alpha > 0.08) && (
          <button
            type="button"
            className="dreamy-music-pill"
            onClick={onTogglePlay}
            aria-label={isPlaying ? 'Pause music' : 'Play music'}
          >
            <span className="dreamy-music-icon" aria-hidden="true">
              {isPlaying ? <Pause size={12} fill="currentColor" /> : <Play size={12} fill="currentColor" />}
            </span>
            <span className="dreamy-music-title">{activeTrack.title}</span>
          </button>
        )}

        {phase === 'explore' && !spot && (
          <div className="dreamy-hint">drag to orbit · scroll to zoom</div>
        )}

        {/* Delicate progress hairline */}
        <div className="dreamy-progress" aria-hidden="true">
          <div className="dreamy-progress-fill" style={{ width: `${progress}%` }} />
        </div>
      </div>

      {/* Themed "getting into the dreamy world" transition screen */}
      <div
        className={`dreamy-intro ${introDone ? 'is-hidden' : ''}`}
        onClick={() => setIntroDone(true)}
      >
        <div className="dreamy-intro-kicker">for you</div>
        <h2 className="dreamy-intro-title">getting into the dreamy world...</h2>
      </div>
    </div>
  );
}
