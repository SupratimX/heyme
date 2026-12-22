import { useEffect, useRef, useState } from 'react';
import { Play, Sparkles, Wand2, X } from 'lucide-react';
import { generateMoodNote } from '../utils/gemini';
import { getTimeGreeting } from '../utils/timeGreeting';

export function GeminiNoteModal({
  open,
  zone,
  initialThought = '',
  onClose,
  config,
  tracks,
  activeTrack,
  onPlayTrack
}) {
  const dialogRef = useRef(null);
  const [thought, setThought] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Light-dismiss fallback for Safari
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;
    const handleClick = (e) => {
      if (e.target !== dialog) return;
      const r = dialog.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) {
        dialog.close();
      }
    };
    dialog.addEventListener('click', handleClick);
    return () => dialog.removeEventListener('click', handleClick);
  }, []);

  const fetchNote = async (customText = '') => {
    if (!zone) return;
    setLoading(true);
    const timeInfo = getTimeGreeting();
    const res = await generateMoodNote({
      apiKey: config.geminiApiKey,
      moodCard: { id: zone.id, label: zone.moodLabel, promptHint: zone.tagline },
      customThought: customText.trim(),
      partnerNickname: config.partnerNickname,
      timeLabel: timeInfo.label,
      currentTrackTitle: activeTrack?.title,
      tracks
    });
    setResult(res);
    setLoading(false);
  };

  useEffect(() => {
    if (open && zone) {
      setThought(initialThought || '');
      fetchNote(initialThought || '');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, zone?.id, initialThought]);

  const recommendedTrack =
    result && Number.isInteger(result.trackIndex) ? tracks[result.trackIndex] : null;

  return (
    <dialog
      ref={dialogRef}
      className="heyme-dialog"
      closedby="any"
      aria-labelledby="gemini-note-title"
      onClose={onClose}
    >
      <div className="dialog-head">
        <h1 id="gemini-note-title" className="dialog-title">
          {zone?.moodLabel || 'open when'}
        </h1>
        <form method="dialog">
          <button type="submit" className="dialog-close" aria-label="Close note">
            <X size={18} />
          </button>
        </form>
      </div>

      {loading ? (
        <p className="letter-body" style={{ opacity: 0.72 }}>
          writing a quiet note for you...
        </p>
      ) : (
        result && (
          <div>
            <div className="note-meta">
              <span>{zone?.label}</span>
              <span>written for you</span>
            </div>
            <p className="note-text">{result.note}</p>
            {recommendedTrack && (
              <div className="note-rec-row">
                <span className="note-rec-info">
                  paired disc: <strong>{recommendedTrack.title}</strong> — {recommendedTrack.artist}
                </span>
                <button
                  type="button"
                  className="btn-primary"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                  onClick={() => {
                    onPlayTrack(result.trackIndex);
                    dialogRef.current?.close();
                  }}
                >
                  <Play size={13} fill="currentColor" />
                  <span>play this disc</span>
                </button>
              </div>
            )}
          </div>
        )
      )}

      <form
        className="thought-form"
        style={{ marginTop: 22 }}
        onSubmit={(e) => {
          e.preventDefault();
          fetchNote(thought);
        }}
      >
        <input
          type="text"
          className="thought-input"
          value={thought}
          onChange={(e) => setThought(e.target.value)}
          placeholder="or ask for a note about something else..."
          aria-label="Custom thought"
        />
        <button type="submit" className="thought-submit" disabled={loading}>
          {loading ? <Sparkles size={14} /> : <Wand2 size={14} />}
          <span>write</span>
        </button>
      </form>
    </dialog>
  );
}
