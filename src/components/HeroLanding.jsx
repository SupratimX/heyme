import { useEffect, useRef, useState } from 'react';
import { Disc3, Play, Settings2, Sparkles } from 'lucide-react';

function getElapsed(targetIso) {
  const start = Date.parse(targetIso);
  const diffMs = Math.max(0, Date.now() - (Number.isNaN(start) ? Date.now() : start));
  const totalSec = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  return {
    days: String(days).padStart(2, '0'),
    hours: String(hours).padStart(2, '0'),
    minutes: String(minutes).padStart(2, '0'),
    seconds: String(seconds).padStart(2, '0')
  };
}

export function HeroLanding({
  config,
  isPlaying,
  activeTrackTitle,
  onListenClick,
  onOpenDeck,
  onOpenSettings,
  onUnlockSecret
}) {
  const [elapsed, setElapsed] = useState(() => getElapsed(config.lastMetTimestamp));
  const tapCountRef = useRef(0);
  const tapTimerRef = useRef(null);

  useEffect(() => {
    setElapsed(getElapsed(config.lastMetTimestamp));
    const interval = setInterval(() => {
      setElapsed(getElapsed(config.lastMetTimestamp));
    }, 1000);
    return () => clearInterval(interval);
  }, [config.lastMetTimestamp]);

  const handleChronoLabelTap = () => {
    tapCountRef.current += 1;
    clearTimeout(tapTimerRef.current);
    if (tapCountRef.current >= 5) {
      tapCountRef.current = 0;
      onUnlockSecret();
      return;
    }
    tapTimerRef.current = setTimeout(() => {
      tapCountRef.current = 0;
    }, 2200);
  };

  return (
    <section className="hero" id="top" aria-label="heyme landing">
      {/* Subtle 4x3 curved background grid matching Demo 1 */}
      <div className="hero-bg-grid" aria-hidden="true">
        {Array.from({ length: 12 }).map((_, i) => (
          <div key={i} className="hero-grid-cell" />
        ))}
      </div>

      {/* Faint vertical center dotted guide */}
      <div className="hero-guide-line" aria-hidden="true" />

      {/* Top Floating Pill Navbar */}
      <div className="hero-nav-wrap">
        <nav className="hero-pill-nav" aria-label="Primary navigation">
          <div className="nav-avatar" aria-hidden="true">h</div>
          <div className={`nav-eq ${isPlaying ? 'is-playing' : ''}`} aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
          <span className="nav-status">
            {isPlaying ? activeTrackTitle : 'ready to play'}
          </span>
          <div className="nav-links">
            <button type="button" className="nav-ghost-btn" onClick={onOpenDeck}>
              open when
            </button>
            <button type="button" className="nav-ghost-btn" onClick={onListenClick}>
              library
            </button>
          </div>
          <button
            type="button"
            className="nav-action-btn"
            onClick={onOpenSettings}
            aria-label="Open settings"
          >
            <Settings2 size={14} />
            <span>settings</span>
          </button>
        </nav>
      </div>

      {/* Center Content */}
      <div className="hero-center">
        <h2 className="hero-headline">
          for {config.partnerNickname || 'my favorite person'}, whenever the quiet gets loud.
        </h2>

        {/* Elapsed "Since We Last Met" Chronometer */}
        <div className="chronometer-wrap">
          <button
            type="button"
            className="chronometer-label"
            onClick={handleChronoLabelTap}
            title="Elapsed time since we last met"
          >
            <Sparkles size={11} />
            <span>since we last met</span>
          </button>
          <div className="chronometer-digits" aria-label="Elapsed time since last met">
            <span className="chrono-unit">
              {elapsed.days}
              <small>DAYS</small>
            </span>
            <span className="chrono-sep">:</span>
            <span className="chrono-unit">
              {elapsed.hours}
              <small>HRS</small>
            </span>
            <span className="chrono-sep">:</span>
            <span className="chrono-unit">
              {elapsed.minutes}
              <small>MIN</small>
            </span>
            <span className="chrono-sep">:</span>
            <span className="chrono-unit">
              {elapsed.seconds}
              <small>SEC</small>
            </span>
          </div>
        </div>

        {/* Ultra-tall condensed display wordmark */}
        <div className="hero-wordmark-wrap">
          <h1 className="hero-wordmark">heyme</h1>
          <svg
            className="wordmark-scallop"
            viewBox="0 0 64 64"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M32 2l7.1 8.8 11.1-2.5 1.8 11.2 10.6 4.1-4.8 10.3 4.8 10.3-10.6 4.1-1.8 11.2-11.1-2.5L32 62l-7.1-8.8-11.1 2.5-1.8-11.2-10.6-4.1 4.8-10.3-4.8-10.3 10.6-4.1 1.8-11.2 11.1 2.5z" />
            <circle cx="32" cy="32" r="9" fill="#D40D1E" />
          </svg>
        </div>
      </div>

      {/* Bottom Curved Cream Horizon */}
      <div className="hero-horizon">
        <svg
          className="hero-horizon-svg"
          viewBox="0 0 1440 162"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path d="M0,126 Q720,-32 1440,126 L1440,162 L0,162 Z" fill="#F8F1E1" />
        </svg>

        <div className="hero-horizon-controls">
          <button type="button" className="hero-cta-btn" onClick={onListenClick}>
            <Play size={16} fill="currentColor" />
            <span>let&apos;s listen</span>
            <Disc3 size={16} />
          </button>

          <div className="hero-footer-pill">
            <button type="button" onClick={onOpenDeck}>open when</button>
            <button type="button" onClick={onListenClick}>discs</button>
            <span>made for you</span>
          </div>
        </div>
      </div>
    </section>
  );
}
