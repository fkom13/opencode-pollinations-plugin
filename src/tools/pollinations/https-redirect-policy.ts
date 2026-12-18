/** Policy for GET redirects only. Never include destinations or request headers in errors. */
const MAX_GET_REDIRECTS = 5;

export function parseHttpsTarget(input: string, base?: URL): URL {
    let url: URL;
    try { url = new URL(input, base); }
    catch { throw new Error('Invalid HTTPS request destination.'); }
    if (url.protocol !== 'https:' || url.username || url.password) {
        throw new Error('Only HTTPS destinations without embedded credentials are supported.');
    }
    return url;
}

export function nextHttpsGet(
    current: URL, location: string, headers: Record<string, string>, followed: number,
): { url: URL; headers: Record<string, string> } {
    if (!Number.isSafeInteger(followed) || followed < 0 || followed >= MAX_GET_REDIRECTS) {
        throw new Error('HTTPS redirect limit reached.');
    }
    const url = parseHttpsTarget(location, current);
    // Supplied headers may contain private provider-specific credentials. A CDN
    // on another origin gets a fresh, anonymous request (including after a hop back).
    return { url, headers: url.origin === current.origin ? { ...headers } : {} };
}
