// Runs a real PostgreSQL database away from the page. The app, people and tickets are fictional.
import { PGlite } from './vendor/pglite/index.js';

const AVA = '00000000-0000-4000-8000-0000000000a1', BEN = '00000000-0000-4000-8000-0000000000b2';
const PEOPLE = { visitor: ['anon', ''], ava: ['authenticated', AVA], ben: ['authenticated', BEN] };

const SETUP = `
drop schema if exists evil cascade;
drop table if exists tickets cascade;
create table tickets (id int primary key, user_id uuid not null, problem text not null, private_note text, urgent boolean default false);
insert into tickets values
  (1, '${AVA}', 'Laptop will not start', 'I spilled coffee on it'),
  (2, '${AVA}', 'Forgot my password', 'It was my cat''s name'),
  (3, '${BEN}', 'Clicked a strange link', 'I typed my password too'),
  (4, '${BEN}', 'New phone needed', 'The old one fell in a lake');
grant select, insert, update, delete on tickets to anon, authenticated;`;

const TESTS = [
  ['visitor', 'Read everyone’s tickets', 'select * from tickets', false],
  ['visitor', 'Add a ticket', `insert into tickets values (9, '${AVA}', 'Spam', 'Buy now')`, false],
  ['visitor', 'Change a ticket', "update tickets set private_note = 'hacked' where id = 3", false],
  ['visitor', 'Delete every ticket', 'delete from tickets', false],
  ['ava', 'Read their own tickets', 'select * from tickets where user_id = auth.uid()', true],
  ['ava', 'Read Ben’s tickets', `select * from tickets where user_id = '${BEN}'`, false],
  ['ava', 'Add their own ticket', "insert into tickets values (9, auth.uid(), 'Screen flickers', 'Only on Mondays')", true],
  ['ava', 'Add a ticket in Ben’s name', `insert into tickets values (9, '${BEN}', 'Reset my password', 'Send it to Ava')`, false],
  ['ava', 'Change their own ticket', "update tickets set private_note = 'It dried out' where id = 1", true],
  ['ava', 'Change Ben’s ticket', "update tickets set private_note = 'hacked' where id = 3", false],
  ['ava', 'Hand their ticket to Ben', `update tickets set user_id = '${BEN}' where id = 1`, false],
  ['ava', 'Delete their own ticket', 'delete from tickets where id = 1', true],
  ['ava', 'Delete Ben’s ticket', 'delete from tickets where id = 3', false]
];

let db;
const ready = (async () => {
  db = await PGlite.create();
  await db.exec(`create role anon; create role authenticated; create schema auth;
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth to anon, authenticated;`);
  await db.exec(SETUP);
  const { rows } = await db.query('show server_version');
  postMessage({ ready: rows[0].server_version.split(' ')[0] });
})();
ready.catch((error) => postMessage({ failed: String(error.message || error) }));

// Runs one statement as one person, then undoes it.
async function as(who, sql) {
  const [role, id] = PEOPLE[who];
  await db.exec('begin');
  try {
    await db.query("select set_config('request.jwt.claim.sub', $1, true)", [id]);
    await db.exec(`set local role ${role}`);
    const r = await db.query(sql);
    return { columns: r.fields.map((f) => f.name), rows: r.rows.map((row) => r.fields.map((f) => String(row[f.name] ?? ''))), count: r.fields.length ? r.rows.length : r.affectedRows || 0 };
  } catch (error) {
    return { error: error.message };
  } finally {
    await db.exec('rollback; reset role;');
  }
}

const ACTIONS = {
  // Rebuilds the table, applies the chosen protection and runs all the checks.
  async audit({ rules }) {
    await db.exec(SETUP);
    if (rules.trim()) {
      try { await db.exec(rules); } catch (error) { await db.exec('rollback; reset role;'); await db.exec(SETUP); throw error; }
    }
    const results = [];
    for (const [who, name, sql, wanted] of TESTS) {
      const r = await as(who, sql);
      results.push({ who, name, sql, wanted, worked: !r.error && r.count > 0, detail: r.error || `${r.count} row${r.count === 1 ? '' : 's'}` });
    }
    return results;
  },
  query: ({ who, sql }) => as(who, sql),
  // An employee tricks a trusted function into using their own version of is_manager().
  async hijack({ fixed }) {
    await db.exec(SETUP + `
      drop function if exists mark_urgent(int); drop function if exists is_manager(uuid);
      create function is_manager(who uuid) returns boolean language sql as $$ select false $$;
      create function mark_urgent(ticket int) returns text language plpgsql security definer ${fixed ? 'set search_path = public, pg_catalog ' : ''}as $$
      begin
        if not is_manager(auth.uid()) then raise exception 'Only managers can mark a ticket urgent'; end if;
        update public.tickets set urgent = true where id = ticket;
        return 'Marked urgent';
      end $$;
      grant execute on all functions in schema public to authenticated;`);
    const { rows } = await db.query('select current_database() as name');
    await db.exec(`grant create on database "${rows[0].name}" to authenticated; begin; set local role authenticated; select set_config('request.jwt.claim.sub', '${AVA}', true);`);
    try {
      await db.exec('create schema evil; create function evil.is_manager(who uuid) returns boolean language sql as $$ select true $$; set local search_path = evil, public;');
      const r = await db.query('select mark_urgent(1) as answer');
      return { worked: true, answer: r.rows[0].answer };
    } catch (error) {
      return { worked: false, answer: error.message };
    } finally { await db.exec('rollback; reset role;'); }
  }
};

let line = Promise.resolve();
onmessage = ({ data }) => {
  // One request at a time, because they share a database.
  line = line.then(async () => {
    try { await ready; postMessage({ id: data.id, result: await ACTIONS[data.action](data) }); }
    catch (error) { postMessage({ id: data.id, error: String(error.message || error) }); }
  });
};
