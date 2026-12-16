import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { frame, item } from '../src/Envelope.ts';

type RecordedCall = { url: string; headers: Record<string, string>; body: any };

const loadBundle = (calls: RecordedCall[], status = 200) => {
    const code = readFileSync(new URL('../dist/laradumps.min.js', import.meta.url), 'utf8');
    const context: Record<string, any> = {
        console,
        Date,
        Error,
        Math,
        Object,
        Array,
        String,
        Number,
        Boolean,
        JSON,
        Promise,
        Uint8Array,
        URL,
        crypto: globalThis.crypto,
        setTimeout,
        clearTimeout,
        fetch: async (url: string, init: { headers: Record<string, string>; body: string }) => {
            calls.push({ url, headers: init.headers, body: JSON.parse(init.body) });
            return { status };
        },
    };
    context.globalThis = context;
    vm.runInNewContext(code, context);
    return context;
};

let originalFetch: typeof globalThis.fetch;

beforeEach(() => {
    originalFetch = globalThis.fetch;
});

afterEach(() => {
    globalThis.fetch = originalFetch;
});

test('Envelope builds v5 frame and patch items', () => {
    const f: any = frame(
        [
            item({
                id: 'id-1',
                request_id: 'trace-1',
                type: 'dump',
                ide_handle: { real_path: '/app/index.js', line: 12 },
                to_screen: { screen_name: 'home', new_window: false },
                with_label: { label: 'hello' },
                dump: { dump: 'world', variable_type: 'string' },
            }),
            item({ id: 'id-1', type: 'color', color: { color: 'green' } }),
            item({ id: 'id-1', type: 'label', with_label: { label: 'updated' } }),
            item({ id: 'id-1', type: 'screen', to_screen: { screen_name: 'custom', raise_in: 1, new_window: true } }),
        ],
        { application_path: '/app', workdir: '/var/www', wsl_config: '' }
    );

    assert.equal(f.v, 5);
    assert.equal(f.client, 'laradumps-js');
    assert.deepEqual(f.project, { path: '/app', workdir: '/var/www', separator: '/' });
    assert.equal(f.items.length, 4);

    assert.equal(f.items[0].id, 'id-1');
    assert.equal(f.items[0].type, 'dump');
    assert.equal(f.items[0].trace, 'trace-1');
    assert.deepEqual(f.items[0].src, { file: '/app/index.js', line: 12 });
    assert.deepEqual(f.items[0].ui, { label: 'hello' });

    assert.deepEqual(f.items[1], { id: 'id-1:color', type: 'patch', body: { ref: 'id-1', set: { color: 'green' } } });
    assert.deepEqual(f.items[2], { id: 'id-1:label', type: 'patch', body: { ref: 'id-1', set: { label: 'updated' } } });
    assert.deepEqual(f.items[3], {
        id: 'id-1:screen',
        type: 'patch',
        body: { ref: 'id-1', set: { screen: 'custom', raise: true, window: true } },
    });
});

test('Envelope sends the v5 short type names, with a kind for check', () => {
    const at = (payload: object) => item({ id: 'x', ...payload }) as { type: string; body: unknown };

    assert.equal(at({ type: 'time_track', time_track: { label: 'a' } }).type, 'time');
    const check = at({ type: 'validate', validate: { content: 'b' } });
    assert.equal(check.type, 'check');
    assert.deepEqual(check.body, { kind: 'contains', content: 'b' });
    assert.deepEqual(at({ type: 'json_validate', json_validate: {} }).body, { kind: 'json' });
    assert.equal(at({ type: 'dump', dump: 1 }).type, 'dump');
});

test('bundle sends v5 dump, json chaining, null, v5 table, tableV2 and token header', async () => {
    const calls: RecordedCall[] = [];
    const ctx = loadBundle(calls);

    ctx.CONFIG_LARADUMPS.token = 'secret-token';
    ctx.CONFIG_LARADUMPS.application_path = '/my/app';

    ctx.ds('hello').label('greeting').green();
    ctx.ds({ ok: true }).label('obj');
    ctx.ds(null);
    ctx.ds().table([{ name: 'Alice', age: 30 }, { name: 'Bob', role: 'admin' }], 'Users');
    ctx.ds().tableV2({ fast: '1ms', slow: '9ms' }, 'Benchmark');

    await new Promise((r) => setTimeout(r, 20));

    assert.equal(calls.length, 8);
    for (const call of calls) {
        assert.equal(call.url, 'http://127.0.0.1:9191/v5/ingest');
        assert.equal(call.headers['X-LaraDumps-Token'], 'secret-token');
        assert.equal(call.body.v, 5);
        assert.equal(call.body.client, 'laradumps-js');
        assert.deepEqual(call.body.project, { path: '/my/app', separator: '/' });
    }

    assert.equal(calls[0].body.items[0].type, 'dump');
    assert.equal(calls[1].body.items[0].type, 'patch');
    assert.deepEqual(calls[1].body.items[0].body.set, { label: 'greeting' });
    assert.equal(calls[2].body.items[0].type, 'patch');
    assert.deepEqual(calls[2].body.items[0].body.set, { color: 'green' });

    assert.equal(calls[3].body.items[0].type, 'json');
    assert.equal(calls[4].body.items[0].type, 'patch');
    assert.deepEqual(calls[4].body.items[0].body.set, { label: 'obj' });

    assert.equal(calls[5].body.items[0].type, 'dump');
    assert.equal(calls[5].body.items[0].body.dump, null);
    assert.equal(calls[5].body.items[0].body.variable_type, 'null');

    assert.equal(calls[6].body.items[0].type, 'table');
    assert.deepEqual(calls[6].body.items[0].body, {
        name: 'Users',
        columns: ['name', 'age', 'role'],
        rows: [
            ['Alice', 30, null],
            ['Bob', null, 'admin'],
        ],
    });
    assert.deepEqual(calls[6].body.items[0].ui, { label: 'Users' });

    assert.equal(calls[7].body.items[0].type, 'table');
    assert.deepEqual(calls[7].body.items[0].body, {
        name: 'Benchmark',
        columns: [],
        rows: [
            ['fast', '1ms'],
            ['slow', '9ms'],
        ],
    });
});

test('bundle falls back to v4 /api/dumps on 404', async () => {
    const calls: RecordedCall[] = [];
    const ctx = loadBundle(calls, 404);

    ctx.ds('legacy');
    await new Promise((r) => setTimeout(r, 20));
    ctx.ds('legacy-2');
    await new Promise((r) => setTimeout(r, 20));

    assert.equal(calls[0].url, 'http://127.0.0.1:9191/v5/ingest');
    assert.equal(calls[1].url, 'http://127.0.0.1:9191/api/dumps');
    assert.equal(calls[2].url, 'http://127.0.0.1:9191/api/dumps');
});

test('bundle never throws on values JSON cannot encode and keeps their content', async () => {
    const calls: RecordedCall[] = [];
    const ctx = loadBundle(calls);
    const circular: any = { name: 'root' };
    circular.self = circular;
    const shared = { id: 1 };

    assert.doesNotThrow(() => ctx.ds(circular));
    assert.doesNotThrow(() => ctx.ds(10n));
    assert.doesNotThrow(() => ctx.ds(new Map([['a', 1]])));
    assert.doesNotThrow(() => ctx.ds(new Error('boom')));
    assert.doesNotThrow(() => ctx.ds({ a: shared, b: shared }));
    assert.doesNotThrow(() => ctx.ds().table([{ big: 1n }], 'Big'));
    assert.doesNotThrow(() => ctx.ds(undefined));
    assert.doesNotThrow(() => ctx.ds(function namedFn() {}));

    await new Promise((r) => setTimeout(r, 20));

    const bodies = calls.map((call) => call.body.items[0].body);
    assert.deepEqual(JSON.parse(bodies[0].string), { name: 'root', self: '[Circular]' });
    assert.equal(bodies[1].dump, '10');
    assert.equal(bodies[1].variable_type, 'bigint');
    assert.deepEqual(JSON.parse(bodies[2].string), { a: 1 });
    assert.equal(JSON.parse(bodies[3].string).message, 'boom');
    assert.deepEqual(JSON.parse(bodies[4].string), { a: { id: 1 }, b: { id: 1 } });
    assert.deepEqual(bodies[5].rows, [['1n']]);
    assert.equal(bodies[6].dump, 'undefined');
    assert.equal(bodies[7].dump, '[Function namedFn]');
});

test('bundle keeps numeric and boolean strings as strings', async () => {
    const calls: RecordedCall[] = [];
    const ctx = loadBundle(calls);

    ctx.ds('123');
    ctx.ds('true');
    ctx.ds('{"a":1}');
    await new Promise((r) => setTimeout(r, 20));

    assert.deepEqual(calls.map((call) => call.body.items[0].type), ['dump', 'dump', 'json']);
    assert.equal(calls[0].body.items[0].body.variable_type, 'string');
});

test('bundle posts one request at a time so a patch never overtakes its dump', async () => {
    const order: string[] = [];
    let inFlight = 0;
    let maxInFlight = 0;
    const calls: RecordedCall[] = [];
    const ctx = loadBundle(calls);
    ctx.fetch = async (_url: string, init: { body: string }) => {
        inFlight++;
        maxInFlight = Math.max(maxInFlight, inFlight);
        const body = JSON.parse(init.body);
        await new Promise((r) => setTimeout(r, body.items[0].type === 'dump' ? 15 : 1));
        order.push(body.items[0].type);
        inFlight--;
        return { status: 200 };
    };

    ctx.ds('slow').label('l').red();
    await new Promise((r) => setTimeout(r, 80));

    assert.deepEqual(order, ['dump', 'patch', 'patch']);
    assert.equal(maxInFlight, 1);
});

test('bundle survives a failed request and keeps sending', async () => {
    const calls: RecordedCall[] = [];
    const ctx = loadBundle(calls);
    const errors: unknown[] = [];
    ctx.console = { ...console, error: (...args: unknown[]) => errors.push(args) };
    let first = true;
    const fetchOk = ctx.fetch;
    ctx.fetch = async (url: string, init: any) => {
        if (first) {
            first = false;
            throw new TypeError('fetch failed');
        }
        return fetchOk(url, init);
    };

    ctx.ds('lost');
    ctx.ds('kept');
    await new Promise((r) => setTimeout(r, 20));

    assert.equal(errors.length, 1);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].body.items[0].body.dump, 'kept');
});

test('src points at the caller, labels are cut to the contract limit', async () => {
    const calls: RecordedCall[] = [];
    const ctx = loadBundle(calls);

    ctx.ds('where').label('x'.repeat(500));
    await new Promise((r) => setTimeout(r, 20));

    assert.equal(calls[0].body.items[0].src.file, new URL(import.meta.url).pathname);
    assert.equal(calls[1].body.items[0].body.set.label.length, 400);
});

test('package entry imports in Node and exposes ds, dsq, configure', async () => {
    const calls: RecordedCall[] = [];
    globalThis.fetch = (async (url: string, init: any) => {
        calls.push({ url, headers: init.headers, body: JSON.parse(init.body) });
        return { status: 200 };
    }) as any;

    const mod = await import('laradumps-js');
    mod.configure({ port: 9292, token: 't' });
    mod.ds('from esm');
    assert.throws(() => mod.dsq('stop'));
    await new Promise((r) => setTimeout(r, 20));

    assert.equal(calls[0].url, 'http://127.0.0.1:9292/v5/ingest');
    assert.equal(calls[0].headers['X-LaraDumps-Token'], 't');
    assert.equal(calls[0].body.items[0].src.file, new URL(import.meta.url).pathname);
});
