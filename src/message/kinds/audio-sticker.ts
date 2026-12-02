import { execFile } from 'node:child_process'
import { randomBytes, randomUUID } from 'node:crypto'
import { createWriteStream } from 'node:fs'
import { readFile, unlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'

import type { WaSendContextInfo } from '@message/context-info'
import { unwrapMessage } from '@message/encode/content'
import type { WaSendMessageContextInfo } from '@message/types'
import { proto, type Proto } from '@proto'
import { toBytesView } from '@util/bytes'
import { longToNumber, toError } from '@util/primitives'

/** Required WhatsApp audio mimetype for `StickerMessage.audioMessage`. */
export const WA_AUDIO_STICKER_MIMETYPE = 'audio/ogg; codecs=opus'

/**
 * Maximum sticker WebP size (`1 MB` = `1_000_000` bytes).
 * WhatsApp mobile clients fail to animate or silently drop stickers above ~1 MB,
 * so `toWebpSticker` automatically compresses visual inputs to stay `<= 1 MB`.
 */
export const WA_MAX_AUDIO_STICKER_WEBP_BYTES = 1_000_000

/** Default maximum animated sticker visual duration in seconds (`15s`). */
export const WA_DEFAULT_MAX_STICKER_SECONDS = 15

/** Default maximum embedded sticker audio duration in seconds (`600s` = 10 minutes). */
export const WA_DEFAULT_MAX_AUDIO_SECONDS = 600

/** Maximum embedded sticker audio size (`64 MiB` — comfortably fits 10+ min Opus). */
export const WA_MAX_AUDIO_STICKER_OGG_BYTES = 64 * 1024 * 1024

const FIELD_STICKER_AUDIO = 26 // StickerMessage.audioMessage
const FIELD_AUDIO_STICKER = 134 // Message.audioStickerMessage

export type WaAudioStickerBinarySource = Uint8Array | ArrayBuffer | string | Readable

export interface WaWebpMetadata {
    readonly width: number
    readonly height: number
    readonly isAnimated: boolean
    readonly firstFrameLength?: number
}

export interface WaConvertedStickerAudio {
    readonly bytes: Uint8Array
    readonly seconds: number
    readonly mimetype: typeof WA_AUDIO_STICKER_MIMETYPE
}

export interface WaConvertedWebpSticker {
    readonly bytes: Uint8Array
    readonly width: number
    readonly height: number
    readonly isAnimated: boolean
    readonly firstFrameLength?: number
}

export interface WaToStickerAudioOptions {
    /** Custom `ffmpeg` binary path (defaults to `'ffmpeg'`). */
    readonly ffmpegPath?: string
    /** Custom `ffprobe` binary path (defaults to `'ffprobe'`). */
    readonly ffprobePath?: string
    /**
     * Optional maximum audio duration in seconds (`<= 0` or `undefined` means
     * no trim — supports 10+ minute tracks!).
     */
    readonly maxSeconds?: number
    /** Target Opus bitrate (defaults to `'48k'` VBR — fits 10 min in ~3.5 MB). */
    readonly bitrate?: string
    /** Force `ffmpeg` re-encode even if input already starts with `OggS`. */
    readonly forceConvert?: boolean
    /** Process timeout in ms (defaults to `120_000` for long 10+ min tracks). */
    readonly timeoutMs?: number
}

export interface WaToWebpStickerOptions {
    /** Custom `ffmpeg` binary path (defaults to `'ffmpeg'`). */
    readonly ffmpegPath?: string
    /** Explicit hint (`'image' | 'video'`); auto-detected from magic bytes when omitted. */
    readonly kind?: 'image' | 'video'
    /** Maximum animated sticker duration in seconds (defaults to `15`). */
    readonly maxSeconds?: number
    /** Maximum WebP sticker size in bytes (defaults to `WA_MAX_AUDIO_STICKER_WEBP_BYTES` = `1_000_000` / 1 MB). */
    readonly maxBytes?: number
    /** Initial target FPS for animated stickers (defaults to `12`; scales down automatically to stay `<= 1 MB`). */
    readonly fps?: number
    /** Initial WebP quality `1..100` (defaults to `78` static / `50` animated; scales down automatically to stay `<= 1 MB`). */
    readonly quality?: number
    /** Crop square center instead of transparent letterbox pad (defaults to `false`). */
    readonly crop?: boolean
    /** Force `ffmpeg` re-encode even if input is already a valid WebP `<= maxBytes`. */
    readonly forceConvert?: boolean
    /** Process timeout in ms (defaults to `90_000`). */
    readonly timeoutMs?: number
}

export interface WaSendAudioStickerMessage extends WaSendMessageContextInfo {
    readonly type: 'audio-sticker'
    /**
     * Visual sticker input: WebP bytes/path/stream, OR any image/video/GIF
     * (PNG, JPEG, GIF, MP4, WebM) — automatically converted & compressed to a
     * `512x512` WebP `<= 1 MB` (up to `15s` animated) when `autoConvert !== false`.
     * If `audio` and `existingAudioMessage` are omitted and `media` is a video
     * with sound, the audio track (up to 10 min by default) is extracted!
     */
    readonly media: WaAudioStickerBinarySource
    /**
     * Audio input: OGG/Opus bytes/path/stream, OR any audio/video container
     * (MP3, M4A, WAV, AAC, MP4, WebM) — automatically converted to
     * `audio/ogg; codecs=opus` (up to 10 minutes by default, or unlimited when
     * `maxAudioSeconds: 0`).
     */
    readonly audio?: WaAudioStickerBinarySource
    /**
     * Reuse an existing uploaded `Proto.Message.IAudioMessage` (must be
     * `audio/ogg` with valid `url`/`directPath` + `mediaKey`). All extraneous
     * fields (`contextInfo`, `waveform`, `ptt`) are stripped automatically.
     */
    readonly existingAudioMessage?: Proto.Message.IAudioMessage
    /** Explicit audio duration in seconds (auto-detected when omitted). */
    readonly audioSeconds?: number
    /**
     * Max audio duration in seconds when converting via `ffmpeg` (defaults to
     * `600` = 10 minutes; pass `0` for unlimited audio duration!).
     */
    readonly maxAudioSeconds?: number
    /**
     * Max animated sticker duration in seconds when converting a video/GIF
     * (defaults to `15` seconds).
     */
    readonly maxStickerSeconds?: number
    /**
     * Max WebP sticker byte size after compression (defaults to `1_000_000` = 1 MB).
     */
    readonly maxStickerBytes?: number
    /** Initial target FPS for animated sticker compression (defaults to `12`). */
    readonly stickerFps?: number
    /** Initial WebP quality `1..100` before adaptive `<= 1 MB` compression. */
    readonly stickerQuality?: number
    /** Crop square `512x512` center instead of transparent padding (`false` by default). */
    readonly crop?: boolean
    /**
     * Automatically convert non-WebP visual inputs and non-OGG audio inputs
     * via `ffmpeg` (`true` by default).
     */
    readonly autoConvert?: boolean
    /** Custom `ffmpeg` binary path when `autoConvert` runs. */
    readonly ffmpegPath?: string
    /** Override animated flag (auto-detected from WebP `ANMF` chunk by default). */
    readonly isAnimated?: boolean
    /** Override sticker width (auto-detected from WebP header, fallback `512`). */
    readonly width?: number
    /** Override sticker height (auto-detected from WebP header, fallback `512`). */
    readonly height?: number
    /** Optional sticker emoji tag(s). */
    readonly emojis?: string
    /** Optional accessibility label. */
    readonly accessibilityLabel?: string
    /** Optional reply/mention `contextInfo` applied to `stickerMessage`. */
    readonly contextInfo?: WaSendContextInfo
}

export interface WaExtractedAudioSticker {
    readonly stickerMessage: Proto.Message.IStickerMessage | null
    readonly audioMessage: Proto.Message.IAudioMessage | null
    readonly isAnimated: boolean
    readonly seconds: number
}

function asciiAt(bytes: Uint8Array, start: number, end: number): string {
    if (end > bytes.byteLength || start < 0) return ''
    let out = ''
    for (let i = start; i < end; i += 1) {
        out += String.fromCharCode(bytes[i])
    }
    return out
}

function readU16LE(bytes: Uint8Array, offset: number): number {
    return bytes[offset] | (bytes[offset + 1] << 8)
}

function readU24LE(bytes: Uint8Array, offset: number): number {
    return bytes[offset] | (bytes[offset + 1] << 8) | (bytes[offset + 2] << 16)
}

function readU32LE(bytes: Uint8Array, offset: number): number {
    return (
        (bytes[offset] |
            (bytes[offset + 1] << 8) |
            (bytes[offset + 2] << 16) |
            (bytes[offset + 3] << 24)) >>>
        0
    )
}

/** Returns `true` when `bytes` has a valid `RIFF....WEBP` header. */
export function isWebpBytes(bytes: Uint8Array): boolean {
    return (
        bytes.byteLength >= 16 &&
        asciiAt(bytes, 0, 4) === 'RIFF' &&
        asciiAt(bytes, 8, 12) === 'WEBP'
    )
}

/** Returns `true` when `bytes` starts with an Ogg page (`OggS`). */
export function isOggBytes(bytes: Uint8Array): boolean {
    return bytes.byteLength >= 28 && asciiAt(bytes, 0, 4) === 'OggS'
}

function isLikelyStaticImageBytes(bytes: Uint8Array): boolean {
    if (bytes.byteLength < 12) return false
    // PNG: 89 50 4E 47
    if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
        return true
    }
    // JPEG: FF D8 FF
    if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
        return true
    }
    // BMP: BM
    if (bytes[0] === 0x42 && bytes[1] === 0x4d) {
        return true
    }
    return false
}

/**
 * Pure-TS WebP header & RIFF chunk parser. Extracts `{ width, height,
 * isAnimated, firstFrameLength }` across `VP8 `, `VP8L`, `VP8X`, and `ANMF`.
 */
export function detectWebpMetadata(bytes: Uint8Array): WaWebpMetadata | null {
    if (!isWebpBytes(bytes)) return null

    let width = 512
    let height = 512
    let foundDims = false
    let isAnimated = false
    let firstFrameLength: number | undefined

    const firstFourCc = asciiAt(bytes, 12, 16)
    if (firstFourCc === 'VP8X' && bytes.byteLength >= 30) {
        const flags = bytes[20]
        if ((flags & 0x02) !== 0) {
            isAnimated = true
        }
        width = (readU24LE(bytes, 24) + 1) & 0xffffff
        height = (readU24LE(bytes, 27) + 1) & 0xffffff
        foundDims = true
    } else if (firstFourCc === 'VP8 ' && bytes.byteLength >= 30) {
        width = readU16LE(bytes, 26) & 0x3fff
        height = readU16LE(bytes, 28) & 0x3fff
        foundDims = true
    } else if (firstFourCc === 'VP8L' && bytes.byteLength >= 25) {
        const bits = readU32LE(bytes, 21)
        width = (bits & 0x3fff) + 1
        height = ((bits >>> 14) & 0x3fff) + 1
        foundDims = true
    }

    let offset = 12
    while (offset + 8 <= bytes.byteLength) {
        const fourCc = asciiAt(bytes, offset, offset + 4)
        const chunkSize = readU32LE(bytes, offset + 4)
        const chunkTotal = 8 + chunkSize + (chunkSize % 2)
        if (chunkTotal <= 0) break
        const nextOffset = offset + chunkTotal
        if (fourCc === 'ANMF') {
            isAnimated = true
            if (firstFrameLength === undefined && nextOffset <= bytes.byteLength) {
                firstFrameLength = nextOffset
            }
            break
        }
        offset = nextOffset
    }

    return {
        width: foundDims && width > 0 ? width : 512,
        height: foundDims && height > 0 ? height : 512,
        isAnimated,
        ...(firstFrameLength !== undefined ? { firstFrameLength } : {})
    }
}

/**
 * Pure-TS Ogg/Opus duration parser. Reads `OpusHead` pre-skip and the maximum
 * valid 64-bit `granulePosition` across `OggS` pages (`48_000 Hz` sample rate).
 * Returns rounded seconds (`>= 1`) or `null` when not a valid Ogg Opus stream.
 */
export function parseOggOpusDurationSeconds(bytes: Uint8Array): number | null {
    if (!isOggBytes(bytes)) return null
    let offset = 0
    let preSkip = 0
    let maxGranule = -1n

    while (offset + 27 <= bytes.byteLength) {
        if (asciiAt(bytes, offset, offset + 4) !== 'OggS') {
            const nextIdx = findNextOggPage(bytes, offset + 1)
            if (nextIdx === -1) break
            offset = nextIdx
            continue
        }
        const pageSegments = bytes[offset + 26]
        const headerEnd = offset + 27 + pageSegments
        if (headerEnd > bytes.byteLength) break

        let bodySize = 0
        for (let i = 0; i < pageSegments; i += 1) {
            bodySize += bytes[offset + 27 + i]
        }

        const lo = BigInt(readU32LE(bytes, offset + 6))
        const hi = BigInt(readU32LE(bytes, offset + 10))
        const granule = (hi << 32n) | lo
        // 0xffffffffffffffff (-1 signed) means no packet finishes on this page
        if (granule !== 0xffffffffffffffffn && granule > maxGranule) {
            maxGranule = granule
        }

        if (headerEnd + 12 <= bytes.byteLength && asciiAt(bytes, headerEnd, headerEnd + 8) === 'OpusHead') {
            preSkip = readU16LE(bytes, headerEnd + 10)
        }

        offset = headerEnd + bodySize
    }

    if (maxGranule <= 0n) return null
    const samples = Number(maxGranule) - preSkip
    if (!Number.isFinite(samples) || samples <= 0) return 1
    return Math.max(1, Math.round(samples / 48_000))
}

function findNextOggPage(bytes: Uint8Array, from: number): number {
    for (let i = from; i + 4 <= bytes.byteLength; i += 1) {
        if (
            bytes[i] === 0x4f &&
            bytes[i + 1] === 0x67 &&
            bytes[i + 2] === 0x67 &&
            bytes[i + 3] === 0x53
        ) {
            return i
        }
    }
    return -1
}

export async function readAudioStickerSourceBytes(
    source: WaAudioStickerBinarySource
): Promise<Uint8Array> {
    if (source instanceof Uint8Array) {
        return source
    }
    if (source instanceof ArrayBuffer) {
        return toBytesView(source)
    }
    if (typeof source === 'string') {
        const buf = await readFile(source)
        return new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength)
    }
    if (source instanceof Readable) {
        const chunks: Buffer[] = []
        for await (const chunk of source) {
            chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk as Uint8Array))
        }
        const merged = Buffer.concat(chunks)
        return new Uint8Array(merged.buffer, merged.byteOffset, merged.byteLength)
    }
    throw new Error('unsupported audio-sticker source input')
}

async function stageSourceToTempFile(
    source: WaAudioStickerBinarySource,
    ext = '.bin'
): Promise<{ readonly path: string; readonly cleanup: boolean }> {
    if (typeof source === 'string') {
        return { path: source, cleanup: false }
    }
    const tempPath = join(tmpdir(), `wappmeow-as-${randomUUID()}${ext}`)
    if (source instanceof Readable) {
        await pipeline(source, createWriteStream(tempPath))
    } else {
        const view = source instanceof ArrayBuffer ? toBytesView(source) : source
        await writeFile(tempPath, view)
    }
    return { path: tempPath, cleanup: true }
}

function runExecFile(bin: string, args: readonly string[], timeoutMs: number): Promise<string> {
    return new Promise((resolve, reject) => {
        execFile(
            bin,
            [...args],
            { timeout: timeoutMs, maxBuffer: 4 * 1024 * 1024 },
            (error, stdout, stderr) => {
                if (error) {
                    const detail = stderr?.trim() || toError(error).message
                    reject(new Error(`${bin} failed: ${detail}`))
                    return
                }
                resolve(stdout)
            }
        )
    })
}

/**
 * Converts any audio or video input (MP3, M4A, WAV, AAC, MP4, WebM, OGG) into a
 * WhatsApp-ready `audio/ogg; codecs=opus` buffer and computes its duration in
 * seconds. Supports long audio tracks (10+ minutes!). When `input` is already
 * valid Ogg/Opus within `maxSeconds` and `<= 64 MiB`, skips `ffmpeg` completely!
 */
export async function toStickerAudio(
    input: WaAudioStickerBinarySource,
    options: WaToStickerAudioOptions = {}
): Promise<WaConvertedStickerAudio> {
    const trimLimit =
        options.maxSeconds !== undefined && options.maxSeconds > 0 ? options.maxSeconds : undefined

    if (!options.forceConvert && (input instanceof Uint8Array || input instanceof ArrayBuffer)) {
        const bytes = input instanceof ArrayBuffer ? toBytesView(input) : input
        if (isOggBytes(bytes) && bytes.byteLength <= WA_MAX_AUDIO_STICKER_OGG_BYTES) {
            const seconds = parseOggOpusDurationSeconds(bytes) ?? 1
            if (trimLimit === undefined || seconds <= trimLimit) {
                return { bytes, seconds, mimetype: WA_AUDIO_STICKER_MIMETYPE }
            }
        }
    }

    const ffmpegBin = options.ffmpegPath ?? 'ffmpeg'
    const timeoutMs = options.timeoutMs ?? 120_000
    const staged = await stageSourceToTempFile(input, '.input')
    const outPath = join(tmpdir(), `wappmeow-as-out-${randomUUID()}.ogg`)

    try {
        if (!options.forceConvert && !staged.cleanup) {
            const existing = await readFile(staged.path)
            const view = new Uint8Array(existing.buffer, existing.byteOffset, existing.byteLength)
            if (isOggBytes(view) && view.byteLength <= WA_MAX_AUDIO_STICKER_OGG_BYTES) {
                const seconds = parseOggOpusDurationSeconds(view) ?? 1
                if (trimLimit === undefined || seconds <= trimLimit) {
                    return { bytes: view, seconds, mimetype: WA_AUDIO_STICKER_MIMETYPE }
                }
            }
        }

        const args: string[] = ['-y', '-i', staged.path]
        if (trimLimit !== undefined) {
            args.push('-t', String(trimLimit))
        }
        args.push(
            '-vn',
            '-c:a',
            'libopus',
            '-b:a',
            options.bitrate ?? '48k',
            '-vbr',
            'on',
            '-application',
            'audio',
            '-ar',
            '48000',
            '-ac',
            '1',
            '-f',
            'ogg',
            outPath
        )

        await runExecFile(ffmpegBin, args, timeoutMs)
        const buf = await readFile(outPath)
        const bytes = new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength)
        if (!isOggBytes(bytes)) {
            throw new Error('ffmpeg did not produce a valid Ogg/Opus stream')
        }
        if (bytes.byteLength > WA_MAX_AUDIO_STICKER_OGG_BYTES) {
            throw new Error('converted audio-sticker Ogg/Opus exceeds 64 MiB limit')
        }
        const seconds = parseOggOpusDurationSeconds(bytes) ?? 1
        return { bytes, seconds, mimetype: WA_AUDIO_STICKER_MIMETYPE }
    } finally {
        if (staged.cleanup) await unlink(staged.path).catch(() => undefined)
        await unlink(outPath).catch(() => undefined)
    }
}

function buildStickerScaleFilter(innerBox: number, crop: boolean): string {
    if (crop) {
        if (innerBox >= 512) {
            return 'scale=512:512:force_original_aspect_ratio=increase,crop=512:512,setsar=1'
        }
        return `scale=${innerBox}:${innerBox}:force_original_aspect_ratio=increase,crop=${innerBox}:${innerBox},format=rgba,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=#00000000,setsar=1`
    }
    return `scale=${innerBox}:${innerBox}:force_original_aspect_ratio=decrease,format=rgba,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=#00000000,setsar=1`
}

/**
 * Converts & compresses any image (PNG, JPEG, BMP, WebP) or video/GIF
 * (MP4, WebM, MOV, GIF) into a WhatsApp-compliant `512x512` static or animated
 * WebP strictly `<= 1 MB` (`WA_MAX_AUDIO_STICKER_WEBP_BYTES`, up to `15s`
 * animated by default).
 *
 * - If `input` is already a valid WebP `<= maxBytes` (`1 MB`), skips `ffmpeg`
 *   completely and parses header/animation metadata in pure TypeScript!
 * - If `input` exceeds `1 MB` (or is MP4/GIF/PNG/JPEG), runs progressive
 *   multi-stage `libwebp` compression (`-compression_level 6`) until the output
 *   fits cleanly under `1 MB`.
 */
export async function toWebpSticker(
    input: WaAudioStickerBinarySource,
    options: WaToWebpStickerOptions = {}
): Promise<WaConvertedWebpSticker> {
    const rawBytes = await readAudioStickerSourceBytes(input)
    if (rawBytes.byteLength < 12) {
        throw new Error('sticker visual input is empty or too small')
    }

    const maxBytes = options.maxBytes ?? WA_MAX_AUDIO_STICKER_WEBP_BYTES
    const existingWebpMeta = isWebpBytes(rawBytes) ? detectWebpMetadata(rawBytes) : null

    if (!options.forceConvert && existingWebpMeta && rawBytes.byteLength <= maxBytes) {
        return { bytes: rawBytes, ...existingWebpMeta }
    }

    const ffmpegBin = options.ffmpegPath ?? 'ffmpeg'
    const timeoutMs = options.timeoutMs ?? 90_000
    const crop = options.crop === true
    const isStatic =
        options.kind === 'image' ||
        (options.kind === undefined &&
            (isLikelyStaticImageBytes(rawBytes) ||
                (existingWebpMeta !== null && !existingWebpMeta.isAnimated)))

    const inPath = join(tmpdir(), `wappmeow-st-in-${randomUUID()}.bin`)
    const outPath = join(tmpdir(), `wappmeow-st-out-${randomUUID()}.webp`)

    try {
        await writeFile(inPath, rawBytes)

        if (isStatic) {
            const qualities = [options.quality ?? 78, 56, 38, 22, 10]
            for (let i = 0; i < qualities.length; i += 1) {
                await runExecFile(
                    ffmpegBin,
                    [
                        '-y',
                        '-i',
                        inPath,
                        '-vf',
                        buildStickerScaleFilter(512, crop),
                        '-frames:v',
                        '1',
                        '-vcodec',
                        'libwebp',
                        '-lossless',
                        '0',
                        '-q:v',
                        String(qualities[i]),
                        '-compression_level',
                        '6',
                        '-an',
                        outPath
                    ],
                    timeoutMs
                )
                const attempt = await readFile(outPath)
                if (attempt.byteLength <= maxBytes || i === qualities.length - 1) {
                    break
                }
            }
        } else {
            const maxSecs =
                options.maxSeconds !== undefined && options.maxSeconds > 0
                    ? options.maxSeconds
                    : WA_DEFAULT_MAX_STICKER_SECONDS
            const profiles: ReadonlyArray<{
                fps: number
                q: number
                box: number
                secs: number
            }> = [
                { fps: options.fps ?? 12, q: options.quality ?? 50, box: 512, secs: maxSecs },
                { fps: 10, q: 36, box: 512, secs: maxSecs },
                { fps: 8, q: 26, box: 448, secs: maxSecs },
                { fps: 7, q: 20, box: 384, secs: maxSecs },
                { fps: 6, q: 14, box: 320, secs: maxSecs },
                { fps: 5, q: 10, box: 256, secs: Math.min(maxSecs, 12) }
            ]
            for (let i = 0; i < profiles.length; i += 1) {
                const p = profiles[i]
                await runExecFile(
                    ffmpegBin,
                    [
                        '-y',
                        '-t',
                        String(p.secs),
                        '-i',
                        inPath,
                        '-vf',
                        `fps=${p.fps},${buildStickerScaleFilter(p.box, crop)}`,
                        '-vcodec',
                        'libwebp',
                        '-lossless',
                        '0',
                        '-q:v',
                        String(p.q),
                        '-compression_level',
                        '6',
                        '-loop',
                        '0',
                        '-preset',
                        'default',
                        '-an',
                        outPath
                    ],
                    timeoutMs
                )
                const attempt = await readFile(outPath)
                if (attempt.byteLength <= maxBytes || i === profiles.length - 1) {
                    break
                }
            }
        }

        const buf = await readFile(outPath)
        const bytes = new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength)
        if (!isWebpBytes(bytes)) {
            throw new Error('ffmpeg did not produce a valid WebP sticker')
        }
        if (bytes.byteLength > maxBytes) {
            throw new Error(
                `converted WebP sticker (${bytes.byteLength} bytes) exceeds ${maxBytes} bytes (1 MB) limit`
            )
        }
        const meta = detectWebpMetadata(bytes)!
        return { bytes, ...meta }
    } finally {
        await unlink(inPath).catch(() => undefined)
        await unlink(outPath).catch(() => undefined)
    }
}

/**
 * Whitelists clean CDN/crypto fields on an `IAudioMessage` before embedding it
 * inside `StickerMessage.audioMessage` (`ptt: false`, `audio/ogg; codecs=opus`,
 * no `contextInfo`, no `waveform`, no `$unknowns`).
 */
export function sanitizeStickerAudioMessage(
    audio: Proto.Message.IAudioMessage,
    fallbackSeconds?: number
): Proto.Message.IAudioMessage {
    if (!audio.url && !audio.directPath) {
        throw new Error('audio-sticker audioMessage is missing url/directPath')
    }
    if (!audio.mediaKey || audio.mediaKey.byteLength === 0) {
        throw new Error('audio-sticker audioMessage is missing mediaKey')
    }
    const rawSeconds =
        fallbackSeconds !== undefined && Number.isFinite(fallbackSeconds) && fallbackSeconds > 0
            ? fallbackSeconds
            : audio.seconds !== null && audio.seconds !== undefined
              ? Number(audio.seconds)
              : 1
    const seconds = Number.isFinite(rawSeconds) && rawSeconds > 0 ? Math.max(1, Math.round(rawSeconds)) : 1

    return {
        ...(audio.url ? { url: audio.url } : {}),
        ...(audio.directPath ? { directPath: audio.directPath } : {}),
        mediaKey: audio.mediaKey,
        ...(audio.fileEncSha256 ? { fileEncSha256: audio.fileEncSha256 } : {}),
        ...(audio.fileSha256 ? { fileSha256: audio.fileSha256 } : {}),
        ...(audio.fileLength !== null && audio.fileLength !== undefined
            ? { fileLength: audio.fileLength }
            : {}),
        ...(audio.mediaKeyTimestamp !== null && audio.mediaKeyTimestamp !== undefined
            ? { mediaKeyTimestamp: audio.mediaKeyTimestamp }
            : {}),
        ...(audio.streamingSidecar ? { streamingSidecar: audio.streamingSidecar } : {}),
        mimetype: WA_AUDIO_STICKER_MIMETYPE,
        ptt: false,
        seconds
    }
}

export interface WaBuildAudioStickerInput {
    readonly stickerMessage: Proto.Message.IStickerMessage
    readonly audioMessage: Proto.Message.IAudioMessage
    readonly audioSeconds?: number
    readonly messageSecret?: Uint8Array
}

/**
 * Builds the native `Proto.IMessage` wire envelope for an audio sticker
 * (`Message.audioStickerMessage` field 134 -> `FutureProofMessage.message` ->
 * `StickerMessage` + `StickerMessage.audioMessage` field 26 + 32-byte `messageSecret`).
 */
export function buildAudioStickerMessage(input: WaBuildAudioStickerInput): Proto.IMessage {
    const cleanAudio = sanitizeStickerAudioMessage(input.audioMessage, input.audioSeconds)
    const messageSecret =
        input.messageSecret && input.messageSecret.byteLength === 32
            ? input.messageSecret
            : new Uint8Array(randomBytes(32))

    return {
        audioStickerMessage: {
            message: {
                stickerMessage: {
                    ...input.stickerMessage,
                    mimetype: input.stickerMessage.mimetype ?? 'image/webp',
                    audioMessage: cleanAudio
                }
            }
        },
        messageContextInfo: {
            messageSecret
        }
    }
}

function readVarint(
    bytes: Uint8Array,
    offset: number
): { readonly value: bigint; readonly offset: number } | null {
    let result = 0n
    let shift = 0n
    while (offset < bytes.byteLength) {
        const b = bytes[offset]
        offset += 1
        result |= BigInt(b & 0x7f) << shift
        if ((b & 0x80) === 0) return { value: result, offset }
        shift += 7n
    }
    return null
}

function pickUnknownDelimitedField(
    unknowns: readonly Uint8Array[] | undefined,
    fieldNumber: number
): Uint8Array | null {
    if (!Array.isArray(unknowns)) return null
    for (const raw of unknowns) {
        if (!(raw instanceof Uint8Array)) continue
        const tag = readVarint(raw, 0)
        if (!tag) continue
        if (Number(tag.value >> 3n) !== fieldNumber || Number(tag.value & 7n) !== 2) continue
        const len = readVarint(raw, tag.offset)
        if (!len) continue
        const end = len.offset + Number(len.value)
        if (end > raw.byteLength) continue
        return raw.subarray(len.offset, end)
    }
    return null
}

function extractStickerEmbeddedAudio(
    sticker: Proto.Message.IStickerMessage | null | undefined
): Proto.Message.IAudioMessage | null {
    if (!sticker) return null
    if (sticker.audioMessage) return sticker.audioMessage
    const rawUnknown = pickUnknownDelimitedField(
        (sticker as { $unknowns?: readonly Uint8Array[] }).$unknowns,
        FIELD_STICKER_AUDIO
    )
    if (!rawUnknown) return null
    try {
        return proto.Message.AudioMessage.decode(rawUnknown)
    } catch {
        return null
    }
}

function resolveMessageObject(
    input: Proto.IMessage | { readonly message?: Proto.IMessage | null } | null | undefined
): Proto.IMessage | null {
    if (!input || typeof input !== 'object') return null
    if (
        'rawNode' in input ||
        ('message' in input &&
            !('audioStickerMessage' in input) &&
            !('stickerMessage' in input) &&
            !('ephemeralMessage' in input))
    ) {
        return (input as { readonly message?: Proto.IMessage | null }).message ?? null
    }
    return input as Proto.IMessage
}

/**
 * Returns `true` when `input` (`Proto.IMessage` or `WaIncomingMessageEvent`) is
 * an audio sticker (`audioStickerMessage` envelope, `stickerMessage.audioMessage`,
 * or raw `$unknowns` field 134 / 26).
 */
export function isAudioStickerMessage(
    input: Proto.IMessage | { readonly message?: Proto.IMessage | null } | null | undefined
): boolean {
    const extracted = extractAudioSticker(input)
    return extracted.stickerMessage !== null && extracted.audioMessage !== null
}

/**
 * Extracts `{ stickerMessage, audioMessage, isAnimated, seconds }` from a
 * received `WaIncomingMessageEvent` or `Proto.IMessage` (unwrapping envelopes
 * such as `ephemeralMessage`, `deviceSentMessage`, `audioStickerMessage`, and
 * `$unknowns` fallback).
 */
export function extractAudioSticker(
    input: Proto.IMessage | { readonly message?: Proto.IMessage | null } | null | undefined
): WaExtractedAudioSticker {
    const msg = resolveMessageObject(input)
    if (!msg) {
        return { stickerMessage: null, audioMessage: null, isAnimated: false, seconds: 0 }
    }

    const inner = unwrapMessage(msg)
    let sticker: Proto.Message.IStickerMessage | null = inner.stickerMessage ?? null
    let audio: Proto.Message.IAudioMessage | null = extractStickerEmbeddedAudio(sticker)

    if (!sticker || !audio) {
        const rawEnvelope = pickUnknownDelimitedField(
            (msg as { $unknowns?: readonly Uint8Array[] }).$unknowns,
            FIELD_AUDIO_STICKER
        )
        if (rawEnvelope) {
            try {
                const future = proto.Message.FutureProofMessage.decode(rawEnvelope)
                const futureSticker = future.message?.stickerMessage ?? null
                if (futureSticker) {
                    sticker = sticker ?? futureSticker
                    audio = audio ?? extractStickerEmbeddedAudio(futureSticker)
                }
            } catch {
                // ignore malformed $unknowns
            }
        }
    }

    if (sticker && !audio && inner.audioMessage) {
        audio = inner.audioMessage
    }

    const seconds =
        audio?.seconds !== null && audio?.seconds !== undefined ? longToNumber(audio.seconds) : 0

    return {
        stickerMessage: sticker,
        audioMessage: audio,
        isAnimated: Boolean(sticker?.isAnimated),
        seconds
    }
}
