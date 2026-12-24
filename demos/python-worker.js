// Runs Python away from the page, so the page never freezes. Everything loads from this website.
import { loadPyodide } from './vendor/pyodide/pyodide.mjs';

const FILES = ['threat_hunter.py', 'email_forensics.py', 'scan_consolidator.py'];
let call;

const ready = (async () => {
  const python = await loadPyodide({ indexURL: new URL('./vendor/pyodide/', import.meta.url).href });
  for (const name of FILES) {
    const reply = await fetch(new URL('../python/' + name, import.meta.url));
    if (!reply.ok) throw new Error('Could not load ' + name);
    python.FS.writeFile(name, await reply.text());
  }
  python.runPython(`
import importlib, json, sys
sys.path.insert(0, ".")
def call(module, name, payload):
    result = getattr(importlib.import_module(module), name)(**json.loads(payload))
    return json.dumps(result, default=str)
`);
  call = python.globals.get('call');
  // Nothing needs the network from here on, so it is switched off.
  for (const name of ['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'importScripts']) {
    try { self[name] = undefined; } catch (e) { /* Some browsers keep these fixed. */ }
  }
  postMessage({ ready: python.runPython('sys.version.split()[0]') });
})();
ready.catch((error) => postMessage({ failed: String(error.message || error) }));

onmessage = async ({ data }) => {
  try {
    await ready;
    postMessage({ id: data.id, result: JSON.parse(call(data.module, data.name, JSON.stringify(data.args || {}))) });
  } catch (error) {
    const lines = String(error.message || error).trim().split('\n');
    const place = lines.filter((l) => l.includes('my_rule.py')).pop();
    const line = place && /line (\d+)/.exec(place);
    postMessage({ id: data.id, error: lines.pop().replace(/^(ValueError|RuntimeError): /, '') + (line ? ` (line ${line[1]})` : '') });
  }
};
