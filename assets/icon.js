// The tab icon: a red glass key with the first letter of my name, on a plate of blue glass. The cursor below the letter blinks
// as on the monitor of the classic homepage. Browsers show only the first picture of an animated GIF in a tab, so this file
// changes the picture. The cursor stays on in Safari, in a tab in the background, and for visitors who prefer less motion.
(() => {
  const icon = document.querySelector('link[rel=icon]');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const ON = 600, OFF = 500; // milliseconds
  let shown, hidden, timer;

  // Both pictures stay in memory, so that a blink never loads anything.
  async function load(address) {
    const picture = new Image(), canvas = document.createElement('canvas');
    picture.src = address;
    await picture.decode();
    canvas.width = canvas.height = 64;
    canvas.getContext('2d').drawImage(picture, 0, 0);
    return canvas.toDataURL();
  }

  function blink(on) {
    clearTimeout(timer);
    icon.href = on ? shown : hidden;
    if (!still.matches && !document.hidden) timer = setTimeout(blink, on ? ON : OFF, !on);
  }

  Promise.all([load(icon.href), load(icon.href.replace('.png', '-off.png'))]).then((pictures) => {
    [shown, hidden] = pictures;
    blink(true);
    still.addEventListener('change', () => blink(true));
    document.addEventListener('visibilitychange', () => blink(true));
  }, () => { /* Without the pictures, the icon stays as it is. */ });
})();
