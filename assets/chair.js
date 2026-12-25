// Me on my office chair at the end of the homepage. Scrolling turns the chair by 270 degrees: from the side, past my
// back while I work, and round until I face the visitor. The face and the upper body are my real photo. A photo has only
// one side, so the chair, the legs and the back of my head are built from simple solids. All of it is drawn with WebGL.
// Without WebGL, or with reduced motion, the page shows a still picture of the last position.

const INK = [0.17, 0.11, 0.32], RED = [0.89, 0.13, 0.25], STEEL = [0.72, 0.65, 0.93], WHITE = [1, 1, 1];
const SUIT = [0.29, 0.22, 0.51], SKIN = [0.92, 0.63, 0.44], HAIR = [0.08, 0.07, 0.08], GREEN = [0.09, 0.38, 0.29];
const PHOTO = 205; // The width of the photo on the chair.
const CHEST = 178; // How high above the floor the photo starts.
const FLOOR = 590; // How far down the drawing the floor is.
const SCALE = 1.08;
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

// ---------------------------------------------------------------- the chair and me

// Sizes are in the units of the drawing of the desk. The floor is 0 and I face the positive z direction.
function chairAndBody() {
  const mesh = { corners: [], cuts: [] };
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * 2 * Math.PI, foot = [Math.sin(a) * 72, 16, Math.cos(a) * 72];
    bar(mesh, [0, 28, 0], foot, 9, 7, INK);
    solid(mesh, [foot[0], 9, foot[2]], [9, 9, 9], INK, { columns: 12, rows: 8 });
  }
  bar(mesh, [0, 28, 0], [0, 88, 0], 9, 9, STEEL);
  solid(mesh, [0, 100, 0], [74, 15, 66], RED, { edge: 0.5 });
  bar(mesh, [0, 96, -50], [0, 160, -74], 9, 9, INK);
  solid(mesh, [0, 200, -72], [72, 76, 13], RED, { edge: 0.5 });
  solid(mesh, [0, 180, -8], [66, 76, 38], SUIT, { edge: 0.72 });
  bar(mesh, [0, 236, -4], [0, 274, -2], 23, 21, SKIN);
  for (const side of [-1, 1]) {
    // Shoulders and arms. In front they carry on where the photo ends.
    bar(mesh, [side * 42, 234, -10], [side * 74, 218, -4], 24, 22, SUIT);
    bar(mesh, [side * 74, 218, -4], [side * 86, 166, 18], 22, 20, SUIT);
    bar(mesh, [side * 86, 166, 18], [side * 58, 150, 82], 21, 16, SUIT);
    bar(mesh, [side * 58, 150, 82], [side * 46, 149, 92], 12, 12, SKIN);
    bar(mesh, [side * 28, 126, -8], [side * 34, 122, 84], 28, 23, INK);
    bar(mesh, [side * 34, 120, 86], [side * 35, 34, 90], 21, 16, INK);
    solid(mesh, [side * 35, 13, 104], [17, 13, 33], WHITE, { edge: 0.8 });
  }
  // The laptop on my knees
  solid(mesh, [0, 147, 76], [66, 4, 38], STEEL, { edge: 0.2 });
  bar(mesh, [-62, 149, 114], [62, 149, 114], 4, 4, INK);
  solid(mesh, [0, 189, 118], [66, 42, 4], STEEL, { edge: 0.2 });
  const shield = [[0, 214], [20, 207], [20, 190], [17, 179], [10, 170], [0, 164], [-10, 170], [-17, 179], [-20, 190], [-20, 207]];
  shield.slice(1, -1).forEach((point, i) => {
    for (const [x, y] of [shield[0], point, shield[i + 2]]) {
      mesh.corners.push(x, y, 123, 0, 0.3, 1, ...GREEN);
      mesh.cuts.push(1);
    }
  });
  bar(mesh, [-9, 189, 123], [-2, 181, 123], 2.6, 2.6, WHITE);
  bar(mesh, [-2, 181, 123], [10, 197, 123], 2.6, 2.6, WHITE);
  return mesh;
}

// The back and the sides of my head. The photo takes over before the face comes into view.
function head() {
  const mesh = { corners: [], cuts: [] };
  const grow = 0.98, put = ([x, y, z]) => [x * grow, 314 + y * grow, 2 + z * grow];
  const ball = (centre, radii, colour, options) => solid(mesh, put(centre), radii.map((v) => v * grow), colour, options);
  const fine = { columns: 72, rows: 54 };
  ball([0, 0, 0], [40, 52, 44], SKIN);
  for (const side of [-1, 1]) ball([side * 40, -2, 0], [6, 12, 8], SKIN);
  // The beard follows the jaw up to the ears.
  ball([0, -1.5, 0], [42, 54, 46], HAIR, { ...fine, cut: ([x, y, z]) => Math.min(z + 0.12, Math.abs(x) * 0.62 - 0.6 - y - (z > 0 ? 0 : 0.1)) });
  // Short hair at the back and sides, and longer hair swept up from the forehead.
  ball([0, 3, -2], [43, 53, 46], HAIR, { ...fine, cut: ([x, y, z]) => y - 0.08 - z * (z > 0 ? 0.42 : 0.64) - (1 - Math.abs(x)) * Math.max(0, z) * 0.12 });
  ball([-3, 36, 5], [40, 27, 40], HAIR);
  [[-26, 50], [-13, 57], [1, 61], [15, 60], [27, 53]].forEach(([x, top]) => {
    bar(mesh, put([x * 0.95, 34, 27]), put([x + 5, top, 17]), 11 * grow, 7 * grow, HAIR);
    bar(mesh, put([x + 3, top - 4, 14]), put([x * 0.8, 40, -24]), 9 * grow, 12 * grow, HAIR);
  });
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

// The photo is a flat card on the chair. It turns to the visitor ahead of the chair, as if I looked up first, so that it
// never looks thin.
const CARD_VERTEX = `attribute vec2 spot; uniform vec2 turn, tilt, scale, shift; varying vec2 place;
void main() {
  vec3 p = vec3(spot.x * turn.x, spot.y, -spot.x * turn.y) + vec3(0.0, 0.0, 34.0);
  place = vec2(spot.x / ${PHOTO}.0 + 0.5, 1.0 - (spot.y - ${CHEST}.0) / ${PHOTO}.0);
  p = vec3(p.x, p.y * tilt.x - p.z * tilt.y, p.y * tilt.y + p.z * tilt.x);
  gl_Position = vec4(p.xy * scale + shift, -p.z / 600.0, 1.0);
}`;
const CARD_FRAGMENT = `precision mediump float; uniform sampler2D photo; uniform float seen; varying vec2 place;
void main() { gl_FragColor = texture2D(photo, place) * seen; }`;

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
  const half = PHOTO / 2, [body, top] = [chairAndBody(), head()].map(({ corners, cuts }) =>
    ({ corners: load(corners), cuts: load(cuts), count: cuts.length }));
  const square = load([-half, CHEST, half, CHEST, -half, CHEST + PHOTO, half, CHEST + PHOTO]);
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
    const fit = Math.min(width / 800, height / 640), size = SCALE * fit;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const use = (program, turned) => {
      const angle = turned * Math.PI / 180, set = (name, x, y) => gl.uniform2f(gl.getUniformLocation(program, name), x, y);
      gl.useProgram(program);
      set('turn', Math.cos(angle), Math.sin(angle));
      set('tilt', Math.cos(0.12), Math.sin(0.12));
      set('scale', 2 * size / width, 2 * size / height);
      set('shift', 0, -(FLOOR - 320) * fit * 2 / height);
    };
    // The photo takes over quickly while the chair is side-on.
    const part = Math.min(1, Math.max(0, (79 - degrees) / 7)), seen = part * part * (3 - 2 * part);
    use(solids, degrees);
    gl.disable(gl.BLEND);
    for (const { corners, cuts, count } of seen < 1 ? [body, top] : [body]) {
      gl.depthRange(seen && count === top.count ? 0.06 : 0, 1); // The head goes behind the photo.
      ['position', 'normal', 'colour'].forEach((name, i) => read(solids, name, corners, 3, SIZE * 4, i * 12));
      read(solids, 'cut', cuts, 1);
      gl.drawArrays(gl.TRIANGLES, 0, count);
    }
    if (!seen) return;
    gl.depthRange(0, 1);
    use(card, 34 * (degrees / 90) ** 1.5);
    gl.uniform1f(gl.getUniformLocation(card, 'seen'), seen);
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
