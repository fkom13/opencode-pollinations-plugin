/**
 * Cost Guard V2 — Wallet protection and Cost Confirmation System
 * 
 * Sprint 6: Refactored Cost Control based on user directives.
 * 
 * Rule 1 (enablePaidTools): Hard block for paid models if disabled.
 * Rule 2 (costConfirmationRequired): Suspends execution if cost > threshold, returns an ID.
 */

import { loadConfig, CONFIG_DIR } from '../../server/config.js';
import { ModelRegistry } from '../../server/models/index.js';
import { formatCost } from './shared.js';
import { catalogQuote, tokenPriced, type CatalogPricing } from './cost-quote.js';
import { t } from '../../locales/index.js';
import * as fs from 'fs';
import * as path from 'path';

// ─── Types ───────────────────────────────────────────────────────────────

export interface CostCheckResult {
    allowed: boolean;
    reason?: string;
    confirmationRequired?: boolean;
    /** Conservative local quote; null means no reliable total. */
    estimate?: number | null;
    pendingRequestId?: string;
    message?: string;
}

export interface CostControlOptions {
    costLimit?: number;
    confirmationRequired?: boolean;
    enablePaidTools?: boolean;
    estimatedIsMax?: boolean;
    alwaysConfirm?: boolean;
}

// ─── Pending Requests Store ────────────────────────────────────────────────

const PENDING_STORE_PATH = path.join(CONFIG_DIR, 'pending_requests.json');

export interface PendingRequest {
    id: string;
    toolName: string;
    args: any;
    estimatedCost: number | null;
    model: string;
    timestamp: number;
}

export function savePendingRequest(req: PendingRequest) {
    const dir = path.dirname(PENDING_STORE_PATH);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

    let pending: Record<string, PendingRequest> = {};
    if (fs.existsSync(PENDING_STORE_PATH)) {
        try { pending = JSON.parse(fs.readFileSync(PENDING_STORE_PATH, 'utf-8')); } catch (e) { }
    }
    pending[req.id] = req;
    fs.writeFileSync(PENDING_STORE_PATH, JSON.stringify(pending, null, 2));
}

export function getPendingRequest(id: string): PendingRequest | null {
    if (!fs.existsSync(PENDING_STORE_PATH)) return null;
    try {
        const pending: Record<string, PendingRequest> = JSON.parse(fs.readFileSync(PENDING_STORE_PATH, 'utf-8'));
        return pending[id] || null;
    } catch (e) {
        return null; // File corrupted or unreadable
    }
}

export function removePendingRequest(id: string) {
    if (!fs.existsSync(PENDING_STORE_PATH)) return;
    try {
        const pending: Record<string, PendingRequest> = JSON.parse(fs.readFileSync(PENDING_STORE_PATH, 'utf-8'));
        if (pending[id]) {
            delete pending[id];
            fs.writeFileSync(PENDING_STORE_PATH, JSON.stringify(pending, null, 2));
        }
    } catch (e) { }
}

// ─── Main Function ───────────────────────────────────────────────────────

export function isTokenBased(category: 'image' | 'video' | 'audio' | 'text' | '3d' | 'decision', modelName: string): boolean {
    return tokenPriced(ModelRegistry.getByNameOrAlias(category, modelName));
}

/**
 * Check if a generation should proceed based on cost control settings.
 * 
 * @param toolName - Name of the tool calling the check (e.g. 'polli_gen_video')
 * @param args - Original arguments passed to the tool
 * @param modelName - The model being used
 * @param estimatedCost - Estimated cost in Pollen
 * @param category - The model category ('image' | 'video' | 'audio')
 * @returns CostCheckResult
 */
export function checkCostControl(
    toolName: string,
    args: any,
    modelName: string,
    estimatedCost: number | null,
    category: 'image' | 'video' | 'audio' | 'text' | '3d' | 'decision' = 'image',
    options: CostControlOptions = {},
): CostCheckResult {
    return checkCatalogCostControl(toolName, args, modelName, estimatedCost,
        ModelRegistry.getByNameOrAlias(category, modelName), options);
}

/** Use only when the caller has independently fetched the exact official catalog row. */
export function checkCatalogCostControl(
    toolName: string,
    args: any,
    modelName: string,
    estimatedCost: number | null,
    m: CatalogPricing | undefined,
    options: CostControlOptions = {},
): CostCheckResult {
    const config = loadConfig();
    const enablePaid = options.enablePaidTools ?? (config.enablePaidTools !== false);
    const askConfirm = options.confirmationRequired ?? (config.costConfirmationRequired === true);
    const costLimit = options.costLimit ?? config.costThreshold ?? 0.0;

    // Null explicitly means no trustworthy quote; negative or otherwise
    // invalid numeric estimates still indicate an estimator error.
    if (estimatedCost !== null && (!Number.isFinite(estimatedCost) || estimatedCost < 0)) {
        return { allowed: false, reason: 'invalid_cost_estimate', message: 'Cost estimate unavailable or invalid; paid generation blocked.' };
    }

    const quote = catalogQuote(m, args, estimatedCost, options.estimatedIsMax);
    const maxCost = quote.guardEstimate;
    const average = quote.displayEstimate;
    const variable = tokenPriced(m);
    const safetyNote = quote.safety && quote.safety > 0
        ? '\n' + t('cost_guard.safety_reserve', { cost: formatCost(quote.safety) }) : '';
    const unknownText = t('cost_guard.unknown_total');
    if (!enablePaid && (m?.paid_only || m?.paidOnly || maxCost === null || (quote.safety ?? 0) > 0)) {
        return { allowed: false, estimate: maxCost, reason: 'paid_model_disabled',
            message: t('cost_guard.wallet_protected', { modelName }) };
    }
    // Unknown required checks are never interpreted as a zero fee. Where
    // the caller supplied its own budget we cannot compare an unbounded
    // amount with it; a confirmation from another tool must not override it.
    if (quote.safety === null || (maxCost === null && options.costLimit !== undefined)) {
        return { allowed: false, estimate: null, reason: 'unpriced_cost', message: unknownText + safetyNote };
    }

    const confirmed = args?.[Symbol.for('polli_confirmed')] === true;
    const approved = args?.[Symbol.for('polli_approved_cost')];
    const covered = confirmed && (approved === null ||
        (typeof approved === 'number' && Number.isFinite(approved) && maxCost !== null && maxCost <= approved));
    if (covered) {
        const message = maxCost === null ? unknownText : variable
            ? t('cost_guard.cost_validated_max', { maxCost: formatCost(maxCost) })
            : t('cost_guard.cost_validated', { cost: formatCost(maxCost) });
        return { allowed: true, estimate: maxCost, message: message + safetyNote };
    }
    if (maxCost === null || options.alwaysConfirm || (askConfirm && maxCost > costLimit) || (confirmed && !covered)) {
        const reqId = `req_${Math.random().toString(16).substring(2, 10)}`;
        savePendingRequest({ id: reqId, toolName, args, estimatedCost: maxCost, model: modelName, timestamp: Date.now() });
        const mandatoryConfirmation = options.alwaysConfirm || (confirmed && !covered);
        const reason = maxCost === null || average === null ? unknownText : mandatoryConfirmation
            ? t('cost_guard.estimated', { cost: formatCost(maxCost) }) : variable
                ? t('cost_guard.reason_token', { cost: formatCost(average), maxCost: formatCost(maxCost), limit: formatCost(costLimit) })
                : t('cost_guard.reason_fixed', { cost: formatCost(maxCost), limit: formatCost(costLimit) });
        return { allowed: false, estimate: maxCost, confirmationRequired: true, pendingRequestId: reqId,
            reason: maxCost === null ? 'unknown_cost_confirmation' :
                mandatoryConfirmation ? 'explicit_cost_confirmation' : 'cost_exceeds_limit',
            message: t('cost_guard.confirmation_req', { reasonText: reason + safetyNote, reqId }) };
    }
    const summary = maxCost > 0 && average !== null ? (variable
        ? t('cost_guard.estimated_max', { cost: formatCost(average), maxCost: formatCost(maxCost) })
        : t('cost_guard.estimated', { cost: formatCost(maxCost) })) : '';
    return { allowed: true, estimate: maxCost, message: (summary + safetyNote) || undefined };
}
