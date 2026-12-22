import { useRef } from 'react';
import { Maximize2, Pause, Play } from 'lucide-react';

export function CornerDock({
  visible,
  track,
  isPlaying,
  onTogglePlay,
  onNext,
  onExpand
}) {
  const lastTapRef = useRef(0);

  if (!track) return null;

  const handleDiscClick = () => {
    const now = Date.now();
    if (now - lastTapRef.current < 320) {
      lastTapRef.current = 0;
      onNext();
      return;
    }
    lastTapRef.current = now;
    onTogglePlay();
  };

  const artBg = track.thumbnail
    ? `url(${track.thumbnail})`
    : `radial-gradient(circle at 30% 25%, ${track.accent}, ${track.accent2})`;

  return (
    <aside
      className={`corner-dock ${visible ? 'is-visible' : ''}`}
      aria-label="Docked mini music player"
    >
      <div className="dock-info">
        <span className="dock-title">{track.title}</span>
        <span className="dock-sub">{isPlaying ? 'playing' : 'paused'} · 2× next</span>
      </div>

      <button
        type="button"
        className="dock-expand-btn"
        onClick={onExpand}
        aria-label="Expand back to 3D music library"
        title="Back to library"
      >
        <Maximize2 size={14} />
      </button>

      <button
        type="button"
        className="dock-disc-btn"
        onClick={handleDiscClick}
        aria-label={isPlaying ? 'Pause track (double tap for next)' : 'Play track (double tap for next)'}
        title="Tap: Play/Pause · Double-tap: Next"
      >
        <div
          className={`dock-disc-art ${isPlaying ? 'is-spinning' : ''}`}
          style={{ backgroundImage: artBg }}
        />
        <span className="dock-disc-hub">
          {isPlaying ? <Pause size={9} fill="currentColor" /> : <Play size={9} fill="currentColor" />}
        </span>
      </button>
    </aside>
  );
}
