import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Grid2x2,
  Layers,
  Pause,
  Play
} from 'lucide-react';

export function MusicLibrary({
  sectionRef,
  tracks,
  activeIndex,
  isPlaying,
  formattedTime,
  formattedDuration,
  onSelectTrack,
  onTogglePlay,
  onNext,
  onPrev,
  onScrollProgressChange
}) {
  const [viewMode, setViewMode] = useState('wave'); // 'wave' | 'shelf'
  const [scrollProgress, setScrollProgress] = useState(0);
  const activeIndexRef = useRef(activeIndex);
  activeIndexRef.current = activeIndex;
  const viewModeRef = useRef(viewMode);
  viewModeRef.current = viewMode;
  const lastRawRef = useRef(-1);

  useEffect(() => {
    let rafId = null;

    const update = (fromScrollEvent = false) => {
      rafId = null;
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const scrollable = Math.max(1, el.offsetHeight - window.innerHeight);
      const raw = Math.min(1, Math.max(0, -rect.top / scrollable));
      setScrollProgress(raw);
      onScrollProgressChange?.(raw);

      // Only map scroll position -> focused disc when the user is actively scrolling INSIDE #library
      const scrolledSignificantly = Math.abs(raw - lastRawRef.current) > 0.002;
      lastRawRef.current = raw;
      if (
        fromScrollEvent &&
        scrolledSignificantly &&
        rect.top <= 40 &&
        rect.bottom >= window.innerHeight - 40 &&
        tracks.length > 1 &&
        raw <= 0.85 &&
        viewModeRef.current === 'wave'
      ) {
        const normalized = Math.min(1, raw / 0.82);
        const targetIndex = Math.round(normalized * (tracks.length - 1));
        if (targetIndex !== activeIndexRef.current) {
          onSelectTrack(targetIndex, { play: false });
        }
      }
    };

    const onScroll = () => {
      if (rafId == null) rafId = requestAnimationFrame(() => update(true));
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    update(false);
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId != null) cancelAnimationFrame(rafId);
    };
  }, [sectionRef, tracks.length, onSelectTrack, onScrollProgressChange]);

  const activeTrack = tracks[activeIndex] || tracks[0];
  const isDockPhase = scrollProgress > 0.84;
  const dockMorph = Math.min(1, Math.max(0, (scrollProgress - 0.82) / 0.16));

  // Build curved SVG timeline labels centered around active index
  const arcLabels = Array.from({ length: 13 }, (_, k) => {
    const offset = k - 6;
    const trackNum = activeIndex + 1 + offset;
    const t = k / 12;
    const x = 40 + t * 1360;
    // Quadratic curve bowing softly downward in center like Demo 2
    const y = 32 + Math.sin(t * Math.PI) * 124;
    return {
      key: k,
      x,
      y,
      isCenter: offset === 0,
      label:
        trackNum >= 1 && trackNum <= tracks.length
          ? String(trackNum).padStart(2, '0')
          : ''
    };
  });

  return (
    <section
      className="library-section"
      id="library"
      ref={sectionRef}
      aria-label="DISC 3D jewel-case music library"
    >
      <div className="library-sticky">
        {/* Top Minimal HUD (Demo 2) */}
        <header className="library-hud-top">
          <div className="hud-brand">
            <span>HEYME™</span>
            <span style={{ color: 'var(--slate)', fontWeight: 500 }}>Index</span>
            <span className="hud-badge">{tracks.length} DISCS</span>
          </div>

          <div className="hud-controls">
            <button
              type="button"
              className={`hud-pill ${viewMode === 'wave' ? 'is-active' : ''}`}
              onClick={() => setViewMode('wave')}
            >
              <Layers size={12} />
              <span>Wave</span>
            </button>
            <button
              type="button"
              className={`hud-pill ${viewMode === 'shelf' ? 'is-active' : ''}`}
              onClick={() => setViewMode('shelf')}
            >
              <Grid2x2 size={12} />
              <span>Shelf</span>
            </button>
          </div>
        </header>

        {/* Center Stage: Curved Diagonal Fan of Translucent 3D Jewel Cases */}
        <div className="jewel-stage">
          {viewMode === 'wave' ? (
            <>
              {/* Curved timeline arc SVG running behind/below cases (Demo 2) */}
              <svg
                className="curved-arc-svg"
                viewBox="0 0 1440 220"
                preserveAspectRatio="none"
                aria-hidden="true"
                style={{ opacity: isDockPhase ? 0.15 : 0.9, transition: 'opacity 0.35s' }}
              >
                <path
                  d="M0,26 Q720,256 1440,26"
                  fill="none"
                  stroke="rgba(245,245,247,0.38)"
                  strokeWidth="1.2"
                />
                {arcLabels.map((pt) => (
                  <g key={pt.key}>
                    <line
                      x1={pt.x}
                      y1={pt.y - (pt.isCenter ? 16 : 6)}
                      x2={pt.x}
                      y2={pt.y + (pt.isCenter ? 10 : 6)}
                      stroke={pt.isCenter ? '#FFFFFF' : 'rgba(245,245,247,0.45)'}
                      strokeWidth={pt.isCenter ? 2 : 1}
                    />
                    {pt.label && (
                      <text
                        x={pt.x}
                        y={pt.y + 26}
                        textAnchor="middle"
                        fill={pt.isCenter ? '#FFFFFF' : 'rgba(245,245,247,0.52)'}
                        fontSize={pt.isCenter ? '15' : '11'}
                        fontWeight={pt.isCenter ? '700' : '500'}
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {pt.label}
                      </text>
                    )}
                  </g>
                ))}
              </svg>

              {/* Diagonal curved fan of jewel cases (top-left spine -> bottom-right hero disc) */}
              <div className="jewel-track" role="listbox" aria-label="Playlist discs">
                {tracks.map((track, idx) => {
                  const delta = idx - activeIndex;
                  const absDelta = Math.abs(delta);
                  const isFocused = idx === activeIndex;

                  // Sweeping diagonal arc matching Demo 2:
                  // negative deltas curve sharply up-left showing angled acrylic edges;
                  // positive deltas sweep down-right facing front
                  const baseX = delta * 172 + (delta < 0 ? delta * 16 : delta * 8);
                  const baseY = delta * 34 + Math.abs(delta) * 14 - 28;
                  const dockExitX =
                    isDockPhase && !isFocused
                      ? -window.innerWidth * 0.95 - absDelta * 140
                      : isDockPhase && isFocused
                        ? window.innerWidth * 0.34 * dockMorph
                        : 0;

                  const x = baseX + dockExitX;
                  const y = isDockPhase && isFocused
                    ? window.innerHeight * 0.32 * dockMorph
                    : baseY;
                  const z = isFocused ? 140 : -absDelta * 58;

                  // Sharper side-on spin for left cases so gleaming acrylic edges catch the light
                  const rotateY = isFocused
                    ? -12
                    : delta < 0
                      ? Math.min(72, 34 + absDelta * 14)
                      : Math.max(-46, -18 - absDelta * 9);
                  const rotateZ = isDockPhase && isFocused
                    ? 16 * dockMorph
                    : delta * 5.2 - 4;
                  const scale = isDockPhase && isFocused
                    ? 1.06 - 0.78 * dockMorph
                    : Math.max(0.7, 1.08 - absDelta * 0.08);

                  const opacity = isDockPhase
                    ? isFocused
                      ? Math.max(0.12, 1 - dockMorph * 0.88)
                      : 0
                    : absDelta > 4
                      ? 0
                      : Math.max(0.28, 1 - absDelta * 0.16);

                  const artBg = track.thumbnail
                    ? `url(${track.thumbnail})`
                    : `radial-gradient(circle at 30% 25%, ${track.accent}, ${track.accent2})`;

                  return (
                    <div
                      key={track.id}
                      className="jewel-case-slot"
                      style={{
                        zIndex: isFocused ? 30 : 20 - absDelta + (delta > 0 ? 1 : 0),
                        opacity,
                        pointerEvents: opacity < 0.2 ? 'none' : 'auto',
                        transform: `translate3d(${x}px, ${y}px, ${z}px) rotateY(${rotateY}deg) rotateZ(${rotateZ}deg) scale(${scale})`
                      }}
                    >
                      <button
                        type="button"
                        className="jewel-case-btn"
                        role="option"
                        aria-selected={isFocused}
                        onClick={() => onSelectTrack(idx, { play: true })}
                        aria-label={`Play ${track.title} by ${track.artist}`}
                      >
                        <div className="jewel-shell">
                          <div className="jewel-spine">
                            <span className="jewel-spine-text">
                              {String(idx + 1).padStart(2, '0')} · {track.title}
                            </span>
                          </div>
                          <div className="jewel-tray">
                            <div
                              className="jewel-art-bg"
                              style={{ backgroundImage: artBg }}
                            />
                            <div
                              className={`cd-disc ${isFocused && isPlaying ? 'is-spinning' : ''}`}
                              style={{ backgroundImage: artBg }}
                            >
                              <div className="cd-sheen" />
                              <div className="cd-label">
                                <span className="cd-label-index">
                                  {String(idx + 1).padStart(2, '0')}
                                </span>
                                <span className="cd-label-title">{track.title}</span>
                              </div>
                              <div className="cd-hub" />
                            </div>
                          </div>
                          <div className="jewel-glare" />
                        </div>
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Callout pointer box matching Demo 2 */}
              <div
                className="callout-pointer"
                style={{ opacity: isDockPhase ? 0 : 1 }}
                aria-hidden="true"
              >
                <span className="callout-dot" />
                <span className="callout-line" />
                <div className="callout-box">
                  <strong>{activeTrack.vibe}</strong>
                  <span>TRACK {String(activeIndex + 1).padStart(2, '0')} — 120MM CD</span>
                </div>
              </div>
            </>
          ) : (
            <div className="shelf-grid" aria-label="Playlist shelf grid">
              {tracks.map((track, idx) => {
                const isFocused = idx === activeIndex;
                const artBg = track.thumbnail
                  ? `url(${track.thumbnail})`
                  : `radial-gradient(circle at 30% 25%, ${track.accent}, ${track.accent2})`;
                return (
                  <button
                    key={track.id}
                    type="button"
                    className={`shelf-card ${isFocused ? 'is-active' : ''}`}
                    onClick={() => onSelectTrack(idx, { play: true })}
                  >
                    <div
                      className="shelf-disc-preview"
                      style={{
                        backgroundImage: artBg,
                        backgroundSize: 'cover',
                        backgroundPosition: 'center'
                      }}
                    >
                      <div className="cd-sheen" />
                      <div className="cd-hub" />
                    </div>
                    <div className="shelf-meta-title">{track.title}</div>
                    <div className="shelf-meta-sub">
                      {String(idx + 1).padStart(2, '0')} • {track.artist}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Bottom-left giant title + Bottom-right blurb & square arrows (Demo 2) */}
        <footer className="library-hud-bottom">
          <div className="readout-row">
            <div>
              <div className="readout-meta">
                <strong>
                  {String(activeIndex + 1).padStart(2, '0')} / {String(tracks.length).padStart(2, '0')}
                </strong>
                {'  '}
                {activeTrack.artist}
                {'  •  '}
                {formattedTime} / {formattedDuration}
              </div>
              <h2 className="readout-title">{activeTrack.title}</h2>
            </div>

            <div className="readout-right">
              <p className="readout-blurb">
                Scroll gently to glide through each polycarbonate pressing, or tap any disc to spin it directly inside heyme.
              </p>
              <div className="square-transport" role="group" aria-label="Playback controls">
                <button
                  type="button"
                  className="sq-btn"
                  onClick={onPrev}
                  aria-label="Previous disc"
                >
                  <ArrowLeft size={16} />
                </button>
                <button
                  type="button"
                  className="sq-btn is-primary"
                  onClick={onTogglePlay}
                  aria-label={isPlaying ? 'Pause' : 'Play'}
                >
                  {isPlaying ? <Pause size={16} fill="currentColor" /> : <Play size={16} fill="currentColor" />}
                </button>
                <button
                  type="button"
                  className="sq-btn"
                  onClick={onNext}
                  aria-label="Next disc"
                >
                  <ArrowRight size={16} />
                </button>
              </div>
            </div>
          </div>
        </footer>
      </div>
    </section>
  );
}
