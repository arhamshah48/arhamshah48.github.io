// The tab icon: a key that spells my first name, one letter every two seconds. The key goes down, and the next letter comes up.
// Browsers show only the first picture of an animated GIF in a tab, so this file changes the picture. Safari keeps the first
// letter, and so do visitors who prefer less motion.
(() => {
  const icon = document.querySelector('link[rel=icon]'), first = icon.href;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const name = 'arham', rows = 'arhm', size = 64, turn = 2000;
  // From which moment of a turn the key is halfway up (1), up (0) and down (2). Chrome skips pictures that come less than
  // about a fifth of a second apart, so a press has only these three.
  const press = [[0, 1], [250, 0], [1750, 2]];
  const sheet = new Image(), pictures = {};
  let timer;

  // The sheet has a row for each letter and a column for each step of the press.
  function cut() {
    const canvas = document.createElement('canvas'), pen = canvas.getContext('2d');
    canvas.width = canvas.height = size;
    for (const letter of rows) {
      pictures[letter] = [0, 1, 2].map(step => {
        pen.clearRect(0, 0, size, size);
        pen.drawImage(sheet, -step * size, -rows.indexOf(letter) * size);
        return canvas.toDataURL();
      });
    }
  }

  // The clock decides what to show, so a tab that the browser slowed down in the background is right again at once. There the
  // letters change without the press, because the browser allows only one change a second.
  function next() {
    const time = Date.now() % (turn * name.length), now = time % turn;
    const at = document.hidden ? 0 : press.findLastIndex(([from]) => from <= now);
    const picture = pictures[name[Math.floor(time / turn)]][document.hidden ? 0 : press[at][1]];
    if (icon.href !== picture) icon.href = picture;
    timer = setTimeout(next, (document.hidden || at === press.length - 1 ? turn : press[at + 1][0]) - now + 2);
  }

  function start() {
    clearTimeout(timer);
    if (still.matches) icon.href = first;
    else next();
  }

  sheet.addEventListener('load', () => {
    cut();
    start();
    still.addEventListener('change', start);
    document.addEventListener('visibilitychange', start);
  });
  sheet.src = first.replace('key.png', 'keys.png');
})();
