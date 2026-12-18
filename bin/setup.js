#!/usr/bin/env node
/** Install the plugin in OpenCode's global JSON/JSONC config, without replacing user settings. */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { randomUUID } from 'node:crypto';

const require = createRequire(import.meta.url);
const { applyEdits, getNodeValue, modify, parseTree } = require('jsonc-parser');
const pkg = require('../package.json');
const NAME = pkg.name;

function configPath() {
    if (process.env.OPENCODE_CONFIG) return path.resolve(process.env.OPENCODE_CONFIG);
    const dir = process.env.OPENCODE_CONFIG_DIR || path.join(process.env.XDG_CONFIG_HOME || path.join(os.homedir(), '.config'), 'opencode');
    const json = path.resolve(dir, 'opencode.json');
    const jsonc = path.resolve(dir, 'opencode.jsonc');
    if (fs.existsSync(json) && fs.existsSync(jsonc)) {
        throw Error('Both opencode.json and opencode.jsonc exist; set OPENCODE_CONFIG to the intended file. No files changed.');
    }
    return fs.existsSync(jsonc) ? jsonc : json;
}

function detectOpenCodeMajor() {
    const bin = process.env.OPENCODE_BIN || 'opencode';
    const child = spawnSync(bin, ['--version'], { encoding: 'utf8', timeout: 3000, windowsHide: true });
    const match = child.status === 0 && (child.stdout + ' ' + child.stderr).match(/(?:^|\s)v?(\d+)\.(\d+)\.(\d+)/);
    return match ? Number(match[1]) : null;
}

function matchesPackage(entry) {
    if (Array.isArray(entry)) entry = entry[0]; // OpenCode v1 [package, options]
    if (entry && typeof entry === 'object') entry = entry.package ?? entry.name ?? entry.id;
    if (typeof entry !== 'string') return false;
    if (entry === NAME || entry.startsWith(NAME + '@')) return true;
    if (/^(?:file:|\.{0,2}\/|~\/|[A-Za-z]:[\\/])/.test(entry)) {
        return entry.replace(/\\/g, '/').replace(/\/+$/, '').split('/').pop() === NAME;
    }
    return false;
}

function parseDocument(source) {
    const errors = [];
    const doc = parseTree(source, errors, { allowTrailingComma: true });
    if (errors.length || !doc || doc.type !== 'object') {
        throw Error('Invalid JSON/JSONC config: expected a single object. No files changed.');
    }
    return doc;
}

function plan(source) {
    const doc = parseDocument(source);
    const fields = doc.children.filter(p => ['plugin', 'plugins'].includes(p.children[0].value));
    if (fields.length > 1) {
        throw Error('Conflicting or duplicate plugin/plugin(s) lists: choose one for your OpenCode version. No files changed.');
    }
    const field = fields[0];
    const key = field ? field.children[0].value : detectOpenCodeMajor() >= 2 ? 'plugins' : 'plugin';
    const array = field?.children[1];
    if (array && array.type !== 'array') throw Error('Expected an array for "' + key + '". No files changed.');
    const list = array ? getNodeValue(array) : [];
    if (list.some(matchesPackage)) return { already: true, count: list.length, key };
    if (list.some(entry => entry === '-' + NAME || entry === '-pollinations')) {
        throw Error('The plugin is explicitly disabled. No files changed.');
    }
    const options = { formattingOptions: { insertSpaces: !/^\t/m.test(source), tabSize: 2, eol: source.includes('\r\n') ? '\r\n' : '\n' } };
    const edits = array ? modify(source, [key, -1], NAME, options) : modify(source, [key], [NAME], options);
    const next = applyEdits(source, edits);
    parseDocument(next);
    return { already: false, count: list.length + 1, key, next };
}

function save(file, original, next) {
    const dir = path.dirname(file);
    fs.mkdirSync(dir, { recursive: true });
    // Respect existing symlinks; do not replace a user's symlink with a new file.
    const dest = original === null ? file : fs.realpathSync(file);
    const mode = original === null ? 0o600 : fs.statSync(dest).mode & 0o777;
    const tmp = path.join(path.dirname(dest), '.pollinations-setup-' + randomUUID() + '.tmp');
    try {
        fs.writeFileSync(tmp, next, { flag: 'wx', mode: 0o600 });
        fs.chmodSync(tmp, mode);
        if (original === null) {
            // A concurrent creator wins; never replace a file that appeared since the read.
            fs.linkSync(tmp, dest);
        } else {
            if (fs.readFileSync(dest, 'utf8') !== original) throw Error('The config changed during setup; run the installer again.');
            fs.renameSync(tmp, dest);
        }
    } finally {
        fs.rmSync(tmp, { force: true });
    }
}

function main() {
    const args = process.argv.slice(2);
    if (args.includes('--help') || args.includes('-h')) {
        console.log('🌸 opencode-pollinations-plugin v' + pkg.version + '\nUsage: npx opencode-pollinations-plugin [--check | --help]\n' +
            'Checks or updates opencode.json or opencode.jsonc, preserving unrelated settings and comments.\n' +
            'Set OPENCODE_CONFIG for an exact file, or OPENCODE_CONFIG_DIR for its directory.\n' +
            'OpenCode v2 also supports: opencode plugin add ' + NAME + '@' + pkg.version + '\n' +
            'A bare npm name does not auto-update in v2. Use opencode plugin update ' + NAME + ' for explicit updates.');
        return;
    }
    const file = configPath();
    console.log('🌸 Pollinations OpenCode Plugin v' + pkg.version + '\n📁 Config: ' + file);
    let original = null;
    try { original = fs.readFileSync(file, 'utf8'); } catch (e) { if (e.code !== 'ENOENT') throw e; }
    const bom = original?.startsWith('\uFEFF') ? '\uFEFF' : '';
    const result = plan(original === null ? '{}\n' : original.slice(bom.length));
    if (args.includes('--check')) {
        console.log(result.already ? '✅ Plugin already configured' : '❌ Plugin not found in config');
        process.exitCode = result.already ? 0 : 1;
        return;
    }
    if (result.already) {
        console.log('✅ Plugin already present in config — nothing to change.');
    } else {
        save(file, original, bom + result.next);
        console.log('✅ Plugin injected into OpenCode config.');
    }
    console.log('Next steps: restart OpenCode, then run /poll login or /poll help.');
}

try { main(); } catch (e) { console.error('❌ ' + e.message); process.exitCode = 1; }
