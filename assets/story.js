// Plays the song as the page scrolls, plays the piano, and draws the cable as the page scrolls.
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

  // Browsers block sound until a visitor taps something, so one button turns the music on.
  // After that it plays while the page moves, half a part at a time. Each section has its own part.
  // When the page stops, the music finishes its phrase and waits.
  const scenes = [...document.querySelectorAll('main > section')].slice(0, song.parts.length);
  const switches = [...document.querySelectorAll('[data-music]')];
  const corner = document.getElementById('music');
  let music = false, musicBus, clock, scrolledAt = 0, nextAt = 0, scene = -1, half = 0;

  function sceneNow() {
    const middle = innerHeight * 0.55;
    return scenes.findIndex((s) => {
      const box = s.getBoundingClientRect();
      return box.top <= middle && box.bottom > middle;
    });
  }
  function playMusic() {
    // Wait until the phrase that is playing is almost over.
    if (ctx.state !== 'running' || ctx.currentTime < nextAt - 0.15) return;
    const now = sceneNow();
    if (now < 0) return;
    const changed = now !== scene;
    const moving = performance.now() - scrolledAt < 900;
    if (!changed && !moving && half === 0) return;
    if (changed) { scene = now; half = 0; }
    const beat = song.secondsPerBeat, bar = song.beatsPerPart / 2;
    const at = Math.max(nextAt, ctx.currentTime + 0.05);
    song.parts[scene].filter(([, start]) => Math.floor(start / bar) === half)
      .forEach(([pitch, start, length]) => note(pitch, at - ctx.currentTime + (start - half * bar) * beat,
        length * beat, musicBus, pitch < 55 ? PIANO : BELLS));
    nextAt = at + bar * beat;
    half = 1 - half;
  }
  function setMusic(on) {
    if (on === music || (on && !audio())) return;
    music = on;
    clearInterval(clock);
    if (on) {
      stop();
      musicBus = ctx.createGain();
      musicBus.connect(ctx.destination);
      scene = -1;
      nextAt = 0;
      clock = setInterval(playMusic, 50);
    } else {
      musicBus.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.05);
    }
    corner.classList.toggle('on', on);
    placeCorner();
    switches.forEach((button) => {
      button.textContent = on ? 'Turn music off' : 'Turn music on';
    });
  }
  switches.forEach((button) => button.addEventListener('click', () => setMusic(!music)));
  addEventListener('scroll', () => { scrolledAt = performance.now(); }, { passive: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) setMusic(false); });
  // The corner button shows on the first and last sections, and anywhere while the music is on.
  function placeCorner() {
    const now = sceneNow();
    corner.hidden = !music && now > 0 && now < scenes.length - 1;
  }
  addEventListener('scroll', placeCorner, { passive: true });
  addEventListener('resize', placeCorner);
  placeCorner();

  document.querySelectorAll('[data-play]').forEach((button) => {
    button.dataset.label = button.textContent;
    button.addEventListener('click', () => {
      if (!audio()) return;
      const same = playing === button;
      stop();
      if (same) return;
      setMusic(false);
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
    setMusic(false);
    song.lastNote.forEach((pitch, i) => note(pitch, i * 0.05, 1.8, ctx.destination, pitch < 55 ? PIANO : BELLS));
    document.querySelector('[data-ending]').textContent = 'That sounded good. Let’s connect.';
  });

  // The cable draws itself as the page scrolls, and the plane flies along its own piece of it.
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const cables = [...document.querySelectorAll('.thread')].map((path) => ({
    path, from: Number(path.dataset.from), to: Number(path.dataset.to), shown: null
  }));
  const plane = document.getElementById('plane'), flight = document.getElementById('flight');
  const distance = flight.getTotalLength();
  let frame;

  function fly(t) {
    const here = flight.getPointAtLength(t * distance);
    const a = flight.getPointAtLength(Math.max(0, t * distance - 4));
    const b = flight.getPointAtLength(Math.min(distance, t * distance + 4));
    const tilt = Math.max(-28, Math.min(28, Math.atan2(b.y - a.y, b.x - a.x) * 28)) * Math.min(1, t * 12, (1 - t) * 12);
    plane.setAttribute('transform', `translate(${here.x} ${here.y - 12}) rotate(${tilt})`);
  }
  function draw() {
    frame = 0;
    let moving = false;
    cables.forEach((cable) => {
      const box = cable.path.ownerSVGElement.parentNode.getBoundingClientRect();
      const seen = (innerHeight * 0.8 - box.top) / box.height;
      const goal = still.matches ? 1 : Math.max(0, Math.min(1, (seen - cable.from) / (cable.to - cable.from)));
      const gap = cable.shown === null ? 0 : goal - cable.shown;
      const t = Math.abs(gap) < 0.002 || still.matches ? goal : cable.shown + gap * 0.14;
      if (t === cable.shown) return;
      if (t !== goal) moving = true;
      cable.shown = t;
      cable.path.style.strokeDasharray = t >= 1 ? 'none' : t + ' 2';
      cable.path.style.opacity = t > 0 ? 1 : 0;
      if (cable.path === flight) fly(t);
    });
    if (moving) queue();
  }
  function queue() { if (!frame) frame = requestAnimationFrame(draw); }
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  still.addEventListener('change', queue);
  draw();

  // Links within the page glide. Arriving from another page goes straight to the right section.
  addEventListener('load', () => setTimeout(() => document.documentElement.classList.add('glide'), 400));

  // Scenes only move while they are on the screen.
  const watcher = new IntersectionObserver((entries) => entries.forEach((entry) =>
    entry.target.classList.toggle('away', !entry.isIntersecting)));
  document.querySelectorAll('.scene, .strip, .clip').forEach((section) => watcher.observe(section));

  // The opening screen. The curtain parts, and the music starts if the visitor asked for it.
  const page = document.documentElement, curtain = document.getElementById('curtain');
  if (page.classList.contains('opening')) {
    const behind = [...document.body.children].filter((el) => el !== curtain && el.tagName !== 'SCRIPT');
    behind.forEach((el) => { el.inert = true; });
    curtain.focus();
    const enter = (loud) => {
      if (page.classList.contains('parting')) return;
      try { sessionStorage.setItem('seen', 'yes'); } catch (e) { /* Private windows may refuse. */ }
      if (loud) {
        setMusic(true);
        scrolledAt = performance.now() + 6000;
      }
      page.classList.add('parting');
      behind.forEach((el) => { el.inert = false; });
      const title = document.querySelector('h1');
      title.tabIndex = -1;
      title.style.outline = 'none';
      title.focus({ preventScroll: true });
      setTimeout(() => page.classList.remove('opening', 'parting'), still.matches ? 0 : 1150);
    };
    document.getElementById('start').addEventListener('click', () => enter(true));
    document.getElementById('quiet').addEventListener('click', () => enter(false));
    curtain.addEventListener('keydown', (event) => { if (event.key === 'Escape') enter(false); });
  }
})();
