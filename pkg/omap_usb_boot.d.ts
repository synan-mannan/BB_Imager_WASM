/* tslint:disable */
/* eslint-disable */

export class OmapUsbBoot {
    free(): void;
    [Symbol.dispose](): void;
    block_size(): number;
    boot_command(): Uint8Array;
    image_length_packet(length: number): Uint8Array;
    constructor();
    raw_chunk(chunk: Uint8Array): Uint8Array;
}

export type InitInput = RequestInfo | URL | Response | BufferSource | WebAssembly.Module;

export interface InitOutput {
    readonly memory: WebAssembly.Memory;
    readonly __wbg_omapusbboot_free: (a: number, b: number) => void;
    readonly omapusbboot_block_size: (a: number) => number;
    readonly omapusbboot_boot_command: (a: number) => [number, number];
    readonly omapusbboot_image_length_packet: (a: number, b: number) => [number, number];
    readonly omapusbboot_new: () => number;
    readonly omapusbboot_raw_chunk: (a: number, b: number, c: number) => [number, number];
    readonly __wbindgen_externrefs: WebAssembly.Table;
    readonly __wbindgen_free: (a: number, b: number, c: number) => void;
    readonly __wbindgen_malloc: (a: number, b: number) => number;
    readonly __wbindgen_start: () => void;
}

export type SyncInitInput = BufferSource | WebAssembly.Module;

/**
 * Instantiates the given `module`, which can either be bytes or
 * a precompiled `WebAssembly.Module`.
 *
 * @param {{ module: SyncInitInput }} module - Passing `SyncInitInput` directly is deprecated.
 *
 * @returns {InitOutput}
 */
export function initSync(module: { module: SyncInitInput } | SyncInitInput): InitOutput;

/**
 * If `module_or_path` is {RequestInfo} or {URL}, makes a request and
 * for everything else, calls `WebAssembly.instantiate` directly.
 *
 * @param {{ module_or_path: InitInput | Promise<InitInput> }} module_or_path - Passing `InitInput` directly is deprecated.
 *
 * @returns {Promise<InitOutput>}
 */
export default function __wbg_init (module_or_path?: { module_or_path: InitInput | Promise<InitInput> } | InitInput | Promise<InitInput>): Promise<InitOutput>;
