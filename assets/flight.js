// Flies the plane from India to Canada, once, when the experience page opens.
(() => {
  const plane = document.getElementById('plane'), flight = document.getElementById('flight');
  const distance = flight.getTotalLength(), seconds = 6;
  function fly(t) {
    const here = flight.getPointAtLength(t * distance);
    const a = flight.getPointAtLength(Math.max(0, t * distance - 4));
    const b = flight.getPointAtLength(Math.min(distance, t * distance + 4));
    const tilt = Math.max(-28, Math.min(28, Math.atan2(b.y - a.y, b.x - a.x) * 28)) * Math.min(1, t * 12, (1 - t) * 12);
    plane.setAttribute('transform', `translate(${here.x} ${here.y - 12}) rotate(${tilt})`);
  }
  function place(t) {
    flight.style.strokeDasharray = t >= 1 ? 'none' : t + ' 2';
    flight.style.opacity = t > 0 ? 1 : 0;
    fly(t);
  }
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { place(1); return; }
  place(0);
  let began;
  requestAnimationFrame(function step(now) {
    began = began || now;
    const t = Math.min(1, Math.max(0, (now - began - 600) / 1000 / seconds));
    place(t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t));
    if (t < 1) requestAnimationFrame(step);
  });
})();
