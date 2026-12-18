import test from 'node:test';
import assert from 'node:assert/strict';
import { parseHttpsTarget, nextHttpsGet } from '../../dist/tools/pollinations/https-redirect-policy.js';

// Pure data tests: no sockets, requests, credentials or real services.
const origin = parseHttpsTarget('https://origin.example/media/part');
const headers = { Accept: 'image/gif', 'X-Fixture': 'local-test' };

test('same-origin relative and absolute hops preserve supplied headers', () => {
    const relative = nextHttpsGet(origin, '../result', headers, 0);
    assert.equal(relative.url.href, 'https://origin.example/result');
    assert.deepEqual(relative.headers, headers);
    assert.notEqual(relative.headers, headers);
    assert.deepEqual(nextHttpsGet(origin, 'https://ORIGIN.example:443/result', headers, 1).headers, headers);
});

test('origin changes drop all supplied headers for every subsequent hop', () => {
    const next = nextHttpsGet(origin, 'https://assets.example/result', headers, 0);
    assert.deepEqual(next.headers, {});
    assert.deepEqual(nextHttpsGet(next.url, origin.href, next.headers, 1).headers, {});
    assert.deepEqual(nextHttpsGet(origin, 'https://origin.example:4433/result', headers, 0).headers, {});
    assert.deepEqual(headers, { Accept: 'image/gif', 'X-Fixture': 'local-test' });
});

test('only valid HTTPS URLs without userinfo are accepted', () => {
    assert.throws(() => parseHttpsTarget('not a URL'));
    assert.throws(() => nextHttpsGet(origin, 'http://origin.example/result', headers, 0));
    assert.throws(() => nextHttpsGet(origin, 'https://user@origin.example/result', headers, 0));
});

test('at most five redirects may be followed', () => {
    assert.equal(nextHttpsGet(origin, '/result', {}, 4).url.pathname, '/result');
    for (const count of [5, -1, NaN, 1.5]) assert.throws(() => nextHttpsGet(origin, '/result', {}, count));
});
