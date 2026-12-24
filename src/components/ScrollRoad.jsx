import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { Disc3, Play, Sparkles } from 'lucide-react';
import { ROAD_LENGTH, ZONES } from '../data/zones';
import { ToastDemo } from './ToastDemo';
import { VoidProp, ZoneMascot } from './ZoneMascot';
import '../styles/road.css';

gsap.registerPlugin(ScrollTrigger);

const HERO_HEADLINES = [
  'what if every quiet night had a song waiting for you?',
  'what if distance only made our favorite songs hit harder?',
  'what if 2am felt a little warmer with your headphones on?',
  'what if every mile between us had its own soundtrack?',
  'what if a tiny red page could hold all my favorite parts of you?',
  'what if you pressed play whenever the quiet got too loud?',
  'what if every song here was just an excuse to think of you?',
  'what if we had a private corner nobody else could find?'
];

function getElapsed(targetIso) {
  const start = Date.parse(targetIso);
  const diffMs = Math.max(0, Date.now() - (Number.isNaN(start) ? Date.now() : start));
  const totalSec = Math.floor(diffMs / 1000);
  const days = String(Math.floor(totalSec / 86400)).padStart(2, '0');
  const hours = String(Math.floor((totalSec % 86400) / 3600)).padStart(2, '0');
  const minutes = String(Math.floor((totalSec % 3600) / 60)).padStart(2, '0');
  const seconds = String(totalSec % 60).padStart(2, '0');
  return `${days}d : ${hours}h : ${minutes}m : ${seconds}s`;
}

export function ScrollRoad({
  config,
  isPlaying,
  activeTrackTitle,
  onOpenLibrary,
  onOpenAsk,
  onStartZone
}) {
  const trackRef = useRef(null);
  const worldRef = useRef(null);
  const heroStageRef = useRef(null);
  const heroTopRef = useRef(null);
  const heroBottomRef = useRef(null);
  const lenisRef = useRef(null);
  const titleRefs = useRef([]);
  const cardRefs = useRef([]);
  const listRowRefs = useRef([]);
  const lastInRoadRef = useRef(false);
  const lastHeroGoneRef = useRef(false);
  const lastZoneIdxRef = useRef(0);

  const [inRoad, setInRoad] = useState(false);
  const [heroGone, setHeroGone] = useState(false);
  const [activeZoneIdx, setActiveZoneIdx] = useState(0);
  const [headlineIdx, setHeadlineIdx] = useState(0);
  const [elapsedStr, setElapsedStr] = useState(() => getElapsed(config.lastMetTimestamp));

  useEffect(() => {
    const t = setInterval(() => {
      setHeadlineIdx((prev) => {
        let next = Math.floor(Math.random() * HERO_HEADLINES.length);
        if (next === prev) next = (prev + 1) % HERO_HEADLINES.length;
        return next;
      });
    }, 5000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    setElapsedStr(getElapsed(config.lastMetTimestamp));
    const t = setInterval(() => setElapsedStr(getElapsed(config.lastMetTimestamp)), 1000);
    return () => clearInterval(t);
  }, [config.lastMetTimestamp]);

  const ticks = useMemo(() => {
    const arr = [];
    for (let d = 500; d <= ROAD_LENGTH; d += 500) arr.push(d);
    return arr;
  }, []);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const narrow = window.matchMedia('(max-width: 768px)').matches;
    if (reduced || narrow) return;

    const lenis = new Lenis({
      lerp: 0.065,
      smoothWheel: true,
      wheelMultiplier: 0.9
    });
    lenisRef.current = lenis;
    window.__heymeLenis = lenis;
    lenis.on('scroll', ScrollTrigger.update);

    const raf = (time) => lenis.raf(time * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: trackRef.current,
        start: 'top top',
        end: 'bottom bottom',
        scrub: true,
        onUpdate: (self) => {
          const p = self.progress;
          // Phase A: 0 -> 0.09 = Hero-to-road tilt transition
          const heroT = Math.min(1, p / 0.09);
          const roadT = Math.max(0, (p - 0.09) / 0.91);
          const dist = roadT * (ROAD_LENGTH - 1500);

          const nextInRoad = p > 0.06 && self.isActive;
          if (nextInRoad !== lastInRoadRef.current) {
            lastInRoadRef.current = nextInRoad;
            setInRoad(nextInRoad);
          }

          const nextHeroGone = heroT >= 0.95;
          if (nextHeroGone !== lastHeroGoneRef.current) {
            lastHeroGoneRef.current = nextHeroGone;
            setHeroGone(nextHeroGone);
          }

          // Tilt hero back from 0deg -> 68deg inside the perspective stage
          const tilt = heroT * 68;

          if (worldRef.current) {
            worldRef.current.style.transform = `rotateX(68deg) translate3d(0, ${dist.toFixed(1)}px, 0)`;
          }

          if (heroStageRef.current) {
            heroStageRef.current.style.opacity = `${Math.max(0, 1 - Math.max(0, heroT - 0.55) / 0.45).toFixed(3)}`;
            heroStageRef.current.style.transform = `rotateX(${tilt.toFixed(2)}deg) scaleX(${(1 - heroT * 0.42).toFixed(3)})`;
          }
          if (heroTopRef.current) {
            heroTopRef.current.style.opacity = `${Math.max(0, 1 - heroT * 1.9).toFixed(3)}`;
          }
          if (heroBottomRef.current) {
            heroBottomRef.current.style.transform = `translate3d(0, ${(heroT * 280).toFixed(1)}px, 0)`;
          }

          // Active zone tracking (only trigger React state when zone changes)
          const zIdx = Math.min(ZONES.length - 1, Math.max(0, Math.floor((dist + 500) / 3000)));
          if (zIdx !== lastZoneIdxRef.current) {
            lastZoneIdxRef.current = zIdx;
            setActiveZoneIdx(zIdx);
          }

          // Scrub 3D title rise & card stand-up per zone (never set opacity < 1 on preserve-3d!)
          ZONES.forEach((zone, idx) => {
            const localDist = dist - zone.start;
            const titleEl = titleRefs.current[idx];
            if (titleEl) {
              const tNorm = Math.min(1, Math.max(0, (localDist + 650) / 950));
              const rx = -78 + tNorm * 28;
              const scale = 0.78 + tNorm * 0.28;
              titleEl.style.transform = `rotateX(${rx.toFixed(1)}deg) rotateY(-10deg) translate3d(0, -30px, ${(80 + tNorm * 90).toFixed(0)}px) scale(${scale.toFixed(3)})`;
            }

            const cardEl = cardRefs.current[idx];
            if (cardEl) {
              const cNorm = Math.min(1, Math.max(0, (localDist - 100) / 900));
              const rx = -82 + cNorm * 20;
              cardEl.style.transform = `rotateX(${rx.toFixed(1)}deg) translate3d(0, ${(-cNorm * 34).toFixed(1)}px, ${(40 + cNorm * 75).toFixed(0)}px)`;
            }
          });

          // Scrub flat feature list rows only when near the active zone
          listRowRefs.current.forEach((row) => {
            if (!row) return;
            const rowDist = Number(row.dataset.dist || 0);
            const delta = Math.abs(dist + 2100 - rowDist);
            if (delta > 1100) return;
            const sharp = Math.max(0, 1 - delta / 650);
            row.style.opacity = `${(0.28 + sharp * 0.72).toFixed(2)}`;
            row.style.filter = `blur(${((1 - sharp) * 3.2).toFixed(1)}px)`;
          });
        },
        onLeave: () => {
          if (lastInRoadRef.current) {
            lastInRoadRef.current = false;
            setInRoad(false);
          }
        },
        onLeaveBack: () => {
          if (lastInRoadRef.current) {
            lastInRoadRef.current = false;
            setInRoad(false);
          }
        }
      });
    }, trackRef);

    return () => {
      window.__heymeLenis = null;
      lenisRef.current = null;
      ctx.revert();
      gsap.ticker.remove(raf);
      lenis.destroy();
    };
  }, []);

  const scrollToRoadDistance = (distTarget) => {
    const el = trackRef.current;
    if (!el) return;
    const top = el.offsetTop;
    const scrollable = el.offsetHeight - window.innerHeight;
    const roadT = distTarget / (ROAD_LENGTH - 1500);
    const p = 0.09 + roadT * 0.91;
    const y = top + Math.min(1, Math.max(0, p)) * scrollable;
    if (lenisRef.current) {
      lenisRef.current.scrollTo(y, { duration: 1.1 });
    } else {
      window.scrollTo({ top: y, behavior: 'smooth' });
    }
  };

  let rowCounter = 0;

  return (
    <section className="road-track" id="top" ref={trackRef} aria-label="heyme 3D scroll road">
      {/* Top Centered Cream Pill Nav */}
      <div className="hero-nav-wrap">
        <nav className="hero-pill-nav" aria-label="Primary navigation">
          <div className="nav-avatar" aria-hidden="true">h</div>
          <div className={`nav-eq ${isPlaying ? 'is-playing' : ''}`} aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
          <span className="nav-status">
            {isPlaying ? activeTrackTitle : 'ready'}
          </span>
          <div className="nav-links">
            <button type="button" className="nav-ghost-btn" onClick={() => scrollToRoadDistance(150)}>
              open when
            </button>
            <button type="button" className="nav-ghost-btn" onClick={onOpenAsk}>
              ask me
            </button>
            <a href="/meadow.html" className="nav-ghost-btn" style={{ textDecoration: 'none' }}>
              tv
            </a>
          </div>
          <button
            type="button"
            className="nav-action-btn"
            onClick={onOpenLibrary}
          >
            <Disc3 size={14} />
            <span>3d discs</span>
          </button>
        </nav>
      </div>

      <div className="road-viewport">
        <div className="road-perspective-stage">
        {/* SCENE 1: HERO (100vh) — tilts back and narrows inside perspective stage */}
        <div
          className={`hero-stage ${heroGone ? 'is-gone' : ''}`}
          ref={heroStageRef}
          aria-hidden={heroGone}
        >
          <div className="hero-bg-grid-overlay" aria-hidden="true">
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i} className="hero-grid-tile" />
            ))}
          </div>

          <div className="hero-top-copy" ref={heroTopRef}>
            <h2 key={headlineIdx} className="hero-title-line is-entering">
              {HERO_HEADLINES[headlineIdx]}
            </h2>
            <p className="hero-sub-line">
              keep scrolling down the road. made for {config.partnerNickname || 'you'}.
            </p>
            <div className="hero-chrono-pill">
              <Sparkles size={12} />
              <span>since we last met · {elapsedStr}</span>
            </div>
          </div>

          <div className="hero-bottom-wordmark" ref={heroBottomRef}>
            <h1 className="hero-giant-word">
              heyme
              <svg
                className="hero-blob-dot"
                viewBox="0 0 64 64"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M32 2l7.1 8.8 11.1-2.5 1.8 11.2 10.6 4.1-4.8 10.3 4.8 10.3-10.6 4.1-1.8 11.2-11.1-2.5L32 62l-7.1-8.8-11.1 2.5-1.8-11.2-10.6-4.1 4.8-10.3-4.8-10.3 10.6-4.1 1.8-11.2 11.1 2.5z" />
                <circle cx="32" cy="32" r="9" fill="#C70230" />
              </svg>
            </h1>

            <div className="hero-hill">
              <svg
                className="hero-hill-svg"
                viewBox="0 0 1440 160"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <path d="M0,126 Q720,-34 1440,126 L1440,160 L0,160 Z" fill="#FBF2E1" />
              </svg>
              <button
                type="button"
                className="press-btn"
                onClick={() => scrollToRoadDistance(150)}
              >
                <Play size={16} fill="currentColor" />
                <span>let&apos;s go</span>
                <Disc3 size={16} />
              </button>
            </div>
          </div>
        </div>

        {/* THE 3D ROAD (12,000 units) */}
        <div className="road-world" ref={worldRef}>
          <div className="road-surface">
            <div className="road-center-line" aria-hidden="true" />

            {/* Moving distance markers (500, 1,000, 1,500...) */}
            {ticks.map((d) => (
              <div key={d}>
                <span className="road-distance-tick is-left" style={{ bottom: `${d}px` }} aria-hidden="true">
                  {d.toLocaleString()}
                </span>
                <span className="road-distance-tick is-right" style={{ bottom: `${d}px` }} aria-hidden="true">
                  {d.toLocaleString()}
                </span>
              </div>
            ))}

            {/* Wireframe props drifting past in the black void */}
            <VoidProp type="jar" side="left" topPx={1350} />
            <VoidProp type="camera" side="right" topPx={2600} />
            <VoidProp type="stand" side="left" topPx={4400} />
            <VoidProp type="jar" side="right" topPx={5900} />
            <VoidProp type="camera" side="left" topPx={7500} />
            <VoidProp type="stand" side="right" topPx={9300} />
            <VoidProp type="jar" side="left" topPx={10700} />

            {/* Four 3,000-unit colored zones */}
            {ZONES.map((zone, idx) => (
              <div
                key={zone.id}
                className="road-zone"
                style={{
                  '--zone-color': zone.color,
                  '--zone-shadow': zone.shadow
                }}
              >
                {/* 1. Marker */}
                <div className="zone-marker-block">
                  <div className="road-zone-marker">
                    <span className="marker-squares" aria-hidden="true">
                      <i />
                      <i />
                      <i />
                    </span>
                    <span>{zone.label} · {zone.moodLabel}</span>
                  </div>
                </div>

                {/* 2. 3D Extruded Title + Orbiting Dashed Ellipse */}
                <div
                  className="zone-3d-title-wrap"
                  ref={(el) => {
                    titleRefs.current[idx] = el;
                  }}
                >
                  <div className="zone-orbit-ellipse" aria-hidden="true" />
                  <h2 className="zone-3d-word">{zone.slug}</h2>
                </div>

                {/* 3. Standing Feature Card + Smiling Jar Mascot */}
                <div
                  className="zone-feature-stage"
                  ref={(el) => {
                    cardRefs.current[idx] = el;
                  }}
                >
                  <div className="zone-feature-card">
                    <ZoneMascot color={zone.color} zoneIndex={idx} />

                    <div className="feature-chips-row" aria-hidden="true">
                      {zone.chips.map((chip) => (
                        <span key={chip} className="spring-chip">{chip}</span>
                      ))}
                    </div>

                    <div className="feature-callout" aria-hidden="true">
                      <span className="feature-callout-dot" />
                      <span className="feature-callout-line" />
                      <span className="feature-callout-text">{zone.callout}</span>
                    </div>

                    <ToastDemo zoneIndex={idx} tagline={zone.tagline} />

                    <div className="feature-tags-row">
                      {zone.tags.map((tag) => (
                        <span key={tag} className="feature-tag-pill">{tag}</span>
                      ))}
                    </div>

                    <button
                      type="button"
                      className="zone-start-btn"
                      onClick={() => onStartZone?.(zone)}
                    >
                      {zone.cta}
                    </button>
                  </div>
                </div>

                {/* 4. Flat Feature List on the Road */}
                <div className="zone-flat-list">
                  <p className="flat-list-heading">
                    everything else heyme makes for {zone.moodLabel}
                  </p>
                  {zone.features.map((feat, fIdx) => {
                    const currentRefIdx = rowCounter++;
                    const approxDist = zone.start + 2050 + fIdx * 180;
                    return (
                      <div
                        key={feat}
                        className="flat-list-row"
                        data-dist={approxDist}
                        ref={(el) => {
                          listRowRefs.current[currentRefIdx] = el;
                        }}
                      >
                        {feat}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
        </div>
      </div>

      {/* Fixed UI: bottom-left back button, right progress dots, bottom-right cream pill */}
      <button
        type="button"
        className={`road-back-btn ${inRoad ? 'is-visible' : ''}`}
        onClick={() => {
          if (lenisRef.current) {
            lenisRef.current.scrollTo(0, { duration: 1.0 });
          } else {
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }
        }}
        aria-label="Back to hero"
      >
        back
      </button>

      <nav
        className={`road-progress-dots ${inRoad ? 'is-visible' : ''}`}
        aria-label="Road zone progress"
      >
        {ZONES.map((z, i) => (
          <button
            key={z.id}
            type="button"
            className={`road-progress-dot ${i === activeZoneIdx ? 'is-active' : ''}`}
            aria-label={`Jump to ${z.slug}`}
            title={z.slug}
            onClick={() => scrollToRoadDistance(z.start + 850)}
          />
        ))}
      </nav>

      <div className="road-footer-pill">
        <button type="button" onClick={onOpenLibrary}>3d discs</button>
        <button type="button" onClick={onOpenAsk}>ask me</button>
        <a href="/meadow.html" style={{ color: 'inherit', textDecoration: 'none' }}>meadow</a>
      </div>
    </section>
  );
}
