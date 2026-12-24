// made by supratim gogoi
import './style.css';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const PDF_URL = encodeURI('/book/Before the Silence Began.pdf');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const track = document.getElementById('lt-track');
const lines = [...document.querySelectorAll('.lt-line')];
const progressFill = document.getElementById('lt-progress');

if (!reducedMotion && track && lines.length > 0) {
  const lenis = new Lenis({
    lerp: 0.07,
    smoothWheel: true
  });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);

  const count = lines.length;
  const updateLines = (p) => {
    if (progressFill) progressFill.style.width = `${(p * 100).toFixed(1)}%`;

    lines.forEach((el, i) => {
      const center = (i + 0.5) / count;
      const span = 1 / count;
      const norm = (p - center) / (span * 0.95); // -1 approaching, 0 centered, +1 passed
      const absN = Math.abs(norm);

      if (absN > 1.35) {
        el.style.opacity = '0';
        el.style.pointerEvents = 'none';
        return;
      }

      // Rise in 3D from tilted road plane (-65deg -> 0deg -> +45deg)
      const opacity = Math.max(0, 1 - absN * 0.95);
      const rx = norm < 0 ? norm * 62 : norm * 42;
      const y = -norm * 160;
      const z = -absN * 240;
      const scale = Math.max(0.76, 1.06 - absN * 0.22);

      el.style.opacity = opacity.toFixed(3);
      el.style.transform = `translate3d(0, ${y.toFixed(1)}px, ${z.toFixed(1)}px) rotateX(${rx.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
    });
  };

  updateLines(0);

  ScrollTrigger.create({
    trigger: track,
    start: 'top top',
    end: 'bottom bottom',
    scrub: true,
    onUpdate: (self) => updateLines(self.progress)
  });
}

// Embedded PDF Viewer Modal ("our book")
const dialog = document.getElementById('lt-pdf-dialog');
const frame = document.getElementById('lt-pdf-frame');
const openBtn = document.getElementById('lt-open-pdf');
const closeBtn = document.getElementById('lt-close-pdf');

openBtn?.addEventListener('click', () => {
  if (frame && !frame.getAttribute('src')) {
    frame.setAttribute('src', PDF_URL);
  }
  dialog?.showModal();
});

closeBtn?.addEventListener('click', () => {
  dialog?.close();
});

if (dialog && !('closedBy' in HTMLDialogElement.prototype)) {
  dialog.addEventListener('click', (e) => {
    if (e.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) {
      dialog.close();
    }
  });
}
