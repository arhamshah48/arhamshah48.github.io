// The end of the homepage: I read my resume at my desk, turn round, wave and lower my hand. The film plays by itself when the
// visitor gets there, and again when they come back. It is a set of pictures drawn on a canvas, because few browsers can play a video with a
// see-through background. The last picture is on the page from the start. It stays there with reduced motion, with data
// saving, and until the others have loaded.

export const FRAMES = 129;

const LENGTH = 4300; // In milliseconds: 30 pictures a second, a little faster than the video they come from.

// The number of the picture to show after some time.
export function pictureAt(time) {
  return Math.min(FRAMES - 1, Math.max(0, Math.floor((time / LENGTH) * FRAMES)));
}

// Every eighth picture first, then the ones in between, so that the film can start before all of them are there.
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
  // The pictures have the size of the video. Large screens get a larger canvas, and the browser enlarges them well.
  if (matchMedia('(max-width: 760px)').matches) { canvas.width = 1176; canvas.height = 720; }
  const paper = canvas.getContext('2d'), still = film.querySelector('img'), pictures = [];
  paper.imageSmoothingQuality = 'high';
  let here = false, ready = false, time = 0, before = 0, waiting = 0, drawn = null;

  // The loaded picture closest to the one that should be on the screen.
  function closest(n) {
    for (let away = 0; away < FRAMES; away += 1) {
      const picture = pictures[n - away] ?? pictures[n + away];
      if (picture) return picture;
    }
    return null;
  }

  function show(n) {
    const picture = closest(n);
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
    film.dataset.picture = n;
  }

  function step(now) {
    // A pause, such as another tab, doesn't make the film jump.
    if (before) time += Math.min(100, now - before);
    before = now;
    const n = pictureAt(time);
    show(n);
    waiting = n < FRAMES - 1 ? requestAnimationFrame(step) : 0;
  }
  function play() { if (here && ready && !waiting && !time) waiting = requestAnimationFrame(step); }
  function rewind() {
    cancelAnimationFrame(waiting);
    waiting = 0;
    time = 0;
    before = 0;
    if (pictures[0]) show(0);
  }

  async function load() {
    const order = loadingOrder();
    let left = FRAMES;
    const next = async () => {
      while (order.length) {
        const n = order.shift(), picture = new Image();
        // The version keeps a browser from mixing these with older pictures it has stored.
        picture.src = new URL(`desk/${String(n).padStart(3, '0')}.webp?v=3.17`, import.meta.url).href;
        await picture.decode().then(() => { pictures[n] = picture; if (n === 0) show(0); }, () => {}); // A missing one is skipped.
        left -= 1;
        // Every second picture is enough to start.
        if (left < FRAMES / 2 && pictures[0]) { ready = true; play(); }
      }
    };
    await Promise.all([next(), next(), next(), next()]);
    film.dataset.loaded = pictures.filter(Boolean).length;
  }

  // On phones the page scrolls inside main, and only main itself can tell what is close.
  const main = section.parentElement, root = getComputedStyle(main).overflowX === 'visible' ? null : main;
  // The pictures load when the visitor is three screens away, not on every visit. The classic view has no film.
  const near = new IntersectionObserver(([{ isIntersecting }]) => {
    if (!isIntersecting || document.documentElement.dataset.view === 'classic') return;
    near.disconnect();
    removeEventListener('viewchange', look);
    load();
  }, { root, rootMargin: '300%' });
  // Observing it again makes the browser report where it is now.
  function look() { near.unobserve(section); near.observe(section); }
  addEventListener('viewchange', look);
  look();
  // It starts when more than half of it is on the screen, and rewinds once it is out of sight.
  new IntersectionObserver(([{ intersectionRatio }]) => {
    here = intersectionRatio > 0.55;
    if (here) play();
    else if (intersectionRatio < 0.05) rewind(); // The page next to it on a phone touches its edge.
  }, { threshold: [0, 0.05, 0.56] }).observe(film);
}
if (globalThis.document) start();
