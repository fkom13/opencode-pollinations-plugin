import { numericCatalogPrice } from './shared.js';

// Published 2026-12-18: https://gen.pollinations.ai/docs/tag/safety
// One fee per group, per million characters, on at most 50,000 characters
// across the whole request. Use the upper bound rather than inferring text
// length from tool args (the provider may receive additional text parts).
const SAFETY_GROUPS = [
    { names: ['privacy', 'secrets'], rate: 0.10 },
    { names: ['sexual', 'violence'], rate: 0.15 },
    { names: ['shield'], rate: 0.15 },
];
export function safetyReserve(required: unknown): number | null {
    if (required === undefined) return 0;
    if (!Array.isArray(required) || !required.every(name =>
        typeof name === 'string' && SAFETY_GROUPS.some(group => group.names.includes(name)))) return null;
    const rate = SAFETY_GROUPS.reduce((sum, group) =>
        sum + (group.names.some(name => required.includes(name)) ? group.rate : 0), 0);
    return rate * 50_000 / 1_000_000;
}

// The model registry and the independent decision catalog expose the same
// billing metadata. Pass the exact catalog row for the model being sent.
export interface CatalogPricing {
    paid_only?: boolean;
    paidOnly?: boolean;
    pricing?: unknown;
    flat_rate?: unknown;
    required_safety?: unknown;
    pricing_adjustments?: unknown;
    pricing_variants?: unknown;
    pricing_units?: unknown;
    staticCatalogFallback?: true;
}

function priceTable(value: unknown): Record<string, unknown> | undefined {
    return value && typeof value === 'object' && !Array.isArray(value)
        ? value as Record<string, unknown> : undefined;
}

export function tokenPriced(m: CatalogPricing | undefined): boolean {
    const pricing = priceTable(m?.pricing);
    if (!pricing || m?.flat_rate === true) return false;
    return Object.keys(pricing).some(key => /^(?:prompt|completion).*Tokens$/.test(key))
        && pricing.completionVideoSeconds === undefined && pricing.completionAudioSeconds === undefined;
}

const nonempty = (value: unknown): boolean => value !== undefined && value !== null &&
    (typeof value !== 'object' || Object.keys(value).length > 0);

export interface CatalogQuote {
    guardEstimate: number | null;
    displayEstimate: number | null;
    safety: number | null;
}
export function catalogQuote(m: CatalogPricing | undefined, args: {output_format?: string} | null,
                             estimate: number | null, estimatedIsMax = false): CatalogQuote {
    const safety = safetyReserve(m?.required_safety);
    const unbounded = (): CatalogQuote => ({ guardEstimate: null, displayEstimate: null, safety });
    // A fallback estimate (however plausible) is not the price of an unlisted
    // model or of a static row whose safety fees may have changed.
    if (!m || m.staticCatalogFallback || safety === null || estimate === null ||
        !Number.isFinite(estimate) || estimate < 0) return unbounded();
    // Neither a historic average nor a static-image unit price is a GIF
    // quote. Variant predicates, extra fees and units need an exact match;
    // until that is implemented, never silently apply the base table.
    if (args?.output_format === 'gif' || nonempty(m?.pricing_adjustments) ||
        nonempty(m?.pricing_variants) || nonempty(m?.pricing_units)) return unbounded();

    let base = estimate;
    const pricing = priceTable(m.pricing);
    if (!pricing || pricing.currency !== 'pollen') return unbounded();
    const prices = Object.entries(pricing).filter(([key]) => key !== 'currency');
    if (!prices.length || prices.some(([, price]) => numericCatalogPrice(price) === undefined)) return unbounded();
    if (m?.flat_rate === true) {
        // A single output charge in the published table is the generation
        // price, even when the unit key contains 'Tokens'. An edit with input
        // charges or an incomplete table cannot use this shortcut.
        if (prices.length !== 1 || !['completionImageTokens', 'completionAudioTokens',
            'completionVideoTokens'].includes(prices[0][0])) return unbounded();
        const unit = numericCatalogPrice(prices[0][1]);
        if (unit === undefined) return unbounded();
        base = unit;
    } else if (estimate === 0 && (!prices.length || !prices.every(([, price]) =>
        numericCatalogPrice(price) === 0))) {
        return unbounded();
    }
    const guardEstimate = base * (!estimatedIsMax && tokenPriced(m) ? 3 : 1) + safety;
    return Number.isFinite(guardEstimate) ?
        { guardEstimate, displayEstimate: base + safety, safety } : unbounded();
}
