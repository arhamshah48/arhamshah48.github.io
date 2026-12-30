// The liquid glass of the classic view. Each sheet is a thick slab with rounded edges that bends what lies behind it, the
// coloured light on the table and the key. It is drawn once for each size of the window and then stays a picture, so that the
// page scrolls as fast as without it. Without WebGL, or for visitors who prefer less transparency, classic.css draws plain sheets.
(() => {
  const keypad = document.querySelector('.keypad');
  const plain = matchMedia('(prefers-reduced-transparency: reduce), (prefers-contrast: more), (forced-colors: active)');
  const SHEETS = '.facts, .say, .rows, .groups, .two, .tools', AROUND = 56, MOST = 2.4e6; // pixels
  const pictures = new Map(), slabs = new Map();
  let gl, light, uniforms, again, queue = Promise.resolve();

  const VERTEX = 'attribute vec2 a; void main() { gl_Position = vec4(a, 0., 1.); }';
  const FRAGMENT = `precision highp float;
uniform sampler2D table;
uniform vec2 size, texel;   // the sheet and one CSS pixel of the table's picture
uniform float scale, corner, band, around, frost;

vec3 look(vec2 p) { return texture2D(table, (p + around) * texel).rgb; }

void main() {
  vec2 p = vec2(gl_FragCoord.x, size.y * scale - gl_FragCoord.y) / scale;
  // The distance to the outline and the direction that leads out
  vec2 q = abs(p - size * .5) - size * .5 + corner, side = sign(p - size * .5);
  float outside = min(max(q.x, q.y), 0.) + length(max(q, 0.)) - corner, depth = -outside;
  vec2 away = q.x > 0. && q.y > 0. ? normalize(q) : q.x > q.y ? vec2(1., 0.) : vec2(0., 1.);
  away *= side;

  // The edge is round like a drop: steep at the outline, flat where the slab begins.
  float t = clamp(depth / band, 0., 1.), u = 1. - t;
  float high = pow(max(1. - u * u * u * u, 1e-4), .25);
  float steep = u * u * u / (high * high * high);
  vec3 up = normalize(vec3(away * min(steep, 6.), 1.));
  vec3 ray = refract(vec3(0., 0., -1.), up, 1. / 1.5);
  vec2 bend = ray.xy / -ray.z * band * (high + .55);

  // Red bends less than blue at the edge. The middle is slightly frosted, so that text stays easy to read.
  vec3 color = vec3(0.);
  float soft = mix(.6, frost, smoothstep(.55, 1., t)), turn = 0.;
  if (depth > band) {
    for (int i = 0; i < 8; i++) {
      turn += 2.39996;
      color += look(p + vec2(cos(turn), sin(turn)) * sqrt((float(i) + .5) / 8.) * soft);
    }
    color /= 8.;
  } else {
    for (int i = 0; i < 10; i++) {
      turn += 2.39996;
      vec2 at = p + vec2(cos(turn), sin(turn)) * sqrt((float(i) + .5) / 10.) * soft;
      color += vec3(look(at + bend * .93).r, look(at + bend).g, look(at + bend * 1.07).b);
    }
    color /= 10.;
  }

  // Clear at the edge, with a breath of white behind the text
  float across = dot(p / size, vec2(.5));
  color = mix(color, vec3(1.), smoothstep(.2, 1., t) * mix(.40, .26, across));

  // The light comes from the top left. It shines on the outline there, and leaves the glass at the bottom right.
  float to = dot(away, normalize(vec2(-.62, -.78)));
  float body = pow(u, 1.6);
  color *= mix(vec3(1.), vec3(.70, .75, .92), body * (.30 + .42 * smoothstep(.15, .8, abs(to))));
  color += body * .26 * smoothstep(.1, 1., -to) * vec3(.9, .95, 1.);
  float line = smoothstep(1.7, .5, abs(depth - .9));
  color = mix(color, vec3(1.), line * (.42 + .58 * pow(abs(to), 1.4)));

  float solid = clamp(depth * scale + .5, 0., 1.);
  gl_FragColor = vec4(clamp(color, 0., 1.) * solid, solid);
}`;

  function start() {
    light = document.createElement('canvas');
    gl = light.getContext('webgl', { premultipliedAlpha: true, antialias: false });
    if (!gl) return false;
    const program = gl.createProgram();
    for (const [type, text] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, text);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const corner = gl.getAttribLocation(program, 'a');
    gl.enableVertexAttribArray(corner);
    gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const [name, value] of [['MIN_FILTER', 'LINEAR'], ['MAG_FILTER', 'LINEAR'], ['WRAP_S', 'CLAMP_TO_EDGE'], ['WRAP_T', 'CLAMP_TO_EDGE']]) gl.texParameteri(gl.TEXTURE_2D, gl[`TEXTURE_${name}`], gl[value]);
    uniforms = (name) => gl.getUniformLocation(program, name);
    return true;
  }

  // The picture in the background of an element
  function picture(element, pseudo) {
    const [, url] = getComputedStyle(element, pseudo).backgroundImage.match(/url\("?([^")]+)/) || [];
    if (!url) return null;
    if (!pictures.has(url)) pictures.set(url, new Promise((done) => {
      const image = new Image();
      image.onload = () => done(image);
      image.onerror = () => done(null);
      image.src = url;
    }));
    return pictures.get(url);
  }

  // What lies behind a sheet: the table with its light, which fades at the top and at the bottom, then the key or the desk
  function behind(section, sheet, things, wave, scale) {
    const canvas = document.createElement('canvas'), pen = canvas.getContext('2d');
    const { width, height } = section.getBoundingClientRect(), style = getComputedStyle(section);
    canvas.width = Math.round((sheet.width + AROUND * 2) * scale);
    canvas.height = Math.round((sheet.height + AROUND * 2) * scale);
    pen.scale(scale, scale);
    pen.translate(AROUND - sheet.left, AROUND - sheet.top);
    const table = style.getPropertyValue('--table').trim();
    pen.fillStyle = table;
    pen.fillRect(-width, -height, width * 3, height * 3);
    if (wave) {
      const fit = Math.max(width / wave.width, height / wave.height), w = wave.width * fit, h = wave.height * fit;
      pen.save();
      if (style.getPropertyValue('--mirror').trim() === '-1') { pen.translate(width, 0); pen.scale(-1, 1); }
      pen.drawImage(wave, (width - w) / 2, (height - h) / 2, w, h);
      pen.restore();
      const fade = pen.createLinearGradient(0, 0, 0, height), stop = parseFloat(style.getPropertyValue('--fade')) / 100;
      const first = section.matches('.landing');
      fade.addColorStop(0, first ? `${table}00` : table);
      fade.addColorStop(stop, `${table}00`);
      fade.addColorStop(1 - stop, `${table}00`);
      fade.addColorStop(1, table);
      pen.fillStyle = fade;
      pen.fillRect(-width, -height, width * 3, height * 3);
    }
    for (const { image, left, top, width: w, height: h } of things) {
      const fit = Math.min(w / image.width, h / image.height);
      pen.drawImage(image, left + (w - image.width * fit) / 2, top + (h - image.height * fit) / 2, image.width * fit, image.height * fit);
    }
    return canvas;
  }

  async function draw(section) {
    const from = section.getBoundingClientRect();
    if (!from.width) return;
    const wave = await picture(section, '::before'), things = [];
    for (const element of section.querySelectorAll('.one, .board')) {
      const image = await picture(element), r = element.getBoundingClientRect(), s = section.getBoundingClientRect();
      if (image && r.width) things.push({ image, left: r.left - s.left, top: r.top - s.top, width: r.width, height: r.height });
    }
    const canvases = slabs.get(section) || [];
    let used = 0;
    for (const element of section.querySelectorAll(SHEETS)) {
      // classic.css gives the place of the sheet, which stands out as far on the left as on the right.
      const name = ['::before', '::after'].find((pseudo) => getComputedStyle(element, pseudo).content !== 'none');
      const place = name && getComputedStyle(element, name), width = parseFloat(place?.width), height = parseFloat(place?.height);
      if (!(width > 0 && height > 0) || place.position !== 'absolute') continue;
      const r = element.getBoundingClientRect(), s = section.getBoundingClientRect();
      const sheet = { width, height, left: r.left - s.left - (width - r.width) / 2, top: r.top - s.top - (height - r.height) / 2 };
      const scale = Math.min(devicePixelRatio, 3, Math.sqrt(MOST / (width * height)));
      // The bars of a phone's browser come and go, which changes the window, but not the sheets.
      const now = [width, height, sheet.left, sheet.top, s.width, s.height, scale].map((n) => n.toFixed(1)).join();
      if (canvases[used]?.drawn === now) { used++; continue; }
      const sharp = Math.min(scale, 1.6), table = behind(section, sheet, things, wave, sharp), style = getComputedStyle(section);
      const round = parseFloat(place.borderTopLeftRadius);
      light.width = Math.round(width * scale);
      light.height = Math.round(height * scale);
      gl.viewport(0, 0, light.width, light.height);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, table);
      gl.uniform2f(uniforms('size'), width, height);
      gl.uniform2f(uniforms('texel'), sharp / table.width, sharp / table.height);
      for (const [key, value] of [['scale', scale], ['corner', round], ['band', parseFloat(style.getPropertyValue('--band'))], ['around', AROUND], ['frost', parseFloat(style.getPropertyValue('--frost'))]]) gl.uniform1f(uniforms(key), value);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      const canvas = canvases[used] || section.appendChild(document.createElement('canvas'));
      canvases[used++] = canvas;
      canvas.className = 'slab';
      canvas.drawn = now;
      canvas.width = light.width;
      canvas.height = light.height;
      canvas.getContext('2d').drawImage(light, 0, 0);
      Object.assign(canvas.style, { left: `${sheet.left}px`, top: `${sheet.top}px`, width: `${width}px`, height: `${height}px`, borderRadius: `${round}px` });
    }
    canvases.splice(used).forEach((canvas) => canvas.remove());
    slabs.set(section, canvases);
    section.classList.toggle('glass', used > 0);
  }

  async function run() {
    const sections = [...keypad.querySelectorAll('.landing, .part')];
    if (document.documentElement.dataset.view !== 'classic') return;
    if (gl?.isContextLost()) gl = null;
    if (plain.matches || (!gl && !start())) { sections.forEach((section) => section.classList.remove('glass')); return; }
    const near = (section) => Math.abs(section.getBoundingClientRect().top);
    // The sheet on the screen comes first, the others once the keys have landed on the keyboard, see intro.js.
    for (const section of sections.sort((a, b) => near(a) - near(b))) {
      await draw(section);
      do await new Promise((next) => { setTimeout(next, 60); }); while (document.documentElement.classList.contains('intro') && scrollY < 9);
    }
    light.width = light.height = 1; // gives its memory back
  }
  const all = () => { queue = queue.then(run); };
  const soon = () => { clearTimeout(again); again = setTimeout(all, 120); };

  all();
  document.fonts.ready.then(all);
  addEventListener('viewchange', all);
  addEventListener('resize', soon);
  plain.addEventListener('change', all);
})();
