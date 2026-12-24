// made by supratim gogoi
import gsap from 'gsap';

export function createLoader() {
  const curtain = document.getElementById('rk-loader');
  const countEl = document.getElementById('rk-count');
  const obj = { val: 0 };

  return {
    setProgress(pct) {
      gsap.to(obj, {
        val: Math.min(100, pct),
        duration: 0.3,
        ease: 'power2.out',
        onUpdate: () => {
          if (countEl) countEl.textContent = String(Math.round(obj.val));
        }
      });
    },
    lift(reducedMotion = false) {
      return new Promise((resolve) => {
        if (!curtain) return resolve();
        if (countEl) countEl.textContent = '100';
        if (reducedMotion) {
          curtain.style.display = 'none';
          return resolve();
        }
        gsap.to(curtain, {
          yPercent: -100,
          duration: 1.0,
          delay: 0.15,
          ease: 'power4.inOut',
          onComplete: () => {
            curtain.style.display = 'none';
            resolve();
          }
        });
      });
    }
  };
}
