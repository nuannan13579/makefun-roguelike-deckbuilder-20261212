// The Ninth Lantern — bootstrap. Wires clicks and keys into the UI, paints the
// drifting ember backdrop, and honours ?shot=battle|map|reward|boss presets so
// screenshots show deterministic, genuine game states.

import { render, handleAction, handleKey, applyShot } from './render.js';
import { ensureAudio } from './audio.js';

document.addEventListener('click', (event) => {
  const el = event.target.closest('[data-action]');
  if (!el || el.disabled) return;
  // clicking the modal backdrop closes it; clicks inside the modal do not
  if (el.dataset.action === 'deck-close' && event.target.closest('.modal') && !event.target.closest('button')) return;
  handleAction(el.dataset.action, el);
});

document.addEventListener('keydown', (event) => {
  if (event.repeat) return;
  handleKey(event.key);
});

document.addEventListener('pointerdown', ensureAudio, { once: true });

// Drifting embers over the tower gloom: one canvas, a few dozen sparks.
function emberBackdrop() {
  const canvas = document.getElementById('embers');
  const ctx = canvas.getContext('2d');
  let sparks = [];
  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    sparks = Array.from({ length: 70 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: 0.8 + Math.random() * 2.2,
      vy: -(0.14 + Math.random() * 0.4),
      vx: (Math.random() - 0.5) * 0.22,
      phase: Math.random() * Math.PI * 2,
    }));
  }
  resize();
  window.addEventListener('resize', resize);
  let t = 0;
  (function frame() {
    t += 0.016;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const s of sparks) {
      s.y += s.vy;
      s.x += s.vx + Math.sin(t * 1.4 + s.phase) * 0.18;
      if (s.y < -6) { s.y = canvas.height + 6; s.x = Math.random() * canvas.width; }
      const glow = 0.35 + 0.4 * (0.5 + 0.5 * Math.sin(t * 2.2 + s.phase));
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, ${165 + ((Math.sin(s.phase) * 40) | 0)}, 70, ${glow})`;
      ctx.fill();
    }
    requestAnimationFrame(frame);
  })();
}
emberBackdrop();

const shot = new URLSearchParams(location.search).get('shot');
if (shot) applyShot(shot);
else render();
