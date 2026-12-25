import { $, el, table, engine } from './ui.js';

const ask = engine(new URL('./access-worker.js', import.meta.url), $('status'), { name: 'PostgreSQL', size: '6 MB' });
const WHO = { visitor: 'Visitor', ava: 'Ava' };
const OPTIONS = [
  { name: 'No protection', says: 'Row Level Security is off',
    sql: '-- Row Level Security is off, so the table is open to every role.\nalter table tickets disable row level security;',
    after: 'Anyone on the internet can read, change and delete every ticket, without an account.' },
  { name: 'Switched on, no policies', says: 'The door is locked, and nobody has a key',
    sql: '-- Security is on, but no policy says who may do what.\nalter table tickets enable row level security;',
    after: 'PostgreSQL refuses everyone, so strangers are kept out and the app is broken for its own employees. The danger is the next step. Under deadline pressure, the quick fix is often to switch security off or allow everything.' },
  { name: 'The quick fix', says: 'One policy that allows everything',
    sql: '-- "Just make it work." It does, for everyone.\nalter table tickets enable row level security;\ncreate policy quick_fix on tickets for all using (true) with check (true);',
    after: 'The dashboard now shows security switched on with a policy in place, and the data is wide open. This is why a review reads the policies and doesn’t stop at the switch.' },
  { name: 'Proper policies', says: 'Employees reach only their own tickets',
    sql: `-- One policy for each action, tied to the signed-in person.
alter table tickets enable row level security;
create policy read_own   on tickets for select to authenticated using (auth.uid() = user_id);
create policy add_own    on tickets for insert to authenticated with check (auth.uid() = user_id);
create policy change_own on tickets for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy delete_own on tickets for delete to authenticated using (auth.uid() = user_id);`,
    after: 'Employees can use their own tickets, and everyone else is refused. This is the pattern the team recommended.' }
];
let chosen = 0;

OPTIONS.forEach((o, i) => $('options').append(el('button', { type: 'button', 'aria-pressed': String(i === 0), onclick: () => choose(i) }, el('strong', {}, o.name), o.says)));
function choose(i) {
  chosen = i;
  [...$('options').children].forEach((b, n) => b.setAttribute('aria-pressed', String(n === i)));
  $('rules').value = OPTIONS[i].sql;
  return audit();
}

async function audit() {
  $('run').disabled = true;
  $('result').setAttribute('aria-busy', 'true');
  try {
    const checks = await ask({ action: 'audit', rules: $('rules').value });
    const good = checks.filter((c) => c.worked === c.wanted).length;
    const leaks = checks.filter((c) => c.worked && !c.wanted).length, broken = checks.filter((c) => !c.worked && c.wanted).length;
    const mine = OPTIONS[chosen] && $('rules').value === OPTIONS[chosen].sql;
    const level = leaks ? 'high' : broken ? 'care' : 'low';
    const parts = [leaks && `${leaks} thing${leaks > 1 ? 's' : ''} got through that should be refused`, broken && `${broken} thing${broken > 1 ? 's' : ''} employees need ${broken > 1 ? 'are' : 'is'} broken`].filter(Boolean);
    $('result').replaceChildren(
      el('div', { class: 'verdict ' + level }, el('h2', {}, `${good} of ${checks.length} checks passed`),
        el('p', {}, mine ? OPTIONS[chosen].after : parts.length ? parts.join(', and ') + '.' : 'Your policies work. Employees can use their own tickets, and everyone else is refused.')),
      table(['Check', 'Who', 'What they try', 'Should be', 'Database said'], checks.map((c) => [el('strong', { class: 'state ' + (c.worked === c.wanted ? 'ok' : 'risk') }, c.worked === c.wanted ? 'Pass' : 'Fail'), WHO[c.who], el('details', { class: 'mini' }, el('summary', {}, c.name), el('code', {}, c.sql)), c.wanted ? 'allowed' : 'refused',
        c.worked ? `allowed, ${c.detail}` : c.detail.startsWith('0 rows') ? 'refused, no rows' : `refused, ${c.detail}`]), 'Results of the checks'));
  } catch (error) { $('result').replaceChildren(el('p', { class: 'state risk' }, `PostgreSQL said: ${error.message}`)); }
  finally { $('run').disabled = false; $('result').removeAttribute('aria-busy'); }
}
$('run').addEventListener('click', audit);

$('ask').addEventListener('click', async () => {
  try {
    const r = await ask({ action: 'query', who: document.querySelector('[name=who]:checked').value, sql: $('sql').value });
    $('answer').replaceChildren(r.error ? el('p', { class: 'state risk' }, `PostgreSQL said: ${r.error}`)
      : r.rows.length ? table(r.columns, r.rows.slice(0, 50), 'Query result') : el('p', {}, r.columns.length ? 'The database returned no rows.' : `${r.count} row${r.count === 1 ? '' : 's'} changed, then undone.`));
  } catch (error) { $('answer').replaceChildren(el('p', {}, error.message)); }
});

async function trick(fixed) {
  try {
    const r = await ask({ action: 'hijack', fixed });
    $('urgent').replaceChildren(el('div', { class: 'verdict ' + (r.worked ? 'high' : 'low') }, el('h2', {}, r.worked ? 'The trick worked' : 'The trick failed'),
      el('p', {}, r.worked ? 'Ava’s own is_manager() ran inside the trusted function, and the database marked the ticket urgent.' : `The function now looks only in the schemas it names. PostgreSQL answered: “${r.answer}”.`)),
    ...(fixed ? [el('pre', {}, 'alter function mark_urgent(int) set search_path = public, pg_catalog;')] : []));
  } catch (error) { $('urgent').replaceChildren(el('p', {}, error.message)); }
}
$('trick').addEventListener('click', () => trick(false));
$('fix').addEventListener('click', () => trick(true));
choose(0);
