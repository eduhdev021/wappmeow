import type { Readable } from 'node:stream'

import type { WaSendMessageContextInfo } from '@message/types'
import { proto, type Proto } from '@proto'

/**
 * Official `colorSchemeId` identifiers verified on WhatsApp Android, iOS, and Web.
 */
export const WA_OFFICIAL_COLOR_SCHEMES = Object.freeze([
    'Default-Blue@Minimal',
    'Default-Blue@Tonal@Minimal',
    'Emerald@Minimal',
    'Emerald@Tonal@Minimal',
    'Pink@Minimal',
    'Red@Minimal',
    'Royal-Blue@Minimal',
    'Tyrian-Purple@Minimal',
    'WhatsApp-Green@Minimal'
] as const)

export type WaOfficialColorSchemeId = (typeof WA_OFFICIAL_COLOR_SCHEMES)[number]

const COLOR_SCHEME_ALIASES: Readonly<Record<string, WaOfficialColorSchemeId>> = Object.freeze({
    'default-blue@tonal': 'Default-Blue@Tonal@Minimal',
    'default-blue': 'Default-Blue@Minimal',
    blue: 'Default-Blue@Minimal',
    'emerald@tonal': 'Emerald@Tonal@Minimal',
    emerald: 'Emerald@Minimal',
    'pink@tonal': 'Pink@Minimal',
    pink: 'Pink@Minimal',
    'red@tonal': 'Red@Minimal',
    red: 'Red@Minimal',
    'royal-blue@tonal': 'Royal-Blue@Minimal',
    'royal-blue': 'Royal-Blue@Minimal',
    royalblue: 'Royal-Blue@Minimal',
    'tyrian-purple@tonal': 'Tyrian-Purple@Minimal',
    'tyrian-purple': 'Tyrian-Purple@Minimal',
    purple: 'Tyrian-Purple@Minimal',
    'whatsapp-green@tonal': 'WhatsApp-Green@Minimal',
    'whatsapp-green': 'WhatsApp-Green@Minimal',
    green: 'WhatsApp-Green@Minimal'
})

/** Official stock wallpaper identifiers accepted by `ChatStockImageWallpaper`. */
export const WA_STOCK_WALLPAPER_IDS = Object.freeze([
    'wallpaper_1',
    'wallpaper_2',
    'wallpaper_3',
    'wallpaper_4',
    'wallpaper_5',
    'wallpaper_6'
] as const)

export type WaStockWallpaperId = (typeof WA_STOCK_WALLPAPER_IDS)[number]

export interface WaThemePalettePreset {
    readonly colorSchemeId: WaOfficialColorSchemeId
    readonly light: string
    readonly dark: string
    readonly doodleLight?: string
    readonly doodleDark?: string
    readonly isDoodleEnabled: boolean
}

/** Curated solid-color theme presets (Light + Dark ARGB + matching bubble color scheme). */
export const WA_THEME_PALETTES: Readonly<Record<string, WaThemePalettePreset>> = Object.freeze({
    CRIMSON_DARK: {
        colorSchemeId: 'Red@Minimal',
        light: '#DC2626',
        dark: '#1A0508',
        doodleLight: '#F87171',
        doodleDark: '#7F1D1D',
        isDoodleEnabled: true
    },
    CYBERPUNK: {
        colorSchemeId: 'Royal-Blue@Minimal',
        light: '#06B6D4',
        dark: '#090D16',
        doodleLight: '#F43F5E',
        doodleDark: '#0E7490',
        isDoodleEnabled: true
    },
    DRACULA: {
        colorSchemeId: 'Tyrian-Purple@Minimal',
        light: '#44475A',
        dark: '#282A36',
        doodleLight: '#BD93F9',
        doodleDark: '#6272A4',
        isDoodleEnabled: true
    },
    SAKURA: {
        colorSchemeId: 'Pink@Minimal',
        light: '#F9A8D4',
        dark: '#500724',
        doodleLight: '#FCE7F3',
        doodleDark: '#831843',
        isDoodleEnabled: true
    },
    MIDNIGHT: {
        colorSchemeId: 'Royal-Blue@Minimal',
        light: '#1E293B',
        dark: '#020617',
        doodleLight: '#475569',
        doodleDark: '#0F172A',
        isDoodleEnabled: false
    },
    OCEAN: {
        colorSchemeId: 'Default-Blue@Tonal@Minimal',
        light: '#0284C7',
        dark: '#082F49',
        doodleLight: '#7DD3FC',
        doodleDark: '#0369A1',
        isDoodleEnabled: true
    },
    LAVENDER: {
        colorSchemeId: 'Tyrian-Purple@Minimal',
        light: '#A78BFA',
        dark: '#2E1065',
        doodleLight: '#DDD6FE',
        doodleDark: '#5B21B6',
        isDoodleEnabled: true
    },
    AMBER: {
        colorSchemeId: 'WhatsApp-Green@Minimal',
        light: '#D97706',
        dark: '#451A03',
        doodleLight: '#FCD34D',
        doodleDark: '#92400E',
        isDoodleEnabled: true
    },
    FOREST: {
        colorSchemeId: 'Emerald@Tonal@Minimal',
        light: '#15803D',
        dark: '#052E16',
        doodleLight: '#86EFAC',
        doodleDark: '#166534',
        isDoodleEnabled: true
    },
    MONOCHROME: {
        colorSchemeId: 'Default-Blue@Minimal',
        light: '#4B5563',
        dark: '#111827',
        doodleLight: '#9CA3AF',
        doodleDark: '#1F2937',
        isDoodleEnabled: false
    }
})

export type WaThemePaletteName = keyof typeof WA_THEME_PALETTES

/**
 * Normalizes friendly or case-insensitive color scheme names into WhatsApp's
 * canonical `colorSchemeId` format (e.g. `'red'` -> `'Red@Minimal'`).
 */
export function normalizeColorSchemeId(raw?: string | null): string | undefined {
    if (!raw || typeof raw !== 'string') return undefined
    const trimmed = raw.trim()
    if (!trimmed) return undefined
    const lower = trimmed.toLowerCase()
    for (const scheme of WA_OFFICIAL_COLOR_SCHEMES) {
        if (scheme.toLowerCase() === lower) return scheme
    }
    const alias = COLOR_SCHEME_ALIASES[lower]
    if (alias) return alias
    return trimmed.includes('@') ? trimmed : `${trimmed}@Minimal`
}

/**
 * Converts a `#RGB`, `#RRGGBB`, `#AARRGGBB` hex string or numeric color into an
 * unsigned 32-bit `0xAARRGGBB` integer expected by `ChatSolidColorWallpaper`.
 */
export function hexToArgb(color: string | number | undefined, fallback = 0xff128c7e): number {
    if (typeof color === 'number' && Number.isFinite(color)) {
        return (color >= 0 && color <= 0xffffff ? 0xff000000 | color : color) >>> 0
    }
    if (typeof color !== 'string') return fallback >>> 0
    let hex = color.trim().replace(/^#/, '').replace(/^0x/i, '')
    if (hex.length === 3) {
        hex = hex
            .split('')
            .map((c) => c + c)
            .join('')
    }
    if (/^[0-9a-f]{6}$/i.test(hex)) {
        return (0xff000000 | Number.parseInt(hex, 16)) >>> 0
    }
    if (/^[0-9a-f]{8}$/i.test(hex)) {
        const parsed = Number.parseInt(hex, 16)
        return (Number.isFinite(parsed) ? parsed : fallback) >>> 0
    }
    return fallback >>> 0
}

/**
 * Clamps a wallpaper dim level (`0..1` float or `0..100` percentage) into `[0, 1]`.
 */
export function normalizeDimLevel(value?: number | string | null, fallback = 0): number {
    if (value === null || value === undefined || value === '') return fallback
    const raw =
        typeof value === 'string' ? Number(value.replace('%', '').replace(',', '.')) : Number(value)
    if (!Number.isFinite(raw)) return fallback
    const fraction = raw > 1 ? raw / 100 : raw
    return Math.max(0, Math.min(1, fraction))
}

/** Encrypted CDN wallpaper metadata carried inside `ChatCustomImageWallpaper`. */
export interface WaCustomWallpaperMetadata {
    readonly directPath: string
    readonly mediaKey: Uint8Array
    readonly fileEncSha256: Uint8Array
    readonly fileSha256: Uint8Array
    readonly dimLevel?: number
    readonly url?: string
}

export interface WaSolidColorWallpaperInput {
    /** Light-mode background (`#RRGGBB`, `#AARRGGBB`, or unsigned 32-bit ARGB). */
    readonly light?: string | number
    readonly backgroundLightArgb?: number
    /** Dark-mode background (`#RRGGBB`, `#AARRGGBB`, or unsigned 32-bit ARGB). */
    readonly dark?: string | number
    readonly backgroundDarkArgb?: number
    /** Light-mode WhatsApp doodle overlay color. */
    readonly doodleLight?: string | number
    readonly doodleLightArgb?: number
    /** Dark-mode WhatsApp doodle overlay color. */
    readonly doodleDark?: string | number
    readonly doodleDarkArgb?: number
    /** Defaults to `true`. */
    readonly isDoodleEnabled?: boolean
}

export interface WaStockImageWallpaperInput {
    readonly id: WaStockWallpaperId | (string & {})
    readonly dimLevel?: number
}

export interface WaDefaultWallpaperInput {
    readonly isDoodleEnabled?: boolean
}

/**
 * High-level Chat Theme configuration accepted by `client.message.sendTheme(...)`
 * and `client.message.send(to, { type: 'theme', ... })`.
 */
export interface WaChatThemeInput {
    /** Reset the chat back to WhatsApp's default theme. */
    readonly clearTheme?: boolean
    /** Bubble color scheme (`'Red@Minimal'`, `'Royal-Blue@Minimal'`, `'pink'`, ...). */
    readonly colorSchemeId?: WaOfficialColorSchemeId | (string & {})
    /** Named solid-color palette preset (e.g. `'CRIMSON_DARK'`, `'DRACULA'`, `'CYBERPUNK'`). */
    readonly palette?: WaThemePaletteName | (string & {})
    /** Raw HD wallpaper media (`Uint8Array`, file path, or `Readable`) auto-uploaded to `/mms/chat-wallpaper-image`. */
    readonly media?: Uint8Array | string | Readable
    /** Pre-uploaded custom wallpaper metadata (reuses an existing CDN upload without re-uploading). */
    readonly customImage?: WaCustomWallpaperMetadata
    /** Dim level (`0..1` or `0..100`) applied to `media`, `customImage`, or `stockImage`. */
    readonly dimLevel?: number
    /** Solid ARGB background configuration (light/dark + optional doodle colors). */
    readonly solidColor?: WaSolidColorWallpaperInput
    /** Built-in WhatsApp stock wallpaper (`'wallpaper_1'` .. `'wallpaper_6'`). */
    readonly stockImage?: WaStockImageWallpaperInput | WaStockWallpaperId
    /** Classic WhatsApp default wallpaper with optional doodle toggle. */
    readonly defaultWallpaper?: boolean | WaDefaultWallpaperInput
    /** Explicit millisecond timestamp; defaults to `serverClock.nowMs()` / `Date.now()`. */
    readonly settingTimestampMs?: number
}

export interface WaSendThemeMessage extends WaSendMessageContextInfo, WaChatThemeInput {
    readonly type: 'theme'
}

/**
 * Builds a canonical `ProtocolMessage` (`type = CHAT_THEME_SETTING = 34`) from a
 * {@link WaChatThemeInput} and optional resolved {@link WaCustomWallpaperMetadata}.
 *
 * On the wire, `@eduh_dev021/wappmeow` automatically tags this message with
 * `<message type="media">` and `<enc mediatype="chat_theme">` across 1:1 Signal
 * fanout, LID sessions, group Sender-Key stanzas, and retry receipts.
 */
export function buildChatThemeMessage(
    input: WaChatThemeInput,
    uploadedCustomImage?: WaCustomWallpaperMetadata,
    nowMs = Date.now()
): Proto.IMessage {
    const settingTimestampMs = input.settingTimestampMs ?? nowMs

    if (input.clearTheme === true) {
        return {
            protocolMessage: {
                type: proto.Message.ProtocolMessage.Type.CHAT_THEME_SETTING,
                chatThemeSetting: {
                    settingTimestampMs,
                    clearTheme: true
                }
            }
        }
    }

    const preset = input.palette
        ? WA_THEME_PALETTES[input.palette.trim().toUpperCase()]
        : undefined
    const scheme = normalizeColorSchemeId(input.colorSchemeId ?? preset?.colorSchemeId)
    const chatThemeSetting: Proto.Message.IChatThemeSetting = {
        settingTimestampMs,
        ...(scheme ? { colorSchemeId: scheme } : {})
    }

    const customMeta = uploadedCustomImage ?? input.customImage
    if (customMeta) {
        chatThemeSetting.customImage = {
            directPath: customMeta.directPath,
            mediaKey: customMeta.mediaKey,
            fileEncSha256: customMeta.fileEncSha256,
            fileSha256: customMeta.fileSha256,
            dimLevel: normalizeDimLevel(input.dimLevel ?? customMeta.dimLevel, 0)
        }
    } else if (input.stockImage) {
        const stockObj =
            typeof input.stockImage === 'string'
                ? { id: input.stockImage, dimLevel: input.dimLevel }
                : input.stockImage
        chatThemeSetting.stockImage = {
            stockImageId: String(stockObj.id || 'wallpaper_1'),
            dimLevel: normalizeDimLevel(stockObj.dimLevel ?? input.dimLevel, 0.1)
        }
    } else if (input.solidColor || preset) {
        const src = input.solidColor
        const solid: Proto.Message.IChatSolidColorWallpaper = {
            backgroundLightArgb: hexToArgb(
                src?.backgroundLightArgb ?? src?.light ?? preset?.light,
                0xff128c7e
            ),
            backgroundDarkArgb: hexToArgb(
                src?.backgroundDarkArgb ?? src?.dark ?? preset?.dark,
                0xff075e54
            ),
            isDoodleEnabled: src?.isDoodleEnabled ?? preset?.isDoodleEnabled ?? true
        }
        const dLight = src?.doodleLightArgb ?? src?.doodleLight ?? preset?.doodleLight
        const dDark = src?.doodleDarkArgb ?? src?.doodleDark ?? preset?.doodleDark
        if (dLight !== undefined) solid.doodleLightArgb = hexToArgb(dLight)
        if (dDark !== undefined) solid.doodleDarkArgb = hexToArgb(dDark)
        chatThemeSetting.solidColor = solid
    } else if (
        input.defaultWallpaper === true ||
        (input.defaultWallpaper && typeof input.defaultWallpaper === 'object')
    ) {
        const isDoodleEnabled =
            typeof input.defaultWallpaper === 'object'
                ? input.defaultWallpaper.isDoodleEnabled !== false
                : true
        chatThemeSetting.defaultWallpaper = { isDoodleEnabled }
    }

    return {
        protocolMessage: {
            type: proto.Message.ProtocolMessage.Type.CHAT_THEME_SETTING,
            chatThemeSetting
        }
    }
}
