import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import vm from 'node:vm';
import { frame, item } from '../src/Envelope.ts';

type FrameShape = {
    v: number;
    client: string;
    project: Record<string, unknown>;
    items: Array<Record<string, any>>;
};

const loadContractFixture = (name: string): FrameShape =>
    JSON.parse(readFileSync(new URL(`../../app/src/shared/contract/fixtures/${name}.json`, import.meta.url), 'utf8'));

const loadBundle = (calls: FrameShape[]) => {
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
        fetch: async (_url: string, init: { body: string }) => {
            calls.push(JSON.parse(init.body));
            return { status: 200 };
        },
    };
    context.globalThis = context;
    vm.runInNewContext(code, context);
    return context;
};

const assertFrameContract = (actual: FrameShape, fixture: FrameShape) => {
    assert.equal(actual.v, fixture.v);
    assert.deepEqual(Object.keys(actual), Object.keys(fixture));
    assert.equal(actual.client, 'laradumps-js');
    assert.equal(typeof actual.project, 'object');
    assert.ok(Array.isArray(actual.items) && actual.items.length > 0);
};

const skip = !existsSync(new URL('../../app', import.meta.url)) && 'the app is not checked out next to this package';

test('laradumps-js payloads match shared v5 contract fixtures', { skip }, async () => {
    const dumpFixture = loadContractFixture('frame-dump');
    const observerFixture = loadContractFixture('frame-observers');
    const calls: FrameShape[] = [];
    const ctx = loadBundle(calls);

    ctx.CONFIG_LARADUMPS.application_path = '/Users/ana/shop';
    ctx.CONFIG_LARADUMPS.workdir = '/var/www/html';

    ctx.ds('order-payload').label('order').red().toScreen('orders');
    ctx.ds({ orderId: 42 });
    ctx.ds().table([{ id: 1, total: 10.5 }], 'Orders');
    ctx.ds().tableV2({ fast: '1ms', slow: '9ms' }, 'Benchmark');
    ctx.ds().clear();
    ctx.ds().time('query');
    ctx.ds().stopTime('query');
    ctx.ds('hello world').contains('world').isJson();

    await new Promise((resolve) => setTimeout(resolve, 40));

    assert.equal(calls.length, 13);

    for (const sentFrame of calls) {
        assertFrameContract(sentFrame, dumpFixture);
        const [entry] = sentFrame.items;
        assert.equal(typeof entry.id, 'string');
        assert.ok(entry.id.length > 0);
        assert.match(entry.type, /^[a-z][a-z0-9_.-]{0,40}$/);
        assert.ok('body' in entry);
    }

    const dumpFrame = calls[0];
    assert.equal(dumpFrame.items[0].type, dumpFixture.items[0].type);
    assert.deepEqual(Object.keys(dumpFrame.items[0]).filter((k) => !['id', 'at', 'trace', 'src'].includes(k)), ['type', 'body']);
    assert.equal(typeof dumpFrame.items[0].at, 'number');
    assert.equal(typeof dumpFrame.items[0].trace, 'string');
    assert.equal(typeof dumpFrame.items[0].src.file, 'string');
    assert.equal(typeof dumpFrame.items[0].src.line, 'number');
    assert.deepEqual(dumpFrame.items[0].body, {
        dump: 'order-payload',
        original_content: 'order-payload',
        variable_type: 'string',
    });

    const patchFixture = observerFixture.items.find((entry) => entry.type === 'patch')!;
    const labelPatch = calls[1].items[0];
    assert.deepEqual(Object.keys(labelPatch), Object.keys(patchFixture));
    assert.deepEqual(labelPatch.body, { ref: calls[0].items[0].id, set: { label: 'order' } });

    const colorPatch = calls[2].items[0];
    assert.deepEqual(Object.keys(colorPatch), Object.keys(patchFixture));
    assert.deepEqual(colorPatch.body, { ref: calls[0].items[0].id, set: { color: 'red' } });

    const screenPatch = calls[3].items[0];
    assert.deepEqual(Object.keys(screenPatch), Object.keys(patchFixture));
    assert.deepEqual(screenPatch.body, { ref: calls[0].items[0].id, set: { screen: 'orders' } });

    assert.equal(calls[4].items[0].type, 'json');
    assert.equal(calls[5].items[0].type, 'table');
    assert.equal(calls[6].items[0].type, 'table');
    assert.equal(calls[7].items[0].type, 'clear');
    assert.equal(calls[8].items[0].type, 'time');
    assert.equal(calls[9].items[0].type, 'time');
    assert.equal(calls[11].items[0].type, 'check');
    assert.equal(calls[11].items[0].body.kind, 'contains');
    assert.equal(calls[12].items[0].type, 'check');
    assert.equal(calls[12].items[0].body.kind, 'json');

    const envelopeFrame = frame(
        [
            item({
                id: dumpFixture.items[0].id,
                type: 'dump',
                request_id: dumpFixture.items[0].trace,
                ide_handle: { real_path: dumpFixture.items[0].src.file, line: dumpFixture.items[0].src.line },
                with_label: { label: dumpFixture.items[0].ui.label },
                dump: dumpFixture.items[0].body,
            }),
        ],
        { application_path: dumpFixture.project.path, workdir: dumpFixture.project.workdir }
    ) as FrameShape;
    assertFrameContract(envelopeFrame, dumpFixture);
    assert.equal(envelopeFrame.items[0].src.file, dumpFixture.items[0].src.file);
    assert.equal(envelopeFrame.items[0].src.line, dumpFixture.items[0].src.line);

    const hasAppZod = existsSync(new URL('../../app/node_modules/zod', import.meta.url));
    if (hasAppZod) {
        const { frameToInternal, readFrame } = await import('../../app/src/shared/contract.ts');
        for (const sentFrame of calls) {
            assert.deepEqual(readFrame(sentFrame).errors, []);
            assert.deepEqual(frameToInternal(sentFrame).errors, []);
        }
    }
});
