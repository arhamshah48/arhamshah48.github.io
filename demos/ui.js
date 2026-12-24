// Small helpers shared by the demos. Text from logs, emails and databases is only ever added as text, never as HTML.
export const $ = (id) => document.getElementById(id);

export function el(tag, props = {}, ...children) {
  const node = document.createElementNS(props.svg ? 'http://www.w3.org/2000/svg' : 'http://www.w3.org/1999/xhtml', tag);
  for (const [key, value] of Object.entries(props)) {
    if (key === 'svg' || value === undefined || value === null || value === false) continue;
    if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else node.setAttribute(key, value === true ? '' : value);
  }
  node.append(...children.flat().filter((c) => c !== undefined && c !== null && c !== false));
  return node;
}

export function table(headings, rows, label) {
  return el('div', { class: 'scroll', tabindex: 0, role: 'region', 'aria-label': label },
    el('table', { class: 'grid' },
      el('thead', {}, el('tr', {}, headings.map((h) => el('th', { scope: 'col' }, h)))),
      el('tbody', {}, rows.map((row) => el('tr', {}, row.map((c) => el('td', {}, c)))))));
}

export const copy = async (button, text) => {
  const label = button.textContent;
  try { await navigator.clipboard.writeText(text); button.textContent = 'Copied'; }
  catch { button.textContent = 'Copying is blocked here'; }
  setTimeout(() => { button.textContent = label; }, 1800);
};

// Starts a worker, shows its progress and restarts it when a request runs for too long.
export function engine(url, status, { name, size }) {
  const waiting = new Map();
  let worker, next = 0, began, resolveReady;
  let ready = new Promise((r) => { resolveReady = r; });
  const say = (text, state) => { status.textContent = text; status.dataset.state = state; };

  function start() {
    began = performance.now();
    say(`Starting ${name} in your browser (about ${size} the first time)…`, 'busy');
    worker = new Worker(url, { type: 'module' });
    worker.onmessage = ({ data }) => {
      if (data.ready) {
        say(`${name} ${data.ready} is running in your browser. It started in ${((performance.now() - began) / 1000).toFixed(1)} seconds.`, 'on');
        resolveReady();
      } else if (data.failed) {
        fail(data.failed);
      } else {
        const job = waiting.get(data.id);
        if (!job) return;
        waiting.delete(data.id);
        clearTimeout(job.timer);
        if (data.error) job.reject(new Error(data.error)); else job.resolve(data.result);
      }
    };
    worker.onerror = () => fail('');
  }
  function fail(reason) {
    say(`${name} could not start here. Try a current version of Chrome, Edge, Firefox or Safari. ${reason}`, 'off');
  }
  function ask(message, seconds = 20) {
    return ready.then(() => new Promise((resolve, reject) => {
      const id = ++next;
      const timer = setTimeout(() => {
        waiting.forEach((job) => { clearTimeout(job.timer); job.reject(new Error(`That ran for more than ${seconds} seconds, so it was stopped. Does it contain an endless loop?`)); });
        waiting.clear();
        worker.terminate();
        ready = new Promise((r) => { resolveReady = r; });
        start();
      }, seconds * 1000);
      waiting.set(id, { resolve, reject, timer });
      worker.postMessage({ ...message, id });
    }));
  }
  // People who asked their browser to save data choose when to download.
  if (navigator.connection && navigator.connection.saveData) {
    say(`This demo downloads about ${size}. `, 'idle');
    status.append(el('button', { type: 'button', onclick: start }, `Start ${name}`));
  } else start();
  return ask;
}
export const python = (status) => {
  const ask = engine(new URL('./python-worker.js', import.meta.url), status, { name: 'Python', size: '6 MB' });
  return (module, name, args, seconds) => ask({ module, name, args }, seconds);
};
