// The engraved lines of the classic view. Banknotes and certificates carry patterns like these, because they are hard to
// forge. Here a word is the source: every letter has its own shape, so the same word always gives the same pattern.
const TURN = Math.PI * 2;

// "Ab c" becomes [1, 2, 3], the places of its letters in the alphabet.
export function places(word) {
  return [...word.toLowerCase()].filter((letter) => letter >= 'a' && letter <= 'z').map((letter) => letter.charCodeAt(0) - 96);
}

// How far a ring's line is from the middle of the ring, from -1 to 1. A later letter in the alphabet has more waves.
export function ringAt(place, angle, shift) {
  return Math.sin((5 + place) * angle + shift) * (0.7 + 0.3 * Math.cos((5 + (place % 11)) * angle));
}

// The same for a ribbon, where x runs from 0 to 1 along a letter. Each letter starts and ends narrow.
export function ribbonAt(place, x, shift) {
  return Math.sin((1 + (place % 5)) * Math.PI * 2 * x + shift) * (0.22 + 0.78 * Math.sin(Math.PI * x) ** 0.85);
}

function strokes(paper, count, draw) {
  for (let n = 0; n < count; n += 1) {
    paper.beginPath();
    draw((TURN * n) / count);
    paper.stroke();
  }
}

// One ring for each letter, from the inside out. While open is below 1, the lines of a ring are still close together.
export function drawRings(paper, word, x, y, radius, open = 1) {
  // Fewer lines where the pattern is small, so that they stay apart.
  const lines = radius < 220 ? 11 : 16;
  const letters = places(word), hub = radius * 0.13, width = (radius - hub) / letters.length;
  letters.forEach((place, i) => {
    const middle = hub + width * (i + 0.5), half = width * 0.74;
    const steps = Math.max(240, (5 + place) * 22);
    strokes(paper, lines, (shift) => {
      for (let step = 0; step <= steps; step += 1) {
        const angle = (TURN * step) / steps, far = middle + half * ringAt(place, angle, shift * open);
        paper.lineTo(x + far * Math.sin(angle), y - far * Math.cos(angle));
      }
    });
  });
}

export function drawRibbon(paper, word, width, height) {
  const letters = places(word), each = width / letters.length, half = height / 2 - 1;
  strokes(paper, each < 80 ? 9 : 18, (shift) => {
    letters.forEach((place, i) => {
      const steps = Math.max(24, Math.ceil(each / 3));
      for (let step = 0; step <= steps; step += 1) paper.lineTo((i + step / steps) * each, half + 1 + half * ribbonAt(place, step / steps, shift));
    });
  });
}

/* ---------------------------------------------------------------- on the page */

function start() {
  const root = document.documentElement, name = 'Arham Shah', calm = matchMedia('(prefers-reduced-motion: reduce)');
  let there = false;

  function add(place, before, word, draw, opens) {
    const canvas = document.createElement('canvas'), paper = canvas.getContext('2d');
    canvas.className = 'lines';
    canvas.setAttribute('aria-hidden', 'true');
    place.insertBefore(canvas, before);
    let open = opens && !calm.matches ? 0 : 1, began = 0;

    function paint() {
      const { clientWidth: width, clientHeight: height } = canvas, sharp = Math.min(devicePixelRatio || 1, 2);
      if (!width || !height) return; // The colourful view hides it.
      canvas.width = Math.round(width * sharp);
      canvas.height = Math.round(height * sharp);
      paper.scale(sharp, sharp);
      paper.strokeStyle = getComputedStyle(canvas).color;
      paper.lineWidth = sharp > 1 ? 0.6 : 0.75;
      draw(paper, word, width, height, open);
    }
    // The rings on the first screen open once, from single lines to the full pattern.
    function unfold(now) {
      began ||= now;
      open = 1 - (1 - Math.min(1, (now - began) / 1500)) ** 3;
      paint();
      if (open < 1) requestAnimationFrame(unfold);
    }
    new ResizeObserver(() => {
      paint();
      if (open === 0 && !began && canvas.clientWidth) requestAnimationFrame(unfold);
    }).observe(canvas);
  }
  // A square canvas shows all rings. In any other shape they stand on its lower edge and run off at the top and the right.
  function rings(paper, word, width, height, open) {
    if (Math.abs(width - height) < 2) { drawRings(paper, word, width / 2, height / 2, width / 2.1, open); return; }
    const radius = Math.min(height * 0.68, width * 0.6);
    drawRings(paper, word, width - radius * 0.72, height - radius * 1.04, radius, open);
  }

  function mount() {
    if (there || root.dataset.view !== 'classic') return;
    there = true;
    const sections = document.querySelectorAll('main > section[id]'), footer = document.querySelector('footer');
    if (!document.getElementById('intro')) {
      add(footer?.parentNode ?? document.body, footer, name, drawRibbon); // Other pages end with my name.
      return;
    }
    sections.forEach((section) => {
      if (section.id === 'intro') add(section, null, name, rings, true);
      else if (section.id === 'contact') add(section, null, name, rings);
      else add(section, null, section.id, drawRibbon);
    });
  }
  addEventListener('viewchange', mount);
  mount();
}
if (globalThis.document) start();
