// made by supratim gogoi
import { useCallback, useRef, useState } from 'react';
import { AskAnythingSection } from './components/AskAnythingSection';
import { CornerDock } from './components/CornerDock';
import { GeminiNoteModal } from './components/GeminiNoteModal';
import { MusicLibrary } from './components/MusicLibrary';
import { OpeningGreeting } from './components/OpeningGreeting';
import { RoseBloomModal } from './components/RoseBloomModal';
import { ScrollRoad } from './components/ScrollRoad';
import { useAudioPlayer } from './hooks/useAudioPlayer';
import { loadConfig } from './utils/storage';

export function App() {
  const [config] = useState(() => loadConfig());
  const [showGreeting, setShowGreeting] = useState(true);
  const [activeZoneForNote, setActiveZoneForNote] = useState(null);
  const [giftOpen, setGiftOpen] = useState(false);
  const [libraryScrollProgress, setLibraryScrollProgress] = useState(0);

  const libraryRef = useRef(null);
  const player = useAudioPlayer();

  const handleCloseGift = useCallback(() => setGiftOpen(false), []);

  const scrollToId = useCallback((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (window.__heymeLenis) {
      window.__heymeLenis.scrollTo(el, { duration: 1.1 });
    } else {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const handleSelectTrack = useCallback(
    (index, { play = true } = {}) => {
      if (play) {
        player.playAt(index);
      } else {
        player.setActiveIndex(index);
      }
    },
    [player]
  );

  const showDock = libraryScrollProgress >= 0.85;
  const activeTrack = player.activeTrack;
  const finaleBg = activeTrack?.thumbnail
    ? `url(${activeTrack.thumbnail})`
    : `radial-gradient(circle at 30% 25%, ${activeTrack?.accent || '#D40D1E'}, ${activeTrack?.accent2 || '#18060A'})`;

  return (
    <main>
      <OpeningGreeting
        visible={showGreeting}
        onDone={() => setShowGreeting(false)}
      />

      {/* Scene 1 Hero -> Tilt Transition -> 4-Zone 3D Scroll Road */}
      <ScrollRoad
        config={config}
        isPlaying={player.isPlaying}
        activeTrackTitle={activeTrack?.title || 'heyme'}
        onOpenLibrary={() => scrollToId('library')}
        onOpenAsk={() => scrollToId('ask-anything')}
        onStartZone={(zone) => setActiveZoneForNote({ zone, initialThought: '' })}
      />

      {/* DISC™ Curved Diagonal 3D Jewel-Case Archive */}
      <MusicLibrary
        sectionRef={libraryRef}
        tracks={player.tracks}
        activeIndex={player.activeIndex}
        isPlaying={player.isPlaying}
        formattedTime={player.formattedTime}
        formattedDuration={player.formattedDuration}
        onSelectTrack={handleSelectTrack}
        onTogglePlay={player.togglePlay}
        onNext={player.nextTrack}
        onPrev={player.prevTrack}
        onScrollProgressChange={setLibraryScrollProgress}
      />

      {/* Ask Anything Section (right before the finale, zero AI branding) */}
      <AskAnythingSection
        config={config}
        tracks={player.tracks}
        activeTrack={activeTrack}
        onPlayTrack={(idx) => {
          player.playAt(idx);
          scrollToId('library');
        }}
        onOpenGift={() => setGiftOpen(true)}
      />

      {/* End-of-Scroll Editorial Statement with Drifting Disc */}
      <section className="editorial-finale" aria-label="About heyme">
        <div
          className="editorial-floating-disc jewel-shell"
          style={{ backgroundImage: finaleBg, backgroundSize: 'cover', backgroundPosition: 'center' }}
          aria-hidden="true"
        >
          <div className="jewel-glare" />
        </div>
        <h2 className="editorial-statement">
          Crafted for {config.partnerNickname || 'you'}—every song in this deck is a tiny keepsake in polycarbonate and light, preserving the quiet ritual of listening together.
        </h2>
      </section>

      {/* Giant Edge-to-Edge Wordmark Footer */}
      <footer className="giant-footer">
        <div className="giant-footer-meta">
          <span>heyme™ · made by supratim gogoi</span>
          <span>{player.tracks.length} pressings · made for you</span>
          <button
            type="button"
            onClick={() => {
              if (window.__heymeLenis) {
                window.__heymeLenis.scrollTo(0, { duration: 1.2 });
              } else {
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }
            }}
          >
            scroll up to return ↑
          </button>
        </div>
        <p className="giant-footer-wordmark" aria-hidden="true">
          heyme™
        </p>
      </footer>

      <CornerDock
        visible={showDock}
        track={activeTrack}
        isPlaying={player.isPlaying}
        onTogglePlay={player.togglePlay}
        onNext={player.nextTrack}
        onExpand={() => scrollToId('library')}
      />

      <GeminiNoteModal
        open={Boolean(activeZoneForNote)}
        zone={activeZoneForNote?.zone || null}
        initialThought={activeZoneForNote?.initialThought || ''}
        onClose={() => setActiveZoneForNote(null)}
        config={config}
        tracks={player.tracks}
        activeTrack={activeTrack}
        onPlayTrack={(idx) => {
          player.playAt(idx);
          scrollToId('library');
        }}
      />
      <RoseBloomModal
        open={giftOpen}
        onClose={handleCloseGift}
        activeTrack={activeTrack}
        isPlaying={player.isPlaying}
        onTogglePlay={player.togglePlay}
      />
    </main>
  );
}

export default App;
