// The tab icon: keys that spell my first name, one every two seconds. Browsers show only the first picture of an animated GIF
// in a tab, so this file changes the picture. Safari keeps the first key, and so do visitors who prefer less motion.
(() => {
  const icon = document.querySelector('link[rel=icon]'), folder = icon.href.slice(0, icon.href.lastIndexOf('/') + 1);
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const name = 'arham', turn = 2000, press = 1600;    // A key is up for 1.6 seconds and then pressed for the rest of its turn.
  let timer;

  // The clock decides which key it is, so a tab that the browser slowed down in the background is right again at once.
  function next() {
    const time = Date.now() % (turn * name.length), down = time % turn >= press;
    icon.href = `${folder}${name[Math.floor(time / turn)]}${down ? '-down' : ''}.png`;
    timer = setTimeout(next, (down ? turn : press) - time % turn + 10);
  }

  function start() {
    clearTimeout(timer);
    if (still.matches) icon.href = `${folder}a.png`;
    else next();
  }

  still.addEventListener('change', start);
  start();
})();
