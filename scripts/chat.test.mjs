import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

function load(modulePath, modules) {
  const exports = {};
  const source = readFileSync(new URL('../src/' + modulePath, import.meta.url), 'utf8');
  vm.runInNewContext(ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText, { exports, AbortController, require: name => modules[name] });
  return exports;
}

function database(responses) {
  const calls = [];
  const supabase = {
    from(table) {
      const entry = { table, methods: [] };
      calls.push(entry);
      const result = responses.shift();
      assert.ok(result, 'unexpected query on ' + table);
      const query = new Proxy({}, { get(_, method) {
        if (method === 'then') return (resolve, reject) => Promise.resolve(result).then(resolve, reject);
        return (...args) => { entry.methods.push([method, ...args]); return query; };
      } });
      return query;
    },
  };
  return { calls, supabase };
}

test('two clicks share one lookup and create one pair of memberships', async () => {
  const db = database([{ data: null }, { data: { id: 'new' } }, { error: null }]);
  const { openDirectChat } = load('lib/directChat.ts', { '@/integrations/supabase/client': db });
  const one = openDirectChat('a', 'b');
  assert.equal(one, openDirectChat('a', 'b'));
  assert.equal(await one, 'new');
  assert.deepEqual(db.calls.map(call => call.table), ['chat_rooms', 'chat_rooms', 'chat_participants']);
  assert.deepEqual(JSON.parse(JSON.stringify(db.calls[2].methods[0][1])), [
    { room_id: 'new', user_id: 'a' }, { room_id: 'new', user_id: 'b' },
  ]);
});

test('direct chat never creates after a failed lookup or opens an ambiguous room', async () => {
  const chat = (...ids) => ({ data: { id: 'existing', chat_participants: ids.map(user_id => ({ user_id })) } });
  const db = database([{ error: new Error('offline') }, chat('a', 'b', 'c'), chat('a', 'b')]);
  const { openDirectChat } = load('lib/directChat.ts', { '@/integrations/supabase/client': db });
  await assert.rejects(openDirectChat('a', 'a'));
  await assert.rejects(openDirectChat('a', 'b'), /offline/);
  await assert.rejects(openDirectChat('a', 'b'), /verify/);
  assert.equal(await openDirectChat('a', 'b'), 'existing');
  assert.ok(db.calls.every(call => call.methods[0][0] === 'select'));
  assert.equal(db.calls.length, 3);
});

test('room history, insert response and realtime echo merge, stale events stop on teardown', async () => {
  let finish;
  const delayed = new Promise(resolve => { finish = resolve; });
  const row = id => ({ id, room_id: 'room', created_at: '2026-01-01T00:00:00Z', sender_id: 'a', content: id });
  const db = database([{ data: row('b') }, { data: row('b') }, { data: row('c') }, delayed]);
  let receive, cleanup, stateIndex, installed;
  const state = [];
  const channel = {
    on(_, filter, fn) {
      assert.equal(filter.filter, 'room_id=eq.room');
      receive = fn;
      return channel;
    },
    subscribe() { return channel; },
  };
  db.supabase.channel = () => channel;
  db.supabase.removeChannel = () => {};
  const { useRoomMessages } = load('hooks/useRoomMessages.ts', {
    '@/integrations/supabase/client': db,
    '@tanstack/react-query': { useInfiniteQuery: () => ({ data: { pages: [{ messages: [row('b'), row('a')] }] } }) },
    sonner: { toast: { error: assert.fail } },
    react: {
      useEffect(fn) { if (!installed) { cleanup = fn(); installed = true; } },
      useMemo: fn => fn(),
      useState(initial) {
        const n = stateIndex++;
        if (!(n in state)) state[n] = typeof initial === 'function' ? initial() : initial;
        return [state[n], value => { state[n] = typeof value === 'function' ? value(state[n]) : value; }];
      },
    },
  });
  const render = () => { stateIndex = 0; return useRoomMessages({ id: 'room', type: 'direct' }, 'a'); };
  assert.equal(await render().sendMessage('b'), true);
  await receive({ new: row('b') });
  await receive({ new: { ...row('ignored'), room_id: 'elsewhere' } });
  await receive({ new: row('c') });
  const pending = receive({ new: row('late') });
  cleanup();
  finish({ data: row('late') });
  await pending;
  assert.deepEqual(Array.from(render().messages, message => message.id), ['a', 'b', 'c']);
  assert.equal(db.calls.length, 4);
});
