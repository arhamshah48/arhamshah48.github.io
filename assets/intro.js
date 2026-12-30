// The classic homepage when it opens: the red keys drop out of the air onto the keyboard, and each one brings its section
// with it. The page is complete without this file. It runs before the page is drawn, waits for the pictures, and gives the
// start to the animation, which is at the end of classic.css.
(() => {
  const root = document.documentElement, [visit] = performance.getEntriesByType('navigation');
  const pause = (time) => new Promise((done) => { setTimeout(done, time); });
  let played = false;

  function picture(name) {
    const image = new Image();
    image.src = `assets/keypad/${name}`;
    return image.decode();
  }

  async function play() {
    if (played || root.dataset.view !== 'classic' || scrollY > 10 || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    played = true;
    root.classList.add('intro');
    // On a slow connection the sections do not wait any longer than this.
    await Promise.race([Promise.allSettled([...['desk.webp', 'gaps.webp?v=3.39', 'keys.webp?v=3.39'].map(picture), document.fonts.load('600 1em Sora')]), pause(1500)]);
    // A tab that was opened in the background starts when it is looked at.
    if (document.hidden) await new Promise((done) => { document.addEventListener('visibilitychange', done, { once: true }); });
    root.classList.add('go');
    await pause(2600);
    root.classList.remove('intro', 'go');
  }

  // Someone who comes back from another page of the site has seen it.
  const back = visit?.type === 'back_forward' || (visit?.type === 'navigate' && document.referrer.startsWith(location.origin));
  if (!back && !location.hash) play();
  // After a press on the switch, view.js first goes to the right place on the page.
  addEventListener('viewchange', () => queueMicrotask(play));
})();
