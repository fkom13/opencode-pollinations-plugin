import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import test from 'node:test';
const { parse } = createRequire(import.meta.url)('jsonc-parser');
const setup = fileURLToPath(new URL('../../bin/setup.js', import.meta.url));
const name = 'opencode-pollinations-plugin';
function fixture(t) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'polli-setup-'));
    t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
    const file = (basename) => path.join(dir, basename);
    const set = (basename, data) => fs.writeFileSync(file(basename), data, 'utf8');
    const get = (basename) => fs.readFileSync(file(basename), 'utf8');
    const cli = (args=[], extra={}) => spawnSync(process.execPath, [setup, ...args], {
        encoding: 'utf8', cwd: dir,
        env: { ...process.env, HOME: dir, USERPROFILE: dir, OPENCODE_CONFIG: '', OPENCODE_CONFIG_DIR: dir,
            OPENCODE_BIN: file('missing-opencode'), ...extra },
    });
    return { file, cli, set, get, dir };
}

test('JSONC-only installation preserves comments, unrelated properties, entries and the target filename', t => {
    const f = fixture(t);
    f.set('opencode.jsonc', '\uFEFF{\r\n  // provider comment: https://example.org/x\r\n  "plugins": [\r\n    { "package": "@scope/plugin@^1", "options": { "info": "a//b" } }, // keep me\r\n  ],\r\n  "model": "test/fixture",\r\n}\r\n');
    assert.equal(f.cli(['--check']).status, 1);
    const install=f.cli(); assert.equal(install.status, 0, install.stderr);
    const edited=f.get('opencode.jsonc');
    assert.equal(edited.charCodeAt(0), 0xfeff);
    assert(edited.includes('// keep me') && edited.includes('// provider comment: https://example.org/x'));
    const parsed=parse(edited.slice(1));
    assert.equal(parsed.model, 'test/fixture');
    assert.deepEqual(parsed.plugins, [{ package:'@scope/plugin@^1', options:{ info:'a//b' } }, name]);
    assert(!fs.existsSync(f.file('opencode.json')));
    assert.equal(f.cli(['--check']).status, 0);
    assert.equal(f.cli().status, 0);
    assert.equal(f.get('opencode.jsonc'), edited, 'second invocation must be byte-for-byte inert');
});

test('v1 list, options and exact pinned package remain intact; lookalikes do not match', t => {
    const f=fixture(t);
    f.set('opencode.json', JSON.stringify({plugin:[{ name:'scope-' + name }, name+'-extra', '@fake/'+name, ['other-package', {mode:'a'}]]}));
    assert.equal(f.cli().status,0);
    assert.deepEqual(JSON.parse(f.get('opencode.json')).plugin,[{name:'scope-'+name},name+'-extra','@fake/'+name,['other-package',{mode:'a'}],name]);
    for(const spec of [name+'@7.0.1',[name+'@^7',{opt:true}],{package:name+'@7',options:{preserved:1}},'file:///tmp/'+name]) {
        const source=JSON.stringify({plugin:[spec]});
        f.set('opencode.json',source);
        assert.equal(f.cli(['--check']).status,0);
        assert.equal(f.cli().status,0);
        assert.equal(f.get('opencode.json'),source);
    }
});

test('ambiguous, malformed and explicitly disabled configurations are never rewritten', t => {
    const f=fixture(t);
    for(const bad of ['{"plugin":["other"],"plugins":["more"]}','{"plugins":["a"],"plugins":["b"]}',
        '{"plugins":{}}','{/* missing value */ "x": }', '[]', '{"plugins":["-pollinations"]}']) {
        f.set('opencode.jsonc',bad);
        assert.notEqual(f.cli().status,0);
        assert.equal(f.get('opencode.jsonc'),bad);
        assert.deepEqual(fs.readdirSync(f.dir),['opencode.jsonc']);
    }
});

test('two global config files require an explicit target and never overwrite the other file', t => {
    const f=fixture(t);
    f.set('opencode.json','{"plugin":["legacy"]}');
    f.set('opencode.jsonc','{/* hello */"plugins":[]}');
    assert.notEqual(f.cli().status,0);
    assert.equal(f.get('opencode.json'),'{"plugin":["legacy"]}');
    assert.equal(f.get('opencode.jsonc'),'{/* hello */"plugins":[]}');
    assert.equal(f.cli([], {OPENCODE_CONFIG:f.file('opencode.jsonc')}).status,0);
    assert.deepEqual(parse(f.get('opencode.jsonc')).plugins,[name]);
    assert.equal(f.get('opencode.json'),'{"plugin":["legacy"]}');
});

test('fresh config check is read-only, and a fresh v1 config is installable offline', t => {
    const f=fixture(t);
    assert.equal(f.cli(['--check']).status,1);
    assert.deepEqual(fs.readdirSync(f.dir),[]);
    assert.equal(f.cli().status,0);
    assert.deepEqual(JSON.parse(f.get('opencode.json')),{plugin:[name]});
    assert.equal(f.cli(['--check']).status,0);
});

test('detects fresh v2, respects file mode and edits through an existing symlink', {skip:process.platform==='win32'}, t => {
    const f=fixture(t);
    const version=f.file('version');
    fs.writeFileSync(version,'#!/bin/sh\nprintf "v2.6.4\\n"\n',{mode:0o700});
    assert.equal(f.cli([],{OPENCODE_BIN:version}).status,0);
    assert.deepEqual(JSON.parse(f.get('opencode.json')),{plugins:[name]});
    fs.renameSync(f.file('opencode.json'), f.file('target'));
    fs.writeFileSync(f.file('target'),'{"plugins":["kept"]}');
    fs.chmodSync(f.file('target'),0o640);
    fs.symlinkSync(f.file('target'),f.file('opencode.json'));
    assert.equal(f.cli().status,0);
    assert(fs.lstatSync(f.file('opencode.json')).isSymbolicLink());
    assert.equal(fs.statSync(f.file('target')).mode & 0o777,0o640);
    assert.deepEqual(JSON.parse(f.get('target')).plugins,['kept',name]);
});
