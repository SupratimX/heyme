export function ToastDemo({ zoneIndex = 0, tagline = '' }) {
  return (
    <div className="toast-demo-wrap">
      {/* Toast-shaped arched outline */}
      <svg
        className="toast-outline-svg"
        viewBox="0 0 320 250"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path
          d="M28 84 C28 32 76 12 160 12 C244 12 292 32 292 84 C292 100 282 110 282 124 L282 222 C282 234 272 242 260 242 L60 242 C48 242 38 234 38 222 L38 124 C38 110 28 100 28 84 Z"
          stroke="rgba(251,242,225,0.45)"
          strokeWidth="1.6"
          fill="rgba(5,3,4,0.14)"
        />
      </svg>

      {/* Mini product demo inside the toast */}
      <div className="toast-inner">
        {zoneIndex === 0 && (
          <div className="mini-bars">
            <div className="mini-bar-row">
              <span>heartbeat</span>
              <div className="mini-bar-track"><i style={{ width: '82%' }} /></div>
            </div>
            <div className="mini-bar-row">
              <span>warmth</span>
              <div className="mini-bar-track"><i style={{ width: '94%' }} /></div>
            </div>
            <div className="mini-bar-row">
              <span>miss you</span>
              <div className="mini-bar-track"><i style={{ width: '68%' }} /></div>
            </div>
          </div>
        )}

        {zoneIndex === 1 && (
          <div className="mini-reels">
            <div className="mini-reel-card">01<small>2am</small></div>
            <div className="mini-reel-card is-mid">02<small>lullaby</small></div>
            <div className="mini-reel-card">03<small>rain</small></div>
          </div>
        )}

        {zoneIndex === 2 && (
          <div className="mini-chat">
            <div className="mini-chat-bubble">take one slow breath, okay?</div>
            <div className="mini-chat-reply">playing your calmest disc →</div>
          </div>
        )}

        {zoneIndex === 3 && (
          <div className="mini-shop">
            <div className="mini-shop-win">
              <span className="mini-shop-dot" />
              <span className="mini-shop-dot" />
              <span className="mini-shop-dot" />
            </div>
            <div className="mini-shop-body">
              <strong>pocket confetti</strong>
              <span>100% yours</span>
            </div>
          </div>
        )}

        <p className="toast-tagline">{tagline}</p>
      </div>
    </div>
  );
}
