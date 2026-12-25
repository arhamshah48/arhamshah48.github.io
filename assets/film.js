// The end of the homepage: I work at my desk, turn round and wave. Scrolling moves the film, which is a set of pictures
// drawn on a canvas, because phones are slow to jump around in a video. The background is cut out of them, so the
// section shows behind me. The last picture is on the page from the start. It stays there with reduced motion, with
// data saving, and until the others have loaded.

export const FRAMES = 52;

// How much of the film has played, from 0 to 1. The first quarter plays while the section comes in, the rest while it
// holds still. Where it can't hold still, the whole film plays on the way in.
export function played(top, extra, screen) {
  const part = (v) => Math.min(1, Math.max(0, v));
  if (extra < 40) return 1 - part((top - screen * 0.1) / (screen * 0.8));
  return top > 0 ? 0.25 * (1 - part(top / screen)) : 0.25 + 0.75 * part(-top / (extra * 0.92));
}

// Every eighth picture first, so that the whole film can move early, and then the ones in between.
export function loadingOrder() {
  const order = [];
  for (const step of [8, 4, 2, 1]) {
    for (let n = 0; n < FRAMES; n += step) if (!order.includes(n)) order.push(n);
  }
  return order;
}

function start() {
  const section = document.getElementById('contact'), film = section.querySelector('.film'), canvas = film.querySelector('canvas');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData) return;
  // Phones get smaller pictures, which are quicker to load and use less memory.
  const small = matchMedia('(max-width: 760px)').matches, folder = small ? 'desk/small' : 'desk';
  if (small) { canvas.width = 1372; canvas.height = 840; }
  const paper = canvas.getContext('2d'), still = film.querySelector('img'), pictures = [];
  section.classList.add('holds');
  let shown = null, waiting = 0, drawn = null, before = 0;

  // The loaded picture closest to the one that should be on the screen.
  function closest(n) {
    for (let away = 0; away < FRAMES; away += 1) {
      const picture = pictures[n - away] ?? pictures[n + away];
      if (picture) return picture;
    }
    return null;
  }

  function step(now) {
    waiting = 0;
    const { top, bottom, height } = section.getBoundingClientRect();
    if (bottom < 0 || top > innerHeight) { shown = null; return; }
    const wanted = played(top, height - innerHeight, innerHeight);
    // The film follows the scroll with a little weight, at the same speed on slow and fast devices.
    const frames = Math.min(12, Math.max(1, (now - before) / 16.7));
    before = now;
    shown = shown === null ? wanted : shown + (wanted - shown) * (1 - 0.8 ** frames);
    if (Math.abs(wanted - shown) < 0.002) shown = wanted;
    const n = Math.round(shown * (FRAMES - 1)), picture = closest(n);
    // The last picture is on the page in a larger size, so that one shows when the film ends.
    if (n === FRAMES - 1 && still.complete && still.naturalWidth) {
      film.classList.remove('live');
      paper.clearRect(0, 0, canvas.width, canvas.height);
      drawn = null;
    } else if (picture && picture !== drawn) {
      paper.clearRect(0, 0, canvas.width, canvas.height);
      paper.drawImage(picture, 0, 0, canvas.width, canvas.height);
      drawn = picture;
      film.classList.add('live');
    }
    film.dataset.played = shown.toFixed(2);
    if (shown !== wanted) queue();
  }
  function queue() { if (!waiting) waiting = requestAnimationFrame(step); }

  async function load() {
    const order = loadingOrder();
    const next = async () => {
      while (order.length) {
        const n = order.shift(), picture = new Image();
        // The version keeps a browser from mixing these with older pictures it has stored.
        picture.src = new URL(`${folder}/${String(n).padStart(2, '0')}.webp?v=3.8`, import.meta.url).href;
        await picture.decode().then(() => { pictures[n] = picture; queue(); }, () => {}); // A missing one is skipped.
      }
    };
    await Promise.all([next(), next(), next(), next()]);
    film.dataset.loaded = pictures.filter(Boolean).length;
  }

  // The pictures load when the visitor is two screens away, not on every visit.
  const near = new IntersectionObserver(([{ isIntersecting }]) => {
    if (!isIntersecting) return;
    near.disconnect();
    load();
  }, { rootMargin: '200% 0px' });
  near.observe(section);
  document.addEventListener('scroll', queue, { capture: true, passive: true });
  addEventListener('resize', queue);
  queue();
}
if (globalThis.document) start();
