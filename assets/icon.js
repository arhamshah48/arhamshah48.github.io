// The tab icon: a red key with the first letter of my name. The cursor below the letter blinks as on the monitor of the classic
// homepage. Browsers show only the first picture of an animated GIF in a tab, so this file changes the picture. The cursor stays
// on in Safari, in a tab in the background, and for visitors who prefer less motion.
(() => {
  const icon = document.querySelector('link[rel=icon]');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const ON = 600, OFF = 500; // milliseconds
  const picture = new Image();
  let shown, hidden, timer;

  // Both pictures stay in memory, so that a blink never loads anything. The second one has the colour of the key over the cursor.
  function draw() {
    const canvas = document.createElement('canvas'), pen = canvas.getContext('2d');
    canvas.width = canvas.height = 64;
    pen.drawImage(picture, 0, 0);
    shown = canvas.toDataURL();
    pen.fillStyle = '#c31a0b';
    pen.fillRect(15, 43, 34, 6);
    hidden = canvas.toDataURL();
  }

  function blink(on) {
    clearTimeout(timer);
    icon.href = on ? shown : hidden;
    if (!still.matches && !document.hidden) timer = setTimeout(blink, on ? ON : OFF, !on);
  }

  picture.addEventListener('load', () => {
    draw();
    blink(true);
    still.addEventListener('change', () => blink(true));
    document.addEventListener('visibilitychange', () => blink(true));
  });
  picture.src = icon.href;
})();
