import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { resolveImageOutput as resolve } from '../../dist/tools/pollinations/image-output.js';
import { persistArtifact } from '../../dist/tools/pollinations/artifact-core.js';

const gif = { mode: 'selectable', input_modalities: ['text'], frame_defaults: { frame_count: 8, frame_duration_ms: 120 } };
const advertised = { gif, jpeg: { mode: 'default', input_modalities: ['text', 'image'] } };
const selection = { output_format: 'gif' };
const good = (args, catalog = advertised) => { const r = resolve(args, catalog); assert.equal(r.ok, true, r.error); return r.params; };
const bad = (args, catalog = advertised) => assert.equal(resolve(args, catalog).ok, false);

test('no request option leaves old and unknown models unchanged', () => {
    assert.deepEqual(good({}, {}), {});
    assert.deepEqual(good({ reference_image: 'https://example.org/input' }, {}), {});
});

test('selectable GIF uses catalog defaults or explicit overrides', () => {
    assert.deepEqual(good(selection), { output_format: 'gif', frame_count: '8', frame_duration_ms: '120' });
    assert.deepEqual(good({ ...selection, frame_count: 2, frame_duration_ms: 20 }),
        { output_format: 'gif', frame_count: '2', frame_duration_ms: '20' });
    assert.equal(good({ ...selection, frame_count: 16 }).frame_count, '16');
    assert.equal(good({ ...selection, frame_count: 5, frame_duration_ms: 2000 }).frame_duration_ms, '2000');
});

test('requires explicit or valid catalog frame settings and checks the full duration', () => {
    const noDefaults = { gif: { ...gif, frame_defaults: undefined } };
    bad(selection, noDefaults);
    bad({ ...selection, frame_count: 8 }, noDefaults);
    for (const n of [0, 1, 17, 3.25, '8']) bad({ ...selection, frame_count: n });
    for (const n of [0, 19, 2001, 1.25, '120']) bad({ ...selection, frame_duration_ms: n });
    bad({ ...selection, frame_count: 16, frame_duration_ms: 626 });
    bad(selection, { gif: { ...gif, frame_defaults: { frame_count: 4000, frame_duration_ms: 120 } } });
    for (const f of [undefined, 'png']) bad({ output_format: f, frame_count: 8 });
});

test('advertisement and per-format modality are required', () => {
    for (const m of [{}, null, [], { gif: 'selectable' }, { gif: { ...gif, mode: 'other' } },
        { gif: { ...gif, input_modalities: undefined } }, Object.create({ gif })]) bad(selection, m);
    bad({ ...selection, reference_image: 'https://example.org/input' });
    bad({ ...selection, transparent: true });
    bad({ output_format: 'svg' });
    bad({ output_format: 'webp' });
});

test('native and default formats omit wire fields; selectable raster format is explicit', () => {
    assert.deepEqual(good({ output_format: 'jpeg', reference_image: 'https://example.org/input' }), {});
    const nativeGif = { gif: { mode: 'native', input_modalities: ['text'] } };
    assert.deepEqual(good(selection, nativeGif), {});
    bad({ ...selection, frame_count: 8 }, nativeGif);
    assert.deepEqual(good({ output_format: 'webp' }, { webp: { mode: 'selectable', input_modalities: ['text'] } }),
        { output_format: 'webp' });
});

test('existing persistence saves GIF bytes as GIF regardless of a caller filename', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'polli-gif-test-'));
    try {
        const bytes = Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64');
        const result = persistArtifact(bytes, { outputDir: dir, filename: 'requested.png', detectExt: true });
        assert.equal(result.detected.mime, 'image/gif');
        assert.equal(path.basename(result.filePath), 'requested.gif');
        assert.deepEqual(fs.readFileSync(result.filePath), bytes);
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('tool validates before submission, confirms through the standard ticket, and forwards catalog GIF settings', async () => {
    // Fake account, catalog and transport; no request leaves the process.
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'polli-gif-host-'));
    const envNames = ['HOME','XDG_CONFIG_HOME','XDG_DATA_HOME','XDG_STATE_HOME','XDG_CACHE_HOME','OPENCODE_CONFIG_DIR'];
    const previousEnv = envNames.map(k => process.env[k]);
    const { default: https } = await import('node:https');
    const { syncBuiltinESMExports } = await import('node:module');
    const { EventEmitter } = await import('node:events');
    const { Readable } = await import('node:stream');
    const savedRequest = https.request, savedFetch = globalThis.fetch;
    const requests = [], gifBytes = Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64');
    let modelRegistry, savedMethods;
    try {
        for (const k of envNames) {
            process.env[k] = path.join(dir, k);
            fs.mkdirSync(process.env[k], { recursive: true });
        }
        globalThis.fetch = async () => new Response(null, { status: 503 });
        https.request = (options, callback) => {
            requests.push(options);
            const req = new EventEmitter();
            req.setTimeout = () => req;
            req.end = () => {
                const res = Readable.from([gifBytes]);
                res.statusCode = 200; res.headers = {'content-type':'image/gif'};
                callback(res);
            };
            return req;
        };
        syncBuiltinESMExports();
        const { saveConfig } = await import('../../dist/server/config.js');
        saveConfig({ apiKey: 'sk_fixture_only', mode: 'manual', lang: 'en', enablePaidTools: true, costConfirmationRequired: true, costThreshold: 0 });
        const { ModelRegistry } = await import('../../dist/server/models/index.js');
        const fixture = { name: 'fixture-image', aliases: [], category:'image', description: 'GIF fixture',
            paid_only: true, community:false, supportsI2X:true, input_modalities:['text','image'], output_modalities:['image'],
            output_formats:advertised, pricing:{currency:'pollen',completionImageTokens:0.2} };
        modelRegistry = ModelRegistry;
        savedMethods = [ModelRegistry.list, ModelRegistry.getByNameOrAlias, ModelRegistry.get, ModelRegistry.isReady];
        ModelRegistry.list = () => [fixture]; ModelRegistry.getByNameOrAlias = () => fixture;
        ModelRegistry.get = () => fixture; ModelRegistry.isReady = () => true;
        const { polliGenImageTool } = await import('../../dist/tools/pollinations/gen_image.js');
        const { polliGenConfirmTool } = await import('../../dist/tools/pollinations/polli_gen_confirm.js');
        const args = { prompt:'test', model:fixture.name, output_format:'gif', save_to: path.join(dir,'out'), filename:'demo.png' };
        const context = { metadata() {}, directory: dir, worktree: dir, sessionID:'gif-test' };
        const invalid = await polliGenImageTool.execute({ ...args, frame_count: 17 }, context);
        assert.match(invalid, /frame_count/); assert.equal(requests.length, 0);
        const request = await polliGenImageTool.execute(args, context);
        assert.equal(requests.length, 0);
        const id = String(request).match(/req_[a-zA-Z0-9_-]+/)?.[0];
        assert.ok(id, 'valid GIF must issue confirmation before generation');
        const result = await polliGenConfirmTool.execute({ request_id:id, action:'confirm' }, context);
        assert.equal(requests.length, 1, String(result));
        const url = new URL(requests[0].path,'https://example.invalid');
        assert.equal(url.searchParams.get('output_format'),'gif');
        assert.equal(url.searchParams.get('frame_count'),'8');
        assert.equal(url.searchParams.get('frame_duration_ms'),'120');
        assert.deepEqual(fs.readFileSync(path.join(dir, 'out', 'demo.gif')), gifBytes);
    } finally {
        if (savedMethods) [modelRegistry.list, modelRegistry.getByNameOrAlias, modelRegistry.get, modelRegistry.isReady] = savedMethods;
        https.request = savedRequest; globalThis.fetch = savedFetch; syncBuiltinESMExports();
        envNames.forEach((k,i) => previousEnv[i] === undefined ? delete process.env[k] : process.env[k] = previousEnv[i]);
        fs.rmSync(dir, { recursive:true, force:true });
    }
});
