import { useState } from 'react';
import { Gift, Play, Send, Sparkles } from 'lucide-react';
import { generateMoodNote } from '../utils/gemini';
import { getTimeGreeting } from '../utils/timeGreeting';

export function AskAnythingSection({ config, tracks, activeTrack, onPlayTrack, onOpenGift }) {
  const [thought, setThought] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleaned = thought.trim();
    if (!cleaned || loading) return;
    setLoading(true);
    const timeInfo = getTimeGreeting();
    const res = await generateMoodNote({
      apiKey: config.geminiApiKey,
      moodCard: { id: 'miss', label: 'for this moment', promptHint: 'warm, personal, thoughtful' },
      customThought: cleaned,
      partnerNickname: config.partnerNickname,
      timeLabel: timeInfo.label,
      currentTrackTitle: activeTrack?.title,
      tracks
    });
    setResult({ ...res, asked: cleaned });
    setLoading(false);
  };

  const recommendedTrack =
    result && Number.isInteger(result.trackIndex) ? tracks[result.trackIndex] : null;

  return (
    <section className="ask-section" id="ask-anything" aria-label="Ask anything">
      <div className="ask-card">
        <div className="ask-kicker">just between us</div>
        <h2 className="ask-title">ask me anything, or tell me what&apos;s on your mind.</h2>
        <p className="ask-sub">
          whether it&apos;s 2am thoughts, a rough afternoon, or a random question—write it below and i&apos;ll send back a note and a song.
        </p>

        <form className="ask-form" onSubmit={handleSubmit}>
          <input
            type="text"
            className="ask-input"
            maxLength={280}
            value={thought}
            onChange={(e) => setThought(e.target.value)}
            placeholder="type anything here..."
            aria-label="Ask anything or share a thought"
          />
          <button type="submit" className="ask-submit-btn" disabled={loading}>
            {loading ? <Sparkles size={15} /> : <Send size={15} />}
            <span>{loading ? 'writing...' : 'send'}</span>
          </button>
        </form>

        {result && (
          <article className="ask-reply-card" aria-live="polite">
            <div className="ask-reply-meta">
              <span>for {config.partnerNickname || 'you'}</span>
              <span>just now</span>
            </div>
            <p className="ask-reply-text">{result.note}</p>

            {recommendedTrack && (
              <div className="ask-reply-track">
                <span>
                  paired disc: <strong>{recommendedTrack.title}</strong> — {recommendedTrack.artist}
                </span>
                <button
                  type="button"
                  className="ask-play-btn"
                  onClick={() => onPlayTrack(result.trackIndex)}
                >
                  <Play size={13} fill="currentColor" />
                  <span>play this disc</span>
                </button>
              </div>
            )}
          </article>
        )}

        {/* Themed Gift Box trigger leading into the dreamy rose bloom */}
        <div className="gift-row">
          <button
            type="button"
            className="gift-box-btn"
            onClick={onOpenGift}
            aria-label="Open your gift"
          >
            <span className="gift-icon-wrap" aria-hidden="true">
              <Gift size={24} />
            </span>
            <span className="gift-copy">
              <strong>open your gift</strong>
              <small>tap for a little surprise</small>
            </span>
          </button>

          <a
            href="/meadow.html"
            className="gift-box-btn"
            style={{ background: '#1636b8', textDecoration: 'none' }}
          >
            <span className="gift-icon-wrap" style={{ color: '#1636b8' }} aria-hidden="true">
              <Sparkles size={22} />
            </span>
            <span className="gift-copy">
              <strong>visit the meadow</strong>
              <small>old tapes &amp; quiet dusk</small>
            </span>
          </a>
        </div>
      </div>
    </section>
  );
}
