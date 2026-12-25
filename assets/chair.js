// Me on my office chair at the end of the homepage. Scrolling turns the chair by 270 degrees: from the side, past my
// back while I work, and round to face the visitor. The figure is built from simple solids and drawn with WebGL.
// Without WebGL, or with reduced motion, the page shows a still picture of the last position.

const INK = [0.17, 0.11, 0.32], SUIT = [0.36, 0.25, 0.68], SKIN = [0.8, 0.57, 0.42], HAIR = [0.1, 0.08, 0.1];
const WHITE = [1, 1, 1], RED = [0.89, 0.13, 0.25], STEEL = [0.72, 0.65, 0.93], CREASE = [0.28, 0.19, 0.56];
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

// ---------------------------------------------------------------- the figure

// The head, around its own centre. It is a little large for the body, as in the other drawings on the site.
function head(mesh) {
  const grow = 1.2, put = ([x, y, z]) => [x * grow, 330 + y * grow, 2 + z * grow];
  const ball = (centre, radii, colour, options) => solid(mesh, put(centre), radii.map((v) => v * grow), colour, options);
  const fine = { columns: 72, rows: 54 };
  ball([0, 0, 0], [43, 52, 44], SKIN);
  for (const side of [-1, 1]) {
    ball([side * 43, -2, 0], [7, 12, 8], SKIN);
    ball([side * 16, 5, 38], [6.4, 6.8, 5], WHITE);
    ball([side * 15.5, 5, 41], [4.2, 5, 4], HAIR);
    bar(mesh, put([side * 8, 19.5, 41]), put([side * 16, 22, 38.5]), 3.4, 3.4, HAIR);
    bar(mesh, put([side * 16, 22, 38.5]), put([side * 25, 18, 33.5]), 3.4, 2.4, HAIR);
    // The moustache
    bar(mesh, put([side * 2, -15.5, 44]), put([side * 14, -20, 39.5]), 3.6, 3, HAIR);
  }
  ball([0, -5, 44], [6.5, 8, 7], [0.75, 0.51, 0.37]);
  // The beard follows the jaw up to the ears and leaves the cheeks and the smile free.
  ball([0, -1.5, 0], [45, 54, 46], HAIR, { ...fine, cut: ([x, y, z]) => Math.min(z + 0.12, Math.abs(x) * 0.62 - 0.6 - y - (z > 0 ? 0 : 0.1)) });
  ball([0, -23.5, 38], [13, 6.5, 7], WHITE, { cut: ([, y]) => 0.3 - y });
  // Short hair at the back and sides, and longer hair swept up from the forehead.
  ball([0, 3, -2], [46, 53, 46], HAIR, { ...fine, cut: ([x, y, z]) => y - 0.08 - z * (z > 0 ? 0.42 : 0.64) - (1 - Math.abs(x)) * Math.max(0, z) * 0.12 });
  ball([-3, 36, 5], [40, 27, 40], HAIR);
  [[-26, 50], [-13, 57], [1, 61], [15, 60], [27, 53]].forEach(([x, top]) => {
    bar(mesh, put([x * 0.95, 34, 27]), put([x + 5, top, 17]), 11 * grow, 7 * grow, HAIR);
    bar(mesh, put([x + 3, top - 4, 14]), put([x * 0.8, 40, -24]), 9 * grow, 12 * grow, HAIR);
  });
}

// Sizes are in the units of the drawing of the desk. The floor is 0 and I face the positive z direction.
function chairAndMe() {
  const mesh = { corners: [], cuts: [] };
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * 2 * Math.PI, foot = [Math.sin(a) * 72, 16, Math.cos(a) * 72];
    bar(mesh, [0, 28, 0], foot, 9, 7, INK);
    solid(mesh, [foot[0], 9, foot[2]], [9, 9, 9], INK, { columns: 12, rows: 8 });
  }
  bar(mesh, [0, 28, 0], [0, 88, 0], 9, 9, STEEL);
  solid(mesh, [0, 100, 0], [70, 15, 66], RED, { edge: 0.5 });
  bar(mesh, [0, 96, -50], [0, 160, -74], 9, 9, INK);
  solid(mesh, [0, 206, -72], [60, 72, 13], RED, { edge: 0.5 });
  for (const side of [-1, 1]) {
    bar(mesh, [side * 26, 128, -8], [side * 30, 128, 74], 27, 22, INK);
    bar(mesh, [side * 30, 126, 76], [side * 31, 34, 82], 21, 16, INK);
    solid(mesh, [side * 31, 13, 96], [17, 13, 33], WHITE, { edge: 0.8 });
    // Lapels
    bar(mesh, [side * 25, 262, 23], [side * 3, 178, 39], 6, 4, CREASE);
  }
  solid(mesh, [0, 192, -4], [58, 80, 40], SUIT, { edge: 0.72 });
  solid(mesh, [0, 214, 2], [27, 56, 37.5], WHITE, { cut: ([x, y, z]) => (z > 0 ? 0.62 - Math.abs(x) + y * 0.55 : -1) });
  bar(mesh, [0, 258, -2], [0, 290, 2], 21, 20, SKIN);
  head(mesh);
  return mesh;
}

// Both arms rest in front of me. At the end of the turn one of them comes up for a hello.
function arms(hello) {
  const mesh = { corners: [], cuts: [] }, mix = (a, b) => a.map((v, k) => v + (b[k] - v) * hello);
  for (const side of [-1, 1]) {
    const shoulder = [side * 58, 236, 0], waves = side === 1;
    const elbow = waves ? mix([74, 172, 14], [98, 186, 16]) : [-74, 172, 14];
    const wrist = waves ? mix([46, 160, 68], [112, 262, 34]) : [-46, 160, 68];
    const hand = wrist.map((v, k) => v + (v - elbow[k]) * 0.2);
    bar(mesh, shoulder, elbow, 21, 17, SUIT);
    bar(mesh, elbow, wrist, 17, 14, SUIT);
    bar(mesh, wrist, hand, 11, 13, SKIN);
  }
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

function painter(canvas) {
  const gl = canvas.getContext('webgl', { antialias: true, alpha: true });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.enable(gl.DEPTH_TEST);
  const at = (name) => gl.getUniformLocation(program, name);
  const places = { turn: at('turn'), tilt: at('tilt'), scale: at('scale'), shift: at('shift') };
  const load = (buffer, list) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(list), gl.DYNAMIC_DRAW);
  };
  const part = () => ({ corners: gl.createBuffer(), cuts: gl.createBuffer(), count: 0 });
  const fill = (target, mesh) => {
    load(target.corners, mesh.corners);
    load(target.cuts, mesh.cuts);
    target.count = mesh.cuts.length;
  };
  const body = part(), limbs = part();
  fill(body, chairAndMe());

  return (angle, hello) => {
    // The same fit as the drawing of the desk behind it: 800 by 640, centred.
    const { clientWidth: width, clientHeight: height } = canvas, sharp = Math.min(devicePixelRatio, 2);
    if (canvas.width !== Math.round(width * sharp)) canvas.width = Math.round(width * sharp);
    if (canvas.height !== Math.round(height * sharp)) canvas.height = Math.round(height * sharp);
    const fit = Math.min(width / 800, height / 640), size = 1.08 * fit;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform2f(places.turn, Math.cos(angle), Math.sin(angle));
    gl.uniform2f(places.tilt, Math.cos(0.2), Math.sin(0.2));
    gl.uniform2f(places.scale, 2 * size / width, 2 * size / height);
    gl.uniform2f(places.shift, 0, -(590 - 320) * fit * 2 / height);
    fill(limbs, arms(hello));
    for (const { corners, cuts, count } of [body, limbs]) {
      gl.bindBuffer(gl.ARRAY_BUFFER, corners);
      ['position', 'normal', 'colour'].forEach((name, i) => {
        const place = gl.getAttribLocation(program, name);
        gl.enableVertexAttribArray(place);
        gl.vertexAttribPointer(place, 3, gl.FLOAT, false, SIZE * 4, i * 12);
      });
      gl.bindBuffer(gl.ARRAY_BUFFER, cuts);
      const place = gl.getAttribLocation(program, 'cut');
      gl.enableVertexAttribArray(place);
      gl.vertexAttribPointer(place, 1, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.TRIANGLES, 0, count);
    }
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

function start() {
  const section = document.getElementById('contact'), desk = section.querySelector('.desk'), canvas = desk.querySelector('canvas');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const draw = painter(canvas);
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
    const hello = Math.min(1, Math.max(0, 1 - shown / 45));
    draw(shown * Math.PI / 180, hello * hello * (3 - 2 * hello));
    desk.dataset.left = Math.round(shown);
    if (shown !== wanted) queue();
  }
  function queue() { if (!waiting) waiting = requestAnimationFrame(step); }
  document.addEventListener('scroll', queue, { capture: true, passive: true });
  addEventListener('resize', queue);
  canvas.addEventListener('webglcontextlost', () => desk.classList.remove('live'));
  queue();
}
if (globalThis.document) start();
