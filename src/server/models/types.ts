/**
 * Unified Model Types for ModelRegistry
 * 
 * Single source of truth for all Pollinations model metadata.
 * Replaces the fragmented hardcoded constants in shared.ts.
 */

// ─── Core Model Interface ────────────────────────────────────────────────

export type ModelCategory = 'image' | 'video' | 'audio' | 'text' | '3d' | 'embedding' | 'realtime' | 'decision';

export interface ModelPricing {
    currency: string;  // Always 'pollen'
    completionImageTokens?: number;
    completionVideoSeconds?: number;
    completionVideoTokens?: number;
    completionAudioTokens?: number;
    completionAudioSeconds?: number;
    promptAudioTokens?: number;
    promptAudioSeconds?: number;
    promptTextTokens?: number;
    promptCachedTokens?: number;
    promptImageTokens?: number;
    completionTextTokens?: number;
}

export interface PollinationsModel {
    name: string;
    title?: string;
    brand?: string; // legacy alias
    publisher?: string;
    description: string;
    category: ModelCategory;
    aliases: string[];
    pricing: ModelPricing;
    flat_rate?: boolean;          // billing mode, not a price
    required_safety?: unknown;    // validate at the spending boundary
    output_formats?: unknown;     // validate against the per-format contract at use
    pricing_variants?: unknown;
    pricing_adjustments?: unknown;
    pricing_units?: unknown;
    staticCatalogFallback?: true; // offline display hint, not a provider quote
    paid_only: boolean;
    community: boolean;
    source: 'official' | 'community';
    agent?: boolean;
    base_model?: string;
    health?: { status?: string; success_rate?: number | null; requests?: number };
    supported_endpoints?: string[];
    supported_parameters?: string[]; // live provider-specific parameter contract
    supportsI2X: boolean;       // input_modalities includes "image"
    outputType: ModelCategory;  // Derived from output_modalities[0]
    voices?: string[];
    tools?: boolean;
    reasoning?: boolean;
    reasoning_options?: Array<{ type: 'effort' | 'toggle'; values?: string[] }>;
    interleaved?: { field: 'reasoning' | 'reasoning_content' | 'reasoning_details' };
    capabilities?: string[];
    is_specialized?: boolean;
    context_window?: number;

    // Input/Output modalities (raw from API)
    input_modalities: string[];
    output_modalities: string[];

    // ─── Local patch data (not provided by API) ──────────────
    durationRange?: [number, number];
    aspectRatios?: string[];
    costHeader?: string;
    genTimeEstimate?: string;
    averageCost?: number; // Fetched from model-stats API (Tinybird)
}

// ─── Registry Interface ──────────────────────────────────────────────────

export interface ModelRegistryInterface {
    /** Get a single model by category and name */
    get(category: ModelCategory, name: string): PollinationsModel | undefined;
    /** List all models in a category */
    list(category: ModelCategory): PollinationsModel[];
    /** Check if registry has been populated */
    isReady(): boolean;
    /** Force refresh from API */
    refresh(apiKey?: string): Promise<void>;
    /** Get all models across all categories */
    all(): PollinationsModel[];
}
