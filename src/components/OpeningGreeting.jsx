import { useEffect, useMemo, useState } from 'react';
import { getTimeGreeting } from '../utils/timeGreeting';

export function OpeningGreeting({ visible, onDone }) {
  const greeting = useMemo(() => getTimeGreeting(), []);
  const [phase, setPhase] = useState('appear'); // 'appear' | 'blend' | 'fade'

  useEffect(() => {
    if (!visible) {
      setPhase('appear');
      return;
    }

    const blendTimer = setTimeout(() => setPhase('blend'), 1350);
    const fadeTimer = setTimeout(() => setPhase('fade'), 1800);
    const doneTimer = setTimeout(() => onDone(), 2450);

    return () => {
      clearTimeout(blendTimer);
      clearTimeout(fadeTimer);
      clearTimeout(doneTimer);
    };
  }, [visible, onDone]);

  return (
    <div
      className={`greeting-overlay ${!visible ? 'is-leaving' : ''} ${
        phase === 'blend' ? 'is-blending' : ''
      } ${phase === 'fade' ? 'is-fading' : ''}`}
      onClick={onDone}
      role="status"
      aria-live="polite"
    >
      <div className="greeting-content">
        <div className="greeting-bucket">{greeting.label} · for you</div>
        <p className="greeting-title">{greeting.message}</p>

        {/* Giant heyme wordmark that materializes and glides into the hero */}
        <div className="greeting-wordmark-wrap" aria-hidden="true">
          <span className="greeting-wordmark">heyme</span>
          <svg
            className="greeting-scallop"
            viewBox="0 0 64 64"
            fill="currentColor"
          >
            <path d="M32 2l7.1 8.8 11.1-2.5 1.8 11.2 10.6 4.1-4.8 10.3 4.8 10.3-10.6 4.1-1.8 11.2-11.1-2.5L32 62l-7.1-8.8-11.1 2.5-1.8-11.2-10.6-4.1 4.8-10.3-4.8-10.3 10.6-4.1 1.8-11.2 11.1 2.5z" />
            <circle cx="32" cy="32" r="9" fill="#C70230" />
          </svg>
        </div>
      </div>

      <span className="greeting-skip">tap anywhere to enter</span>
    </div>
  );
}
