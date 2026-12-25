// My office chair at the end of the homepage. Scrolling turns it by 270 degrees: from the side, past its high back, and
// round until I face the visitor. The chair is built from simple solids and drawn with WebGL, and I am the real photo.
// Without WebGL, or with reduced motion, the page shows a still picture of the last position.

const RED = [0.89, 0.13, 0.25], DARK = [0.7, 0.07, 0.18], INK = [0.17, 0.11, 0.32], STEEL = [0.72, 0.65, 0.93];
const PHOTO = 316; // The width of the photo in the chair.
const DESK = 470; // How far down the drawing the desk top is.
const SIZE = 9; // Numbers for each corner: position, normal and colour. The cut is a separate list.

// ---------------------------------------------------------------- the solids

// A ball stretched to the given radii. A low `edge` makes it boxy. `cut` keeps only the part where it is above zero.
function solid(mesh, centre, radii, colour, { edge = 1, cut = () => 1, columns = 32, rows = 22 } = {}) {
  const bend = (v, power) => Math.sign(v) * Math.abs(v) ** power;
  const corner = (i, j) => {
    const a = (i / columns) * 2 * Math.PI, b = (j / rows - 0.5) * Math.PI;
    const way = [Math.cos(b) * Math.sin(a), Math.sin(b), Math.cos(b) * Math.cos(a)];
    const round = [bend(Math.cos(b), edge) * bend(Math.sin(a), edge), bend(Math.sin(b), edge), bend(Math.cos(b), edge) * bend(Math.cos(a), edge)];
    const normal = way.map((v, k) => bend(v, 2 - edge) / radii[k]);
    const length = Math.hypot(...normal) || 1;
    mesh.corners.push(...round.map((v, k) => centre[k] + v * radii[k]), ...normal.map((v) => v / length), ...colour);
    mesh.cuts.push(cut(way));
  };
  for (let i = 0; i < columns; i += 1) {
    for (let j = 0; j < rows; j += 1) {
      corner(i, j); corner(i + 1, j); corner(i + 1, j + 1);
      corner(i, j); corner(i + 1, j + 1); corner(i, j + 1);
    }
  }
}

// A rounded bar between two points, such as an arm or a chair leg.
function bar(mesh, from, to, wide, narrow, colour) {
  const along = to.map((v, k) => v - from[k]), length = Math.hypot(...along), up = along.map((v) => v / length);
  const helper = Math.abs(up[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  const cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
  const raw = cross(up, helper), size = Math.hypot(...raw), side = raw.map((v) => v / size), front = cross(up, side);
  const rings = [];
  for (let j = 0; j <= 6; j += 1) rings.push([0, wide, (j / 6 - 1) * Math.PI / 2]);
  for (let j = 0; j <= 6; j += 1) rings.push([length, narrow, (j / 6) * Math.PI / 2]);
  const corner = ([start, radius, tilt], i) => {
    const a = (i / 18) * 2 * Math.PI;
    const normal = up.map((v, k) => v * Math.sin(tilt) + (side[k] * Math.cos(a) + front[k] * Math.sin(a)) * Math.cos(tilt));
    mesh.corners.push(...normal.map((v, k) => from[k] + up[k] * start + v * radius), ...normal, ...colour);
    mesh.cuts.push(1);
  };
  for (let r = 0; r + 1 < rings.length; r += 1) {
    for (let i = 0; i < 18; i += 1) {
      corner(rings[r], i); corner(rings[r], i + 1); corner(rings[r + 1], i + 1);
      corner(rings[r], i); corner(rings[r + 1], i + 1); corner(rings[r + 1], i);
    }
  }
}

// ---------------------------------------------------------------- the chair

// Sizes are in the units of the drawing of the desk. The desk top is at 0 and the seat faces the positive z direction.
// The back is taller than I am and the wings are deep, so the chair hides me until it has turned far enough.
function chair() {
  const mesh = { corners: [], cuts: [] };
  solid(mesh, [0, 165, -62], [156, 196, 30], RED, { edge: 0.42, columns: 48, rows: 36 });
  for (const side of [-1, 1]) {
    solid(mesh, [side * 146, 205, -8], [24, 128, 78], RED, { edge: 0.55, columns: 48, rows: 36 });
    solid(mesh, [side * 152, 26, 24], [28, 40, 104], DARK, { edge: 0.5, columns: 48, rows: 30 });
    // Seams and buttons on the back
    bar(mesh, [side * 52, 40, -91], [side * 52, 300, -91], 3, 3, DARK);
    for (const y of [90, 170, 250]) solid(mesh, [side * 100, y, -90], [8, 8, 6], DARK, { columns: 16, rows: 10 });
  }
  for (const y of [90, 170, 250]) solid(mesh, [0, y, -91], [8, 8, 6], DARK, { columns: 16, rows: 10 });
  bar(mesh, [0, -90, -84], [0, 30, -92], 16, 14, INK);
  bar(mesh, [0, -90, 0], [0, -20, 0], 18, 18, STEEL);
  return mesh;
}

// ---------------------------------------------------------------- drawing

const VERTEX = `attribute vec3 position, normal, colour; attribute float cut;
uniform vec2 turn, tilt, scale, shift; varying vec3 paint, facing; varying float keep;
vec3 view(vec3 p) {
  vec3 q = vec3(p.x * turn.x + p.z * turn.y, p.y, p.z * turn.x - p.x * turn.y);
  return vec3(q.x, q.y * tilt.x - q.z * tilt.y, q.y * tilt.y + q.z * tilt.x);
}
void main() {
  vec3 p = view(position); paint = colour; facing = view(normal); keep = cut;
  gl_Position = vec4(p.xy * scale + shift, -p.z / 600.0, 1.0);
}`;
const FRAGMENT = `precision mediump float; varying vec3 paint, facing; varying float keep;
void main() {
  if (keep < 0.0) discard;
  float light = dot(normalize(facing), normalize(vec3(-0.45, 0.6, 0.75)));
  gl_FragColor = vec4(paint * mix(0.74, 1.0, smoothstep(0.1, 0.26, light)), 1.0);
}`;

// The photo is a flat card in the chair. It turns to the visitor a little ahead of the chair, so that it never looks thin.
const CARD_VERTEX = `attribute vec2 spot; uniform vec2 turn, tilt, scale, shift; varying vec2 place;
void main() {
  vec3 p = vec3(spot.x * turn.x, spot.y, -spot.x * turn.y) + vec3(turn.y, 0.0, turn.x) * 6.0;
  place = vec2(spot.x / ${PHOTO}.0 + 0.5, 1.0 - (spot.y + 14.0) / ${PHOTO}.0);
  p = vec3(p.x, p.y * tilt.x - p.z * tilt.y, p.y * tilt.y + p.z * tilt.x);
  gl_Position = vec4(p.xy * scale + shift, -p.z / 600.0, 1.0);
}`;
const CARD_FRAGMENT = `precision mediump float; uniform sampler2D photo; varying vec2 place;
void main() { gl_FragColor = texture2D(photo, place); }`;

function build(gl, vertex, fragment) {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  return gl.getProgramParameter(program, gl.LINK_STATUS) ? program : null;
}

function painter(canvas, photo) {
  const gl = canvas.getContext('webgl', { antialias: true, alpha: true });
  const solids = gl && build(gl, VERTEX, FRAGMENT), card = gl && build(gl, CARD_VERTEX, CARD_FRAGMENT);
  if (!solids || !card) return null;
  gl.enable(gl.DEPTH_TEST);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  const load = (list) => {
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(list), gl.STATIC_DRAW);
    return buffer;
  };
  const mesh = chair(), corners = load(mesh.corners), cuts = load(mesh.cuts), half = PHOTO / 2;
  const square = load([-half, -14, half, -14, -half, PHOTO - 14, half, PHOTO - 14]);
  const read = (program, name, buffer, size, step = 0, from = 0) => {
    const place = gl.getAttribLocation(program, name);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.enableVertexAttribArray(place);
    gl.vertexAttribPointer(place, size, gl.FLOAT, false, step, from);
  };

  // A square with a side of 1024 can have smaller copies, which keep the photo smooth on small screens.
  const copy = document.createElement('canvas');
  copy.width = 1024;
  copy.height = 1024;
  copy.getContext('2d').drawImage(photo, 0, 0, 1024, 1024);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, copy);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);

  return (degrees) => {
    // The same fit as the drawing of the desk around it: 800 by 640, centred.
    const { clientWidth: width, clientHeight: height } = canvas, sharp = Math.min(devicePixelRatio, 2);
    if (canvas.width !== Math.round(width * sharp)) canvas.width = Math.round(width * sharp);
    if (canvas.height !== Math.round(height * sharp)) canvas.height = Math.round(height * sharp);
    const size = Math.min(width / 800, height / 640);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const use = (program, turned) => {
      const angle = turned * Math.PI / 180, set = (name, x, y) => gl.uniform2f(gl.getUniformLocation(program, name), x, y);
      gl.useProgram(program);
      set('turn', Math.cos(angle), Math.sin(angle));
      set('tilt', Math.cos(0.1), Math.sin(0.1));
      set('scale', 2 * size / width, 2 * size / height);
      set('shift', 0, -(DESK - 320) * size * 2 / height);
    };
    use(solids, degrees);
    ['position', 'normal', 'colour'].forEach((name, i) => read(solids, name, corners, 3, SIZE * 4, i * 12));
    read(solids, 'cut', cuts, 1);
    gl.disable(gl.BLEND);
    gl.drawArrays(gl.TRIANGLES, 0, mesh.cuts.length);
    if (degrees >= 90) return;
    use(card, 90 * (degrees / 90) ** 2);
    read(card, 'spot', square, 2);
    gl.enable(gl.BLEND);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
}

// ---------------------------------------------------------------- scrolling

// How far the chair still has to turn, in degrees. The first quarter happens while the section comes in, the rest while
// it holds still. Where it can't hold still, the whole turn happens on the way in.
export function degreesLeft(top, extra, screen) {
  const part = (v) => Math.min(1, Math.max(0, v));
  if (extra < 40) return 270 * part((top - screen * 0.1) / (screen * 0.8));
  return top > 0 ? 180 + 90 * part(top / screen) : 180 * (1 - part(-top / (extra * 0.92)));
}

async function start() {
  const section = document.getElementById('contact'), desk = section.querySelector('.desk'), canvas = desk.querySelector('canvas');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const photo = new Image();
  photo.src = new URL('arham-shah.webp', import.meta.url).href;
  await photo.decode();
  const draw = painter(canvas, photo);
  if (!draw) return;
  desk.classList.add('live');
  section.classList.add('turns');
  let shown = null, waiting = 0;

  function step() {
    waiting = 0;
    const { top, bottom, height } = section.getBoundingClientRect();
    if (bottom < 0 || top > innerHeight) { shown = null; return; }
    const wanted = degreesLeft(top, height - innerHeight, innerHeight);
    // The chair follows the scroll with a little weight.
    shown = shown === null ? wanted : shown + (wanted - shown) * 0.2;
    if (Math.abs(wanted - shown) < 0.1) shown = wanted;
    draw(shown);
    desk.dataset.left = Math.round(shown);
    if (shown !== wanted) queue();
  }
  function queue() { if (!waiting) waiting = requestAnimationFrame(step); }
  document.addEventListener('scroll', queue, { capture: true, passive: true });
  addEventListener('resize', queue);
  canvas.addEventListener('webglcontextlost', () => desk.classList.remove('live'));
  queue();
}
if (globalThis.document) start().catch(() => {}); // The still picture stays.
