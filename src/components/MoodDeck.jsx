import { useEffect, useRef, useState } from 'react';
import { Play, Sparkles, Wand2 } from 'lucide-react';
import { generateMoodNote } from '../utils/gemini';
import { getTimeGreeting } from '../utils/timeGreeting';

const BAND_THEMES = [
  { word: 'miss you', bg: '#D40D1E', shadow: '#6E050E', depth: '2,000', chip: 'a warm note' },
  { word: "can't sleep", bg: '#642CA9', shadow: '#2A104B', depth: '5,000', chip: 'midnight calm' },
  { word: 'breathe', bg: '#2B5CC8', shadow: '#112963', depth: '8,000', chip: 'slow down' },
  { word: 'smile', bg: '#F37C12', shadow: '#7D3904', depth: '11,000', chip: 'pocket confetti' },
  { word: 'glow', bg: '#158A54', shadow: '#074025', depth: '14,000', chip: 'you got this' }
];

export function MoodDeck({ config, tracks, activeTrack, onPlayTrack }) {
  const sectionRef = useRef(null);
  const noteRef = useRef(null);
  const [selectedId, setSelectedId] = useState(config.moodCards[0]?.id || 'miss');
  const [thought, setThought] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.08 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const requestNote = async (moodCard, customThought = '') => {
    setLoading(true);
    setSelectedId(moodCard.id);
    const timeInfo = getTimeGreeting();
    const res = await generateMoodNote({
      apiKey: config.geminiApiKey,
      moodCard,
      customThought: customThought.trim(),
      partnerNickname: config.partnerNickname,
      timeLabel: timeInfo.label,
      currentTrackTitle: activeTrack?.title,
      tracks
    });
    setResult({
      ...res,
      moodLabel: customThought.trim() ? 'just for this moment' : moodCard.label
    });
    setLoading(false);
    setTimeout(() => {
      noteRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const activeMood =
      config.moodCards.find((m) => m.id === selectedId) || config.moodCards[0];
    requestNote(activeMood, thought);
  };

  const recommendedTrack =
    result && Number.isInteger(result.trackIndex) ? tracks[result.trackIndex] : null;

  return (
    <section
      className="highway-section"
      id="mood-deck"
      ref={sectionRef}
      aria-label="Open when perspective runway"
    >
      {/* Right-side vertical dot rail matching Demo 1 */}
      <nav
        className={`highway-dot-rail ${inView ? 'is-visible' : ''}`}
        aria-label="Mood runway navigation"
      >
        {config.moodCards.map((card, i) => (
          <button
            key={card.id}
            type="button"
            className={`highway-dot ${card.id === selectedId ? 'is-active' : ''}`}
            aria-label={`Jump to ${card.label}`}
            title={card.label}
            onClick={() => {
              document
                .getElementById(`runway-${card.id}`)
                ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
              setSelectedId(card.id);
            }}
          />
        ))}
      </nav>

      <div className="highway-intro">
        <div className="highway-kicker">open when • gemini runway</div>
        <h2 className="highway-title">keep scrolling through the moods.</h2>
        <p className="highway-sub">
          Each color band holds a live Gemini note tailored to right now—and pairs it with a disc from your playlist.
        </p>
      </div>

      {/* 3D Perspective Color Bands */}
      <div className="highway-stack">
        {config.moodCards.map((card, i) => {
          const theme = BAND_THEMES[i % BAND_THEMES.length];
          const isSelected = card.id === selectedId;
          return (
            <div
              key={card.id}
              id={`runway-${card.id}`}
              className={`runway-band ${isSelected ? 'is-selected' : ''}`}
              style={{
                '--band-bg': theme.bg,
                '--band-shadow': theme.shadow
              }}
            >
              <span className="runway-depth-tick is-left" aria-hidden="true">
                {theme.depth}
              </span>
              <span className="runway-depth-tick is-right" aria-hidden="true">
                {theme.depth}
              </span>

              <h3 className="runway-3d-word">{theme.word}</h3>

              <div className="runway-plane">
                <div className="runway-inner-card">
                  <span className="runway-callout-chip">
                    <Sparkles size={10} />
                    {theme.chip}
                  </span>
                  <p className="runway-card-sub">
                    open when you are <strong>{card.label}</strong> — {card.promptHint}
                  </p>
                  <button
                    type="button"
                    className="runway-cta-btn"
                    onClick={() => requestNote(card)}
                    disabled={loading && isSelected}
                  >
                    <Wand2 size={14} />
                    <span>
                      {loading && isSelected ? 'writing note...' : `open "${card.label}"`}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Custom thought input + Gemini live note readout */}
      <div className="mood-composer" ref={noteRef}>
        <form className="thought-form" onSubmit={handleSubmit}>
          <input
            type="text"
            className="thought-input"
            value={thought}
            onChange={(e) => setThought(e.target.value)}
            placeholder="or type what's on your mind right now..."
            aria-label="Custom thought for Gemini note"
          />
          <button type="submit" className="thought-submit" disabled={loading}>
            {loading ? <Sparkles size={14} /> : <Wand2 size={14} />}
            <span>{loading ? 'writing...' : 'write note'}</span>
          </button>
        </form>

        {result && (
          <article className="note-card" aria-live="polite">
            <div className="note-meta">
              <span>{result.moodLabel}</span>
              <span>
                {result.source === 'gemini' ? 'GEMINI LIVE NOTE' : 'HANDCRAFTED NOTE'}
              </span>
            </div>
            <p className="note-text">{result.note}</p>

            {recommendedTrack && (
              <div className="note-rec-row">
                <span className="note-rec-info">
                  paired disc: <strong>{recommendedTrack.title}</strong> — {recommendedTrack.artist}
                </span>
                <button
                  type="button"
                  className="hud-pill is-active"
                  onClick={() => onPlayTrack(result.trackIndex)}
                >
                  <Play size={12} fill="currentColor" />
                  <span>play this disc</span>
                </button>
              </div>
            )}
          </article>
        )}
      </div>
    </section>
  );
}
