import { useEffect, useRef, useState } from 'react';
import { RotateCcw, X } from 'lucide-react';

export function SettingsModal({
  open,
  onClose,
  config,
  onSave,
  onReplayGreeting
}) {
  const dialogRef = useRef(null);
  const [draft, setDraft] = useState(config);

  useEffect(() => {
    if (open) setDraft(config);
  }, [open, config]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Fallback light-dismiss for browsers without native closedby support
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;

    const handleClick = (event) => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      const inside =
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width;
      if (!inside) dialog.close();
    };
    dialog.addEventListener('click', handleClick);
    return () => dialog.removeEventListener('click', handleClick);
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(draft);
    dialogRef.current?.close();
  };

  return (
    <dialog
      ref={dialogRef}
      className="heyme-dialog"
      closedby="any"
      aria-labelledby="settings-title"
      onClose={() => onClose()}
    >
      <div className="dialog-head">
        <h1 id="settings-title" className="dialog-title">heyme settings</h1>
        <form method="dialog">
          <button type="submit" className="dialog-close" aria-label="Close settings">
            <X size={18} />
          </button>
        </form>
      </div>

      <form className="settings-grid" onSubmit={handleSubmit}>
        <label className="field-group">
          <span className="field-label">Partner Nickname</span>
          <input
            type="text"
            className="field-input"
            autoFocus
            value={draft.partnerNickname || ''}
            onChange={(e) => setDraft({ ...draft, partnerNickname: e.target.value })}
          />
        </label>

        <label className="field-group">
          <span className="field-label">Last Met Timestamp (ISO)</span>
          <input
            type="text"
            className="field-input"
            value={draft.lastMetTimestamp || ''}
            onChange={(e) => setDraft({ ...draft, lastMetTimestamp: e.target.value })}
            placeholder="2026-02-11T18:30:00+05:30"
          />
        </label>

        <label className="field-group">
          <span className="field-label">YouTube Music Playlist URL or ID</span>
          <input
            type="text"
            className="field-input"
            value={draft.youtubePlaylistUrl || ''}
            onChange={(e) => setDraft({ ...draft, youtubePlaylistUrl: e.target.value })}
            placeholder="https://music.youtube.com/playlist?list=PL..."
          />
        </label>

        <label className="field-group">
          <span className="field-label">Gemini API Key (Stored Locally Only)</span>
          <input
            type="password"
            className="field-input"
            value={draft.geminiApiKey || ''}
            onChange={(e) => setDraft({ ...draft, geminiApiKey: e.target.value })}
            placeholder="AIza..."
          />
        </label>

        <label className="field-group">
          <span className="field-label">Secret Letter (Unlocks on 5× Chronometer Tap)</span>
          <textarea
            className="field-textarea"
            value={draft.secretLetter || ''}
            onChange={(e) => setDraft({ ...draft, secretLetter: e.target.value })}
          />
        </label>

        <div className="dialog-actions">
          <button
            type="button"
            className="btn-secondary"
            onClick={() => {
              dialogRef.current?.close();
              onReplayGreeting();
            }}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginRight: 'auto' }}
          >
            <RotateCcw size={14} />
            <span>replay greeting</span>
          </button>
          <button type="button" className="btn-secondary" onClick={() => dialogRef.current?.close()}>
            cancel
          </button>
          <button type="submit" className="btn-primary">
            save changes
          </button>
        </div>
      </form>
    </dialog>
  );
}
