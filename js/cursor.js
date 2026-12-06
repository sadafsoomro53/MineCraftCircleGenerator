// Custom block cursor: a square dot, a trailing ring, and a few falling
// "block pixels" while moving. Skipped on touch screens and for users who
// prefer reduced motion.
(function () {
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!fine || calm) return;

  const dot = document.createElement('div');
  const ring = document.createElement('div');
  dot.className = 'cursor-dot';
  ring.className = 'cursor-ring';
  document.body.append(dot, ring);
  document.documentElement.classList.add('has-custom-cursor');

  const colors = ['#6fbf3f', '#4e8f2a', '#8b5a2b', '#8f8f8f'];
  let mx = -100, my = -100, rx = -100, ry = -100, lastDrop = 0, visible = true;

  document.addEventListener('mousemove', (e) => {
    mx = e.clientX; my = e.clientY;
    dot.style.transform = `translate(${mx}px, ${my}px)`;
    if (!visible) { dot.style.opacity = ring.style.opacity = 1; visible = true; }

    const now = performance.now();
    if (now - lastDrop > 45) { lastDrop = now; dropPixel(mx, my); }
  });

  document.addEventListener('mouseleave', () => {
    dot.style.opacity = ring.style.opacity = 0; visible = false;
  });

  document.addEventListener('mousedown', () => ring.classList.add('is-down'));
  document.addEventListener('mouseup', () => ring.classList.remove('is-down'));

  const interactive = 'a, button, input, label, select, textarea, canvas, .post-card';
  document.addEventListener('mouseover', (e) => {
    ring.classList.toggle('is-hover', !!e.target.closest(interactive));
  });

  function dropPixel(x, y) {
    const p = document.createElement('div');
    p.className = 'cursor-pixel';
    p.style.left = x - 3 + 'px';
    p.style.top = y - 3 + 'px';
    p.style.background = colors[(Math.random() * colors.length) | 0];
    p.style.setProperty('--dx', (Math.random() * 30 - 15).toFixed(1) + 'px');
    p.style.setProperty('--dy', (18 + Math.random() * 22).toFixed(1) + 'px');
    document.body.appendChild(p);
    p.addEventListener('animationend', () => p.remove());
  }

  // ring eases toward the pointer each frame
  (function loop() {
    rx += (mx - rx) * 0.18;
    ry += (my - ry) * 0.18;
    ring.style.transform = `translate(${rx}px, ${ry}px)`;
    requestAnimationFrame(loop);
  })();
})();
