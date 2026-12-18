/**
 * Translate a requested raster output into Pollinations query parameters.
 * Only selectable formats use output_format; native/default formats are implicit.
 * No request options preserves the legacy model-default path.
 * See gen.pollinations.ai/docs/tag/image and Pollinations PR #21418.
 */
export interface ImageOutputArgs {
    output_format?: 'jpeg' | 'png' | 'webp' | 'gif';
    frame_count?: number;
    frame_duration_ms?: number;
    reference_image?: string;
    transparent?: boolean;
}

export type ImageOutputResolution =
    | { ok: true; params: { output_format?: string; frame_count?: string; frame_duration_ms?: string } }
    | { ok: false; error: string };

const record = (value: unknown): value is Record<string, unknown> =>
    value !== null && typeof value === 'object' && !Array.isArray(value);

function integerBetween(n: unknown, min: number, max: number): n is number {
    return typeof n === 'number' && Number.isInteger(n) && n >= min && n <= max;
}

export function resolveImageOutput(args: ImageOutputArgs, formats: unknown): ImageOutputResolution {
    const format = args.output_format;
    const hasFrames = args.frame_count !== undefined || args.frame_duration_ms !== undefined;
    const fail = (error: string): ImageOutputResolution => ({ ok: false, error });
    if (hasFrames && format !== 'gif') return fail('frame_count and frame_duration_ms require output_format=gif.');
    if (format === undefined) return { ok: true, params: {} };
    if (!['jpeg', 'png', 'webp', 'gif'].includes(format) || !record(formats) || !Object.hasOwn(formats, format)) {
        return fail('Requested output format is not advertised by this model.');
    }

    const option = formats[format];
    if (!record(option) || !['native', 'default', 'selectable'].some(mode => mode === option.mode)) {
        return fail('Invalid output format metadata for this model.');
    }
    const input = args.reference_image ? 'image' : 'text';
    if (!Array.isArray(option.input_modalities) || !option.input_modalities.includes(input)) {
        return fail(`This output format is not advertised for ${input} input.`);
    }
    if (format === 'gif' && args.transparent === true) return fail('GIF does not support a transparent background.');
    if (option.mode !== 'selectable') {
        return hasFrames ? fail('Frame controls apply only to selectable GIF output.') : { ok: true, params: {} };
    }
    if (format === 'jpeg') return fail('JPEG may be selected only when advertised as native or default.');
    if (format !== 'gif') return { ok: true, params: { output_format: format } };

    const defaults = record(option.frame_defaults) ? option.frame_defaults : {};
    const count = args.frame_count === undefined ? defaults.frame_count : args.frame_count;
    const ms = args.frame_duration_ms === undefined ? defaults.frame_duration_ms : args.frame_duration_ms;
    if (!integerBetween(count, 2, 16)) return fail('frame_count must be an integer from 2 to 16.');
    if (!integerBetween(ms, 20, 2000)) return fail('frame_duration_ms must be an integer from 20 to 2000.');
    if (count * ms > 10000) return fail('GIF duration must not exceed 10 seconds.');
    return { ok: true, params: { output_format: format, frame_count: String(count), frame_duration_ms: String(ms) } };
}
