// made by supratim gogoi
import gsap from 'gsap';

export function revealOverlay(reducedMotion = false) {
  const frame = document.querySelector('.rk-frame');
  const items = document.querySelectorAll('.rk-reveal');

  if (reducedMotion) {
    if (frame) frame.style.opacity = '1';
    items.forEach((el) => {
      el.style.opacity = '1';
      el.style.filter = 'none';
      el.style.transform = 'none';
    });
    return;
  }

  const tl = gsap.timeline();
  if (frame) {
    tl.to(frame, {
      opacity: 1,
      duration: 0.75,
      ease: 'power2.out'
    });
  }
  tl.fromTo(
    items,
    {
      opacity: 0,
      y: 16,
      filter: 'blur(14px)'
    },
    {
      opacity: 1,
      y: 0,
      filter: 'blur(0px)',
      duration: 0.85,
      stagger: 0.14,
      ease: 'power3.out'
    },
    '-=0.35'
  );
}
