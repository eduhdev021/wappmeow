import { toProxyDispatcher } from '@transport/proxy'
import type { WaProxyTransport } from '@transport/types'
import { toError } from '@util/primitives'

const DEFAULT_USER_AGENT =
    'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
const DEFAULT_MOBILE_USER_AGENT =
    'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'
const DEFAULT_TIMEOUT_MS = 10_000

/** Official WhatsApp build validity window (~60 days after release). */
const WA_BUILD_VALIDITY_MS = 60 * 24 * 60 * 60 * 1_000

/**
 * Primary public WhatsApp Web version & validity registry page
 * (maintained by WPPConnect / `wa-version` with release & expiration timestamps).
 */
export const WPPCONNECT_VERSIONS_URL = 'https://wppconnect.io/pt-BR/whatsapp-versions/'

/**
 * Backing JSON feed behind `wppconnect.io/pt-BR/whatsapp-versions/`.
 */
export const WPPCONNECT_JSON_URL =
    'https://raw.githubusercontent.com/wppconnect-team/wa-version/main/versions.json'

/**
 * Direct WhatsApp Web service worker fallback (`client_revision`).
 */
export const WA_WEB_SW_JS_URL = 'https://web.whatsapp.com/sw.js'

/**
 * Primary Android WhatsApp listing embedding the live 4-part `2.YY.WW.RR`
 * build and ISO `"datePublished"` metadata.
 */
export const APKPURE_ANDROID_URL = 'https://apkpure.com/whatsapp-messenger/com.whatsapp'

/**
 * Secondary official Google Play listing fallback for WhatsApp Android.
 */
export const GOOGLE_PLAY_ANDROID_URL =
    'https://play.google.com/store/apps/details?id=com.whatsapp&hl=en&gl=US'

const CLIENT_REVISION_PATTERN = /\\?"client_revision\\?":\s*(\d+)/
const WPPCONNECT_ARTICLE_PATTERN = /<article\b[^>]*>([\s\S]*?)<\/article>/gi
const WPPCONNECT_VERSION_PATTERN = /\b(2\.3000\.(\d+)(?:-(alpha|beta|stable))?)\b/i
const WPPCONNECT_CHANNEL_TAG_PATTERN =
    /<span[^>]*class="[^"]*channel[^"]*"[^>]*>\s*(alpha|beta|stable)\s*<\/span>/i
const TIME_DATETIME_PATTERN = /<time\b[^>]*datetime="([^"]+)"[^>]*>/gi

/**
 * Matches a WhatsApp for Android version (`2.YY.WW.RR`, 4 dotted numeric parts).
 */
const MOBILE_VERSION_PATTERN = /\b(2(?:\.\d{1,4}){3})\b/g
const JSON_LD_DATE_PUBLISHED_PATTERN = /"datePublished"\s*:\s*"(\d{4}-\d{2}-\d{2}(?:T[^"]+)?)"/i

export type WaWebVersionChannel = 'alpha' | 'beta' | 'stable'
export type WaWebVersionSource = 'wppconnect' | 'wa-version-json' | 'whatsapp-sw' | 'custom'
export type WaMobileVersionSource = 'apkpure' | 'google-play' | 'custom'

/** Options shared by the Web and Mobile version fetchers. */
export interface WaFetchVersionOptions {
    /**
     * Proxy transport. Only undici-style `WaProxyDispatcher` is honored –
     * the global `fetch` does not consume `http.Agent`.
     */
    readonly proxy?: WaProxyTransport
    /** Request timeout (ms) per source. Defaults to 10s. */
    readonly timeoutMs?: number
    /** External abort signal. */
    readonly signal?: AbortSignal
    /** Override the request user-agent. */
    readonly userAgent?: string
    /** Extra request headers (merged on top of defaults). */
    readonly headers?: Readonly<Record<string, string>>
    /**
     * Override the `fetch` implementation. Lets tests inject a stub without
     * monkey-patching `globalThis.fetch`. Defaults to `globalThis.fetch`.
     */
    readonly fetch?: typeof fetch
    /**
     * When `false` (default), versions whose `expiresAt` timestamp has already
     * passed are rejected/skipped so expired builds are never used. Set `true`
     * only when inspecting historical builds.
     */
    readonly allowExpired?: boolean
    /**
     * Reference clock (`Date` or epoch ms) used when validating `expiresAt`.
     * Defaults to `Date.now()`.
     */
    readonly now?: number | Date
}

export interface WaFetchLatestWebVersionOptions extends WaFetchVersionOptions {
    /**
     * Which upstream source to query:
     * - `'auto'` (default): tries `https://wppconnect.io/pt-BR/whatsapp-versions/`
     *   first (with expiration/validity check), then falls back to `wa-version`
     *   JSON, and finally `https://web.whatsapp.com/sw.js`.
     * - `'wppconnect'`: only `https://wppconnect.io/pt-BR/whatsapp-versions/`.
     * - `'wa-version-json'`: only `wppconnect-team/wa-version` `versions.json`.
     * - `'whatsapp-sw'`: only `https://web.whatsapp.com/sw.js`.
     */
    readonly source?: 'auto' | 'wppconnect' | 'wa-version-json' | 'whatsapp-sw'
    /** Custom URL override (parses WPPConnect HTML, `versions.json`, or `sw.js`). */
    readonly url?: string
    /** Filter by release channel (`'alpha' | 'beta' | 'stable' | 'any'`). Defaults to `'any'`. */
    readonly channel?: WaWebVersionChannel | 'any'
}

export interface WaFetchLatestMobileVersionOptions extends WaFetchVersionOptions {
    /**
     * Which upstream Android source to query:
     * - `'auto'` (default): tries APKPure (`2.YY.WW.RR` + `datePublished` validity),
     *   then falls back to Google Play Store.
     * - `'apkpure'`: only APKPure.
     * - `'google-play'`: only Google Play Store.
     */
    readonly source?: 'auto' | 'apkpure' | 'google-play'
    /**
     * Override the page URL to scrape. Provide your own mirror if needed.
     */
    readonly url?: string
    /**
     * Override the version-extraction regex. Must expose the 4-part version
     * string in capture group 1.
     */
    readonly versionPattern?: RegExp
}

export interface WaLatestWebVersion {
    /** Clean numeric version string (`2.3000.x`) accepted by `WaClientOptions.version`. */
    readonly version: string
    /** Raw tag with channel suffix when present (e.g. `2.3000.1056670190-alpha`). */
    readonly rawVersion: string
    /** Parsed numeric parts (`[2, 3000, revision]`). */
    readonly parts: readonly [number, number, number]
    /** Release channel (`'alpha' | 'beta' | 'stable'`). */
    readonly channel: WaWebVersionChannel
    /** ISO-8601 release timestamp when known (`null` if unavailable). */
    readonly releasedAt: string | null
    /** ISO-8601 expiration/validity timestamp (`null` if unavailable). */
    readonly expiresAt: string | null
    /** `true` when `expiresAt` is in the past relative to `now`. */
    readonly isExpired: boolean
    /** Upstream source that supplied this version. */
    readonly source: WaWebVersionSource
}

export interface WaLatestMobileVersion {
    /**
     * 4-part Android app version (`2.YY.WW.RR`, e.g. `2.26.46.82`) accepted by
     * `WaMobileTransportDeviceInfo.appVersion` and `WaClientOptions.version`.
     */
    readonly version: string
    /** Parsed numeric parts (always four elements). */
    readonly parts: readonly [number, number, number, number]
    /** ISO-8601 release timestamp (from page metadata or `2.YY.WW.RR` build week). */
    readonly releasedAt: string | null
    /** ISO-8601 expiration/validity timestamp (~60 days after release). */
    readonly expiresAt: string | null
    /** `true` when `expiresAt` is in the past relative to `now`. */
    readonly isExpired: boolean
    /** Upstream source that supplied this version. */
    readonly source: WaMobileVersionSource
}

function resolveNowMs(now: number | Date | undefined): number {
    if (now === undefined) return Date.now()
    return now instanceof Date ? now.getTime() : now
}

/**
 * Checks whether an ISO-8601 `expiresAt` timestamp has already expired relative
 * to `now` (defaults to `Date.now()`). Returns `false` when `expiresAt` is
 * `null`/`undefined` or unparseable.
 */
export function isWaVersionExpired(
    expiresAt: string | null | undefined,
    now?: number | Date
): boolean {
    if (!expiresAt) return false
    const expMs = Date.parse(expiresAt)
    if (!Number.isFinite(expMs)) return false
    return expMs <= resolveNowMs(now)
}

function normalizeIsoTimestamp(raw: string | null | undefined): string | null {
    if (!raw) return null
    const trimmed = raw.trim()
    if (!trimmed) return null
    const normalized = /^\d{4}-\d{2}-\d{2}$/.test(trimmed) ? `${trimmed}T00:00:00.000Z` : trimmed
    const ms = Date.parse(normalized)
    if (!Number.isFinite(ms)) return null
    return new Date(ms).toISOString()
}

function addValidityWindow(releasedIso: string | null): string | null {
    if (!releasedIso) return null
    const ms = Date.parse(releasedIso)
    if (!Number.isFinite(ms)) return null
    return new Date(ms + WA_BUILD_VALIDITY_MS).toISOString()
}

/**
 * Estimates the release timestamp of a WhatsApp Android `2.YY.WW.RR` version
 * from its embedded year (`2000 + YY`) and week (`WW`, 1..53) when a page does
 * not expose an explicit `"datePublished"` metadata field.
 */
function estimateAndroidReleaseIso(
    parts: readonly [number, number, number, number]
): string | null {
    const [, yy, ww] = parts
    if (yy < 20 || yy > 99 || ww < 1 || ww > 53) {
        return null
    }
    const year = 2000 + yy
    // ISO week 1 contains Jan 4th; end of week gives a conservative release anchor.
    const jan4Utc = Date.UTC(year, 0, 4)
    const jan4Day = new Date(jan4Utc).getUTCDay() || 7
    const week1Monday = jan4Utc - (jan4Day - 1) * 86_400_000
    const weekEndUtc = week1Monday + ((ww - 1) * 7 + 5) * 86_400_000
    return new Date(weekEndUtc).toISOString()
}

async function fetchSourceText(
    url: string,
    label: string,
    defaultHeaders: Readonly<Record<string, string>>,
    options: WaFetchVersionOptions,
    fallbackUserAgent = DEFAULT_USER_AGENT
): Promise<string> {
    const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS
    const dispatcher = toProxyDispatcher(options.proxy)
    const fetchImpl = options.fetch ?? fetch

    const controller = new AbortController()
    const timer = setTimeout(
        () => controller.abort(new Error(`fetch ${label} timed out after ${timeoutMs}ms`)),
        timeoutMs
    )
    timer.unref?.()

    let onExternalAbort: (() => void) | null = null
    const externalSignal = options.signal
    if (externalSignal) {
        if (externalSignal.aborted) {
            controller.abort(externalSignal.reason)
        } else {
            onExternalAbort = () => controller.abort(externalSignal.reason)
            externalSignal.addEventListener('abort', onExternalAbort, { once: true })
        }
    }

    try {
        const headers: Record<string, string> = {
            ...defaultHeaders,
            'user-agent': options.userAgent ?? fallbackUserAgent
        }
        if (options.headers) {
            for (const key in options.headers) {
                headers[key.toLowerCase()] = options.headers[key]
            }
        }
        const init: RequestInit = {
            method: 'GET',
            headers,
            signal: controller.signal
        }
        if (dispatcher) {
            ;(init as { dispatcher?: unknown }).dispatcher = dispatcher
        }

        let response: Response
        try {
            response = await fetchImpl(url, init)
        } catch (error) {
            throw new Error(`failed to fetch ${label}: ${toError(error).message}`)
        }
        if (!response.ok) {
            throw new Error(`failed to fetch ${label}: http ${response.status}`)
        }
        return await response.text()
    } finally {
        clearTimeout(timer)
        if (externalSignal && onExternalAbort) {
            externalSignal.removeEventListener('abort', onExternalAbort)
        }
    }
}

function parseChannel(raw: string | undefined, betaFlag?: boolean): WaWebVersionChannel {
    const lower = raw?.toLowerCase()
    if (lower === 'alpha') return 'alpha'
    if (lower === 'beta') return 'beta'
    if (lower === 'stable') return 'stable'
    return betaFlag ? 'beta' : 'stable'
}

/**
 * Parses all version entries from `https://wppconnect.io/pt-BR/whatsapp-versions/` HTML.
 */
function parseWppConnectHtmlEntries(
    html: string,
    nowMs: number,
    sourceLabel: WaWebVersionSource = 'wppconnect'
): WaLatestWebVersion[] {
    const entries: WaLatestWebVersion[] = []
    const seenRevisions = new Set<number>()

    WPPCONNECT_ARTICLE_PATTERN.lastIndex = 0
    let articleMatch: RegExpExecArray | null
    while ((articleMatch = WPPCONNECT_ARTICLE_PATTERN.exec(html)) !== null) {
        const cardHtml = articleMatch[1]
        const verMatch = WPPCONNECT_VERSION_PATTERN.exec(cardHtml)
        if (!verMatch?.[2]) continue

        const revision = Number.parseInt(verMatch[2], 10)
        if (!Number.isSafeInteger(revision) || revision <= 0 || seenRevisions.has(revision)) {
            continue
        }

        const tagChannel = WPPCONNECT_CHANNEL_TAG_PATTERN.exec(cardHtml)?.[1]
        const channel = parseChannel(tagChannel ?? verMatch[3])

        const times: string[] = []
        TIME_DATETIME_PATTERN.lastIndex = 0
        let timeMatch: RegExpExecArray | null
        while ((timeMatch = TIME_DATETIME_PATTERN.exec(cardHtml)) !== null) {
            const iso = normalizeIsoTimestamp(timeMatch[1])
            if (iso) times.push(iso)
        }

        const releasedAt = times[0] ?? null
        const expiresAt = times[1] ?? addValidityWindow(releasedAt)
        const isExpired = isWaVersionExpired(expiresAt, nowMs)

        seenRevisions.add(revision)
        entries.push({
            version: `2.3000.${revision}`,
            rawVersion: verMatch[1],
            parts: [2, 3000, revision],
            channel,
            releasedAt,
            expiresAt,
            isExpired,
            source: sourceLabel
        })
    }

    if (entries.length === 0) {
        const heroMatch = WPPCONNECT_VERSION_PATTERN.exec(html)
        if (heroMatch?.[2]) {
            const revision = Number.parseInt(heroMatch[2], 10)
            if (Number.isSafeInteger(revision) && revision > 0) {
                entries.push({
                    version: `2.3000.${revision}`,
                    rawVersion: heroMatch[1],
                    parts: [2, 3000, revision],
                    channel: parseChannel(heroMatch[3]),
                    releasedAt: null,
                    expiresAt: null,
                    isExpired: false,
                    source: sourceLabel
                })
            }
        }
    }

    entries.sort((a, b) => b.parts[2] - a.parts[2])
    return entries
}

interface WaVersionRegistryJson {
    readonly currentVersion?: string | null
    readonly currentAlpha?: string | null
    readonly currentBeta?: string | null
    readonly versions?: ReadonlyArray<{
        readonly version?: string
        readonly beta?: boolean
        readonly released?: string
        readonly expire?: string
    }>
}

function parseWaVersionJsonEntries(
    text: string,
    nowMs: number,
    sourceLabel: WaWebVersionSource = 'wa-version-json'
): WaLatestWebVersion[] {
    let parsed: WaVersionRegistryJson
    try {
        parsed = JSON.parse(text) as WaVersionRegistryJson
    } catch {
        return []
    }
    if (!parsed || typeof parsed !== 'object') return []

    const entries: WaLatestWebVersion[] = []
    const seen = new Set<number>()

    if (Array.isArray(parsed.versions)) {
        for (const item of parsed.versions) {
            if (!item?.version) continue
            const m = WPPCONNECT_VERSION_PATTERN.exec(item.version)
            if (!m?.[2]) continue
            const revision = Number.parseInt(m[2], 10)
            if (!Number.isSafeInteger(revision) || revision <= 0 || seen.has(revision)) continue
            const releasedAt = normalizeIsoTimestamp(item.released)
            const expiresAt = normalizeIsoTimestamp(item.expire) ?? addValidityWindow(releasedAt)
            seen.add(revision)
            entries.push({
                version: `2.3000.${revision}`,
                rawVersion: m[1],
                parts: [2, 3000, revision],
                channel: parseChannel(m[3], item.beta),
                releasedAt,
                expiresAt,
                isExpired: isWaVersionExpired(expiresAt, nowMs),
                source: sourceLabel
            })
        }
    }

    for (const candidate of [parsed.currentVersion, parsed.currentAlpha, parsed.currentBeta]) {
        if (!candidate) continue
        const m = WPPCONNECT_VERSION_PATTERN.exec(candidate)
        if (!m?.[2]) continue
        const revision = Number.parseInt(m[2], 10)
        if (!Number.isSafeInteger(revision) || revision <= 0 || seen.has(revision)) continue
        seen.add(revision)
        entries.push({
            version: `2.3000.${revision}`,
            rawVersion: m[1],
            parts: [2, 3000, revision],
            channel: parseChannel(m[3]),
            releasedAt: null,
            expiresAt: null,
            isExpired: false,
            source: sourceLabel
        })
    }

    entries.sort((a, b) => b.parts[2] - a.parts[2])
    return entries
}

function parseSwJsEntry(
    body: string,
    nowMs: number,
    sourceLabel: WaWebVersionSource = 'whatsapp-sw'
): WaLatestWebVersion | null {
    const match = CLIENT_REVISION_PATTERN.exec(body)
    if (!match?.[1]) return null
    const revision = Number.parseInt(match[1], 10)
    if (!Number.isSafeInteger(revision) || revision <= 0) {
        throw new Error(`invalid client_revision in sw.js: ${match[1]}`)
    }
    const releasedAt = new Date(nowMs).toISOString()
    const expiresAt = addValidityWindow(releasedAt)
    return {
        version: `2.3000.${revision}`,
        rawVersion: `2.3000.${revision}`,
        parts: [2, 3000, revision],
        channel: 'stable',
        releasedAt,
        expiresAt,
        isExpired: false,
        source: sourceLabel
    }
}

function selectWebVersionEntry(
    entries: readonly WaLatestWebVersion[],
    options: WaFetchLatestWebVersionOptions
): WaLatestWebVersion {
    const channelFilter = options.channel && options.channel !== 'any' ? options.channel : null
    const filtered = channelFilter ? entries.filter((e) => e.channel === channelFilter) : entries
    if (filtered.length === 0) {
        throw new Error(
            channelFilter
                ? `no WhatsApp Web version found for channel "${channelFilter}"`
                : 'no WhatsApp Web version found in response'
        )
    }
    if (options.allowExpired === true) {
        return filtered[0]
    }
    const valid = filtered.find((e) => !e.isExpired)
    if (!valid) {
        const latest = filtered[0]
        throw new Error(
            `all WhatsApp Web versions in source are expired (latest ${latest.rawVersion} expired at ${latest.expiresAt})`
        )
    }
    return valid
}

/**
 * Fetches the full WhatsApp Web version history (with `releasedAt`, `expiresAt`
 * validity dates, `isExpired`, and `channel`) from
 * `https://wppconnect.io/pt-BR/whatsapp-versions/` (with automatic fallback to
 * the backing `wppconnect-team/wa-version` JSON feed).
 */
export async function fetchWaWebVersionHistory(
    options: WaFetchLatestWebVersionOptions = {}
): Promise<readonly WaLatestWebVersion[]> {
    const nowMs = resolveNowMs(options.now)
    const channelFilter = options.channel && options.channel !== 'any' ? options.channel : null
    const filterEntries = (list: WaLatestWebVersion[]): readonly WaLatestWebVersion[] => {
        const byChannel = channelFilter ? list.filter((e) => e.channel === channelFilter) : list
        return options.allowExpired === true ? byChannel : byChannel.filter((e) => !e.isExpired)
    }

    if (options.url) {
        const text = await fetchSourceText(
            options.url,
            'wa-web custom version url',
            { accept: 'text/html,application/json;q=0.9,*/*;q=0.8' },
            options
        )
        const entries =
            parseWaVersionJsonEntries(text, nowMs, 'custom').length > 0
                ? parseWaVersionJsonEntries(text, nowMs, 'custom')
                : parseWppConnectHtmlEntries(text, nowMs, 'custom')
        return filterEntries(entries)
    }

    try {
        const html = await fetchSourceText(
            WPPCONNECT_VERSIONS_URL,
            'wppconnect whatsapp-versions',
            {
                accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
                'accept-language': 'pt-BR,pt;q=0.9,en-US;q=0.8,en;q=0.7'
            },
            options
        )
        const entries = parseWppConnectHtmlEntries(html, nowMs, 'wppconnect')
        if (entries.length > 0) {
            return filterEntries(entries)
        }
    } catch (error) {
        if (options.signal?.aborted || options.source === 'wppconnect') {
            throw error
        }
    }

    const jsonText = await fetchSourceText(
        WPPCONNECT_JSON_URL,
        'wa-version versions.json',
        { accept: 'application/json,text/plain;q=0.9,*/*;q=0.8' },
        options
    )
    return filterEntries(parseWaVersionJsonEntries(jsonText, nowMs, 'wa-version-json'))
}

/**
 * Fetches the latest **valid (non-expired)** WhatsApp Web version.
 *
 * By default (`source: 'auto'`), pulls directly from
 * **`https://wppconnect.io/pt-BR/whatsapp-versions/`** and validates each
 * build's `Expiração` (`expiresAt`) timestamp so expired versions are skipped
 * automatically. Falls back to `wppconnect-team/wa-version` (`versions.json`)
 * and finally `https://web.whatsapp.com/sw.js` if unreachable.
 *
 * @example
 * const latest = await fetchLatestWaWebVersion()
 * console.log(latest.version, latest.expiresAt, latest.isExpired)
 * const client = new WaClient({ store, sessionId, version: latest.version })
 */
export async function fetchLatestWaWebVersion(
    options: WaFetchLatestWebVersionOptions = {}
): Promise<WaLatestWebVersion> {
    const nowMs = resolveNowMs(options.now)
    const source = options.source ?? 'auto'

    if (options.url) {
        const body = await fetchSourceText(
            options.url,
            'wa-web custom version url',
            { accept: 'text/html,application/json;q=0.9,*/*;q=0.8' },
            options
        )
        const jsonEntries = parseWaVersionJsonEntries(body, nowMs, 'custom')
        if (jsonEntries.length > 0) return selectWebVersionEntry(jsonEntries, options)
        const htmlEntries = parseWppConnectHtmlEntries(body, nowMs, 'custom')
        if (htmlEntries.length > 0) return selectWebVersionEntry(htmlEntries, options)
        const swEntry = parseSwJsEntry(body, nowMs, 'custom')
        if (swEntry) return swEntry
        throw new Error('WhatsApp Web version not found in custom url response')
    }

    const errors: Error[] = []

    if (source === 'auto' || source === 'wppconnect') {
        try {
            const html = await fetchSourceText(
                WPPCONNECT_VERSIONS_URL,
                'wppconnect whatsapp-versions',
                {
                    accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
                    'accept-language': 'pt-BR,pt;q=0.9,en-US;q=0.8,en;q=0.7'
                },
                options
            )
            const htmlEntries = parseWppConnectHtmlEntries(html, nowMs, 'wppconnect')
            if (htmlEntries.length > 0) {
                return selectWebVersionEntry(htmlEntries, options)
            }
            // Support unit tests or proxies returning sw.js / versions.json directly
            if (source === 'auto') {
                const jsonFallback = parseWaVersionJsonEntries(html, nowMs, 'wa-version-json')
                if (jsonFallback.length > 0) {
                    return selectWebVersionEntry(jsonFallback, options)
                }
                const swFallback = parseSwJsEntry(html, nowMs, 'whatsapp-sw')
                if (swFallback) {
                    return swFallback
                }
            }
            throw new Error('WhatsApp Web version not found in wppconnect response')
        } catch (error) {
            const err = toError(error)
            if (options.signal?.aborted || source === 'wppconnect') {
                throw err
            }
            errors.push(err)
        }
    }

    if (source === 'auto' || source === 'wa-version-json') {
        try {
            const jsonText = await fetchSourceText(
                WPPCONNECT_JSON_URL,
                'wa-version versions.json',
                { accept: 'application/json,text/plain;q=0.9,*/*;q=0.8' },
                options
            )
            const jsonEntries = parseWaVersionJsonEntries(jsonText, nowMs, 'wa-version-json')
            if (jsonEntries.length > 0) {
                return selectWebVersionEntry(jsonEntries, options)
            }
            throw new Error('WhatsApp Web version not found in versions.json response')
        } catch (error) {
            const err = toError(error)
            if (options.signal?.aborted || source === 'wa-version-json') {
                throw err
            }
            errors.push(err)
        }
    }

    try {
        const swBody = await fetchSourceText(
            WA_WEB_SW_JS_URL,
            'sw.js',
            { 'sec-fetch-site': 'none' },
            options
        )
        const swEntry = parseSwJsEntry(swBody, nowMs, 'whatsapp-sw')
        if (!swEntry) {
            throw new Error('client_revision not found in sw.js response')
        }
        return swEntry
    } catch (error) {
        const err = toError(error)
        if (source === 'whatsapp-sw' || errors.length === 0) {
            throw err
        }
        throw new Error(
            `all WhatsApp Web version sources failed (${[...errors, err]
                .map((e) => e.message)
                .join('; ')})`
        )
    }
}

function compareMobileParts(
    a: readonly [number, number, number, number],
    b: readonly [number, number, number, number]
): number {
    for (let i = 0; i < 4; i += 1) {
        if (a[i] !== b[i]) return b[i] - a[i]
    }
    return 0
}

function parseMobileCandidatesFromBody(
    body: string,
    pattern: RegExp,
    sourceLabel: WaMobileVersionSource,
    nowMs: number
): WaLatestMobileVersion[] {
    const flags = pattern.flags.includes('g') ? pattern.flags : `${pattern.flags}g`
    const globalRegex = new RegExp(pattern.source, flags)

    const explicitDateMatch = JSON_LD_DATE_PUBLISHED_PATTERN.exec(body)
    let explicitReleasedAt = normalizeIsoTimestamp(explicitDateMatch?.[1])
    if (!explicitReleasedAt) {
        TIME_DATETIME_PATTERN.lastIndex = 0
        const firstTime = TIME_DATETIME_PATTERN.exec(body)?.[1]
        explicitReleasedAt = normalizeIsoTimestamp(firstTime)
    }

    const candidates: WaLatestMobileVersion[] = []
    const seen = new Set<string>()
    let match: RegExpExecArray | null
    let index = 0

    while ((match = globalRegex.exec(body)) !== null) {
        const version = match[1]
        if (!version || seen.has(version)) continue
        const parts = version.split('.').map((part) => Number.parseInt(part, 10))
        if (parts.length !== 4 || parts.some((part) => !Number.isSafeInteger(part) || part < 0)) {
            continue
        }
        const tuple = parts as [number, number, number, number]
        // Explicit page metadata applies to the primary/top release on the listing
        const releasedAt =
            index === 0 && explicitReleasedAt ? explicitReleasedAt : estimateAndroidReleaseIso(tuple)
        const expiresAt = addValidityWindow(releasedAt)
        const isExpired = isWaVersionExpired(expiresAt, nowMs)

        seen.add(version)
        candidates.push({
            version,
            parts: tuple,
            releasedAt,
            expiresAt,
            isExpired,
            source: sourceLabel
        })
        index += 1
    }

    candidates.sort((a, b) => compareMobileParts(a.parts, b.parts))
    return candidates
}

/**
 * Fetches the latest **valid (non-expired)** WhatsApp for Android 4-part app
 * version (`2.YY.WW.RR`) suitable for `WaMobileTransportDeviceInfo.appVersion`
 * or `WaClientOptions.version` on mobile sessions.
 *
 * Queries APKPure first (which embeds the live `2.YY.WW.RR` release and ISO
 * `"datePublished"` date) and falls back to the official Google Play Store
 * listing, validating the 60-day build expiration window automatically.
 *
 * @example
 * const latest = await fetchLatestWaMobileVersion()
 * console.log(latest.version, latest.expiresAt, latest.isExpired)
 * const deviceInfo = { ...baseDeviceInfo, appVersion: latest.version }
 */
export async function fetchLatestWaMobileVersion(
    options: WaFetchLatestMobileVersionOptions = {}
): Promise<WaLatestMobileVersion> {
    const nowMs = resolveNowMs(options.now)
    const versionPattern = options.versionPattern ?? MOBILE_VERSION_PATTERN
    const defaultHeaders = {
        accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'accept-language': 'en-US,en;q=0.9'
    }

    if (options.url) {
        const body = await fetchSourceText(
            options.url,
            'wa-mobile version page',
            defaultHeaders,
            options,
            DEFAULT_MOBILE_USER_AGENT
        )
        const candidates = parseMobileCandidatesFromBody(body, versionPattern, 'custom', nowMs)
        if (candidates.length === 0) {
            throw new Error('wa-mobile version not found in page response')
        }
        if (options.allowExpired === true) return candidates[0]
        const valid = candidates.find((c) => !c.isExpired)
        if (!valid) {
            throw new Error(
                `wa-mobile version ${candidates[0].version} is expired (expiresAt: ${candidates[0].expiresAt})`
            )
        }
        return valid
    }

    const source = options.source ?? 'auto'
    const sourcesToTry: ReadonlyArray<{ url: string; label: string; kind: WaMobileVersionSource }> =
        source === 'apkpure'
            ? [{ url: APKPURE_ANDROID_URL, label: 'wa-mobile apkpure page', kind: 'apkpure' }]
            : source === 'google-play'
              ? [
                    {
                        url: GOOGLE_PLAY_ANDROID_URL,
                        label: 'wa-mobile google-play page',
                        kind: 'google-play'
                    }
                ]
              : [
                    { url: APKPURE_ANDROID_URL, label: 'wa-mobile apkpure page', kind: 'apkpure' },
                    {
                        url: GOOGLE_PLAY_ANDROID_URL,
                        label: 'wa-mobile google-play page',
                        kind: 'google-play'
                    }
                ]

    const errors: Error[] = []
    let newestExpiredFallback: WaLatestMobileVersion | null = null

    for (const item of sourcesToTry) {
        try {
            const body = await fetchSourceText(
                item.url,
                item.label,
                defaultHeaders,
                options,
                DEFAULT_MOBILE_USER_AGENT
            )
            const candidates = parseMobileCandidatesFromBody(body, versionPattern, item.kind, nowMs)
            if (candidates.length === 0) {
                throw new Error(`wa-mobile version not found in ${item.kind} response`)
            }
            if (options.allowExpired === true) {
                return candidates[0]
            }
            const valid = candidates.find((c) => !c.isExpired)
            if (valid) {
                return valid
            }
            if (
                !newestExpiredFallback ||
                compareMobileParts(candidates[0].parts, newestExpiredFallback.parts) < 0
            ) {
                newestExpiredFallback = candidates[0]
            }
            throw new Error(
                `wa-mobile version ${candidates[0].version} from ${item.kind} is expired (expiresAt: ${candidates[0].expiresAt})`
            )
        } catch (error) {
            const err = toError(error)
            if (options.signal?.aborted || sourcesToTry.length === 1) {
                throw err
            }
            errors.push(err)
        }
    }

    if (newestExpiredFallback && options.allowExpired === true) {
        return newestExpiredFallback
    }
    throw new Error(
        `all wa-mobile version sources failed (${errors.map((e) => e.message).join('; ')})`
    )
}
