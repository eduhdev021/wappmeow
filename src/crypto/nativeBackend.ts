import { readFileSync } from 'node:fs'

import { toError } from '@util/primitives'

export interface NativeCryptoModule {
    readonly x25519ScalarMult?: (privateKey: Uint8Array, publicKey: Uint8Array) => Uint8Array
    readonly xeddsaSign?: (privateKey: Uint8Array, message: Uint8Array) => Uint8Array
    readonly xeddsaVerify?: (
        publicKey: Uint8Array,
        message: Uint8Array,
        signature: Uint8Array
    ) => boolean
}

const NAPI_PACKAGES = ['@eduh_dev021/wappmeow-native', '@zapo-js/native'] as const
const WASM_CANDIDATES = [
    {
        js: '@eduh_dev021/wappmeow-native/wasm/pkg/wappmeow_native_wasm.js',
        wasm: '@eduh_dev021/wappmeow-native/wasm/pkg/wappmeow_native_wasm_bg.wasm'
    },
    {
        js: '@eduh_dev021/wappmeow-native/wasm/pkg/zapo_native_wasm.js',
        wasm: '@eduh_dev021/wappmeow-native/wasm/pkg/zapo_native_wasm_bg.wasm'
    },
    {
        js: '@zapo-js/native/wasm/pkg/zapo_native_wasm.js',
        wasm: '@zapo-js/native/wasm/pkg/zapo_native_wasm_bg.wasm'
    }
] as const

interface WasmWebModule extends NativeCryptoModule {
    readonly initSync: (input: { readonly module: Uint8Array }) => unknown
}

function loadWasmBackend(): NativeCryptoModule {
    let lastError: unknown
    for (const candidate of WASM_CANDIDATES) {
        try {
            // eslint-disable-next-line @typescript-eslint/no-require-imports
            const mod = require(candidate.js) as WasmWebModule
            const wasmBytes = readFileSync(require.resolve(candidate.wasm))
            mod.initSync({ module: wasmBytes })
            return mod
        } catch (error) {
            lastError = error
            if (!isBackendAbsence('wasm', error)) throw error
        }
    }
    throw lastError ?? new Error("Cannot find module '@eduh_dev021/wappmeow-native'")
}

let cached: NativeCryptoModule | null | undefined

const ABSENCE_TOKENS = {
    napi: [
        "'@eduh_dev021/wappmeow-native'",
        "'@zapo-js/native'",
        'binding.js',
        'Cannot find native binding'
    ],
    wasm: [
        "'@eduh_dev021/wappmeow-native'",
        "'@zapo-js/native'",
        'wappmeow_native_wasm.js',
        'zapo_native_wasm.js'
    ]
} as const

export type NativeBackendKind = keyof typeof ABSENCE_TOKENS

export function isBackendAbsence(backend: NativeBackendKind, error: unknown): boolean {
    if (error instanceof ReferenceError) {
        return error.message.includes('require is not defined')
    }
    const { code, message } = (error ?? {}) as {
        readonly code?: unknown
        readonly message?: unknown
    }
    if (typeof message !== 'string') return false
    const notFound = code === 'MODULE_NOT_FOUND' || code === 'ERR_MODULE_NOT_FOUND'
    if (!notFound && !message.includes('Cannot find native binding')) return false
    return ABSENCE_TOKENS[backend].some((token) => message.includes(token))
}

function warnLoadFailure(backend: string, error: unknown): void {
    process.emitWarning('failed to load native crypto accelerator, falling back', {
        code: 'WAPPMEOW_NATIVE_LOAD_FAILED',
        detail: `${backend}: ${toError(error).message}`
    })
}

export function resolveNativeCryptoBackend(): NativeCryptoModule | null {
    if (cached !== undefined) return cached
    const backend = (
        process.env.WAPPMEOW_NATIVE_BACKEND ??
        process.env.ZAPO_NATIVE_BACKEND ??
        'auto'
    ).toLowerCase()
    cached = null
    if (backend === 'js' || backend === 'none' || backend === 'off') return cached
    if (backend === 'napi' || backend === 'auto') {
        for (const pkg of NAPI_PACKAGES) {
            try {
                // eslint-disable-next-line @typescript-eslint/no-require-imports
                cached = require(pkg) as NativeCryptoModule
                break
            } catch (error) {
                if (!isBackendAbsence('napi', error)) warnLoadFailure('napi', error)
            }
        }
    }
    if (cached === null && (backend === 'wasm' || backend === 'auto')) {
        try {
            cached = loadWasmBackend()
        } catch (error) {
            if (!isBackendAbsence('wasm', error)) warnLoadFailure('wasm', error)
        }
    }
    return cached
}
