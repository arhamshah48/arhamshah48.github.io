// Runs the practice scan comparison in Python, only when a visitor asks for it.
import { python, table, el } from '../demos/ui.js';
const button = document.getElementById('py-go'), status = document.getElementById('py-status'), out = document.getElementById('py-out');
let run;
button.addEventListener('click', async () => {
  button.disabled = true;
  status.hidden = false;
  run = run || python(status);
  try {
    const r = await run('scan_consolidator', 'practice_run', {});
    out.replaceChildren(el('pre', {}, r.text), el('details', {}, el('summary', {}, 'See the verdict for every address'),
      table(['Address', 'Owner', 'Looked open', 'Verdict'], r.rows.map((x) => [x.address, x.owner, x.open.join(', ') || 'none', x.verdict]), 'Verdict for every address')));
  } catch (error) { out.replaceChildren(el('p', {}, error.message)); }
  button.disabled = false;
});
