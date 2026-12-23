// Plays the song and the piano, and draws the cable as the page scrolls.
(() => {
  const song = window.SONG;
  let ctx, bus, timer, playing = null;

  function audio() {
    if (!ctx) {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return null;
      ctx = new Audio();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  // Phones only allow sound once a tap has finished.
  document.addEventListener('click', () => { if (ctx && ctx.state === 'suspended') ctx.resume(); });

  // The song rings like small bells. The keys at the top sound like a piano.
  const PIANO = [[1, 'triangle', 1], [2, 'sine', 0.25]];
  const BELLS = [[1, 'sine', 1], [2, 'sine', 0.2], [4, 'sine', 0.22]];

  function note(pitch, at, length, out, sound = PIANO) {
    const t = ctx.currentTime + at, volume = ctx.createGain();
    const frequency = 440 * Math.pow(2, (pitch - 69) / 12);
    volume.gain.setValueAtTime(0.0001, t);
    volume.gain.exponentialRampToValueAtTime(pitch < 55 ? 0.16 : 0.22, t + 0.012);
    volume.gain.exponentialRampToValueAtTime(0.0001, t + length + 0.5);
    volume.connect(out);
    sound.forEach(([multiple, type, level]) => {
      const tone = ctx.createOscillator(), gain = ctx.createGain();
      tone.type = type;
      tone.frequency.value = frequency * multiple;
      gain.gain.value = level;
      tone.connect(gain);
      gain.connect(volume);
      tone.start(t);
      tone.stop(t + length + 0.6);
    });
  }

  function stop() {
    clearTimeout(timer);
    if (bus) { bus.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.03); bus = null; }
    if (playing) { playing.textContent = playing.dataset.label; playing = null; }
  }

  document.querySelectorAll('[data-play]').forEach((button) => {
    button.dataset.label = button.textContent;
    button.addEventListener('click', () => {
      if (!audio()) return;
      const same = playing === button;
      stop();
      if (same) return;
      const index = Number(button.dataset.play), beat = song.secondsPerBeat;
      const parts = index === song.parts.length - 1 ? song.parts : [song.parts[index]];
      bus = ctx.createGain();
      bus.connect(ctx.destination);
      parts.forEach((part, n) => part.forEach(([pitch, start, length]) =>
        note(pitch, (n * song.beatsPerPart + start) * beat + 0.05, length * beat, bus, pitch < 55 ? PIANO : BELLS)));
      playing = button;
      button.textContent = 'Stop';
      timer = setTimeout(stop, parts.length * song.beatsPerPart * beat * 1000 + 200);
    });
  });

  document.querySelectorAll('[data-key]').forEach((key) => {
    const color = key.style.background;
    let lift;
    const press = () => {
      if (!audio()) return;
      note(Number(key.dataset.key), 0, 0.5, ctx.destination);
      key.style.background = '#e3203f';
      clearTimeout(lift);
      lift = setTimeout(() => { key.style.background = color; }, 220);
    };
    key.addEventListener('pointerdown', press);
    // A click without a pointer comes from a keyboard or a screen reader.
    key.addEventListener('click', (event) => { if (event.detail === 0) press(); });
  });

  document.querySelector('[data-finish]').addEventListener('click', () => {
    if (!audio()) return;
    stop();
    song.lastNote.forEach((pitch, i) => note(pitch, i * 0.05, 1.8, ctx.destination, pitch < 55 ? PIANO : BELLS));
    document.querySelector('[data-ending]').textContent = 'Sounds good. Let’s talk.';
  });

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const drawings = [...document.querySelectorAll('section svg')]
    .map((svg) => [svg, [...svg.querySelectorAll('.thread')]]);
  function draw() {
    drawings.forEach(([svg, cables]) => {
      const box = svg.getBoundingClientRect();
      const seen = (innerHeight * 0.8 - box.top) / box.height;
      cables.forEach((cable, i) => {
        let t = cables.length > 1 ? (i === 0 ? seen / 0.6 : (seen - 0.6) / 0.4) : seen;
        t = still.matches ? 1 : Math.max(0, Math.min(1, t));
        cable.style.strokeDasharray = t >= 1 ? 'none' : t + ' 2';
        cable.style.opacity = t > 0 ? 1 : 0;
      });
    });
  }
  addEventListener('scroll', draw, { passive: true });
  addEventListener('resize', draw);
  still.addEventListener('change', draw);
  draw();
})();
