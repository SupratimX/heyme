import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

export function SecretLetterModal({ open, onClose, letter, partnerNickname }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Fallback light-dismiss for browsers without native closedby support (e.g. Safari)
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

  return (
    <dialog
      ref={dialogRef}
      className="heyme-dialog letter-dialog"
      closedby="any"
      aria-labelledby="secret-letter-title"
      onClose={() => onClose()}
    >
      <div className="dialog-head">
        <h1 id="secret-letter-title" className="dialog-title">
          for {partnerNickname || 'you'}, always.
        </h1>
        <form method="dialog">
          <button type="submit" className="dialog-close" aria-label="Close letter" autoFocus>
            <X size={18} />
          </button>
        </form>
      </div>
      <p className="letter-body">{letter}</p>
    </dialog>
  );
}
