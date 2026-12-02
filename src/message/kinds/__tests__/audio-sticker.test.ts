import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import test from 'node:test'

import { applyContextInfo } from '@message/context-info'
import {
    isSendAudioStickerMessage,
    isSendMediaMessage,
    isSendTypedMessage,
    resolveEncMediaType,
    resolveMessageTypeAttr
} from '@message/encode/content'
import {
    buildAudioStickerMessage,
    detectWebpMetadata,
    extractAudioSticker,
    isAudioStickerMessage,
    isOggBytes,
    isWebpBytes,
    parseOggOpusDurationSeconds,
    sanitizeStickerAudioMessage,
    toStickerAudio,
    toWebpSticker,
    WA_AUDIO_STICKER_MIMETYPE,
    WA_DEFAULT_MAX_AUDIO_SECONDS,
    WA_DEFAULT_MAX_STICKER_SECONDS,
    WA_MAX_AUDIO_STICKER_WEBP_BYTES
} from '@message/kinds/audio-sticker'
import { proto } from '@proto'

function makeVp8xAnimatedWebp(width = 512, height = 512): Uint8Array {
    // Minimal RIFF WEBP with VP8X (animated flag 0x02) + ANMF chunk
    const vp8xPayload = new Uint8Array(10)
    vp8xPayload[0] = 0x02 // animated flag
    const wMinus1 = width - 1
    const hMinus1 = height - 1
    vp8xPayload[4] = wMinus1 & 0xff
    vp8xPayload[5] = (wMinus1 >> 8) & 0xff
    vp8xPayload[6] = (wMinus1 >> 16) & 0xff
    vp8xPayload[7] = hMinus1 & 0xff
    vp8xPayload[8] = (hMinus1 >> 8) & 0xff
    vp8xPayload[9] = (hMinus1 >> 16) & 0xff

    const anmfPayload = new Uint8Array(16)
    const totalRiffPayload = 4 + (8 + vp8xPayload.length) + (8 + anmfPayload.length)
    const out = Buffer.alloc(8 + totalRiffPayload)
    out.write('RIFF', 0, 'ascii')
    out.writeUInt32LE(totalRiffPayload, 4)
    out.write('WEBP', 8, 'ascii')
    out.write('VP8X', 12, 'ascii')
    out.writeUInt32LE(vp8xPayload.length, 16)
    Buffer.from(vp8xPayload).copy(out, 20)
    out.write('ANMF', 30, 'ascii')
    out.writeUInt32LE(anmfPayload.length, 34)
    Buffer.from(anmfPayload).copy(out, 38)
    return new Uint8Array(out.buffer, out.byteOffset, out.byteLength)
}

function makeSyntheticOggOpus(durationSeconds: number, preSkip = 312): Uint8Array {
    // Page 1: OpusHead (granule 0)
    const opusHead = Buffer.alloc(19)
    opusHead.write('OpusHead', 0, 'ascii')
    opusHead[8] = 1
    opusHead[9] = 1
    opusHead.writeUInt16LE(preSkip, 10)
    opusHead.writeUInt32LE(48_000, 12)

    const makePage = (granule: bigint, payload: Buffer, seq: number): Buffer => {
        const hdr = Buffer.alloc(28)
        hdr.write('OggS', 0, 'ascii')
        hdr.writeBigUInt64LE(granule, 6)
        hdr.writeUInt32LE(1, 14) // serial
        hdr.writeUInt32LE(seq, 18)
        hdr[26] = 1 // 1 segment
        hdr[27] = payload.length
        return Buffer.concat([hdr, payload])
    }

    const totalSamples = BigInt(durationSeconds * 48_000 + preSkip)
    const p1 = makePage(0n, opusHead, 0)
    const p2 = makePage(totalSamples, Buffer.from([0xfc, 0x01, 0x02]), 1)
    const merged = Buffer.concat([p1, p2])
    return new Uint8Array(merged.buffer, merged.byteOffset, merged.byteLength)
}

test('detectWebpMetadata and parseOggOpusDurationSeconds inspect headers in pure TS', () => {
    const webp = makeVp8xAnimatedWebp(512, 512)
    assert.equal(isWebpBytes(webp), true)
    const meta = detectWebpMetadata(webp)
    assert.ok(meta)
    assert.equal(meta.width, 512)
    assert.equal(meta.height, 512)
    assert.equal(meta.isAnimated, true)
    assert.equal(meta.firstFrameLength, 54)

    const ogg = makeSyntheticOggOpus(7)
    assert.equal(isOggBytes(ogg), true)
    assert.equal(parseOggOpusDurationSeconds(ogg), 7)

    // 10-minute (600s) Ogg/Opus track fast-paths cleanly and enforces <= 1 MB WebP cap
    const ogg10Min = makeSyntheticOggOpus(600)
    assert.equal(parseOggOpusDurationSeconds(ogg10Min), 600)
    assert.equal(WA_MAX_AUDIO_STICKER_WEBP_BYTES, 1_000_000)
    assert.equal(WA_DEFAULT_MAX_STICKER_SECONDS, 15)
    assert.equal(WA_DEFAULT_MAX_AUDIO_SECONDS, 600)
})

test('buildAudioStickerMessage encodes field 134 + StickerMessage.audioMessage field 26 and round-trips', () => {
    const mediaKey = new Uint8Array(32).fill(9)
    const msg = buildAudioStickerMessage({
        stickerMessage: {
            url: 'https://mmg.whatsapp.net/sticker.enc',
            directPath: '/v/t62.15575-24/sticker',
            mediaKey,
            width: 512,
            height: 512,
            isAnimated: true,
            firstFrameLength: 54
        },
        audioMessage: {
            url: 'https://mmg.whatsapp.net/audio.enc',
            directPath: '/v/t62.7114-24/audio',
            mediaKey,
            ptt: true, // should be sanitized to false!
            waveform: new Uint8Array([1, 2, 3]), // should be stripped!
            contextInfo: { stanzaId: 'leak' }, // should be stripped!
            seconds: 12
        }
    })

    // Type guards & stanza routing
    assert.equal(resolveMessageTypeAttr(msg), 'media')
    assert.equal(resolveEncMediaType(msg), 'sticker')
    assert.equal(isAudioStickerMessage(msg), true)

    // Reply contextInfo lands on inner stickerMessage without touching audioMessage
    const withReply = applyContextInfo(msg, {
        quotedMessageId: 'q1',
        quotedParticipant: '5511999999999@s.whatsapp.net'
    })
    const encoded = proto.Message.encode(withReply).finish()
    const decoded = proto.Message.decode(encoded)

    assert.equal(isAudioStickerMessage(decoded), true)
    const extracted = extractAudioSticker(decoded)
    assert.ok(extracted.stickerMessage)
    assert.ok(extracted.audioMessage)
    assert.equal(extracted.isAnimated, true)
    assert.equal(extracted.seconds, 12)
    assert.equal(extracted.audioMessage.mimetype, WA_AUDIO_STICKER_MIMETYPE)
    assert.equal(extracted.audioMessage.ptt, false)
    assert.ok(!extracted.audioMessage.waveform || extracted.audioMessage.waveform.byteLength === 0)
    assert.equal(extracted.audioMessage.contextInfo ?? null, null)
    assert.equal(extracted.stickerMessage.contextInfo?.stanzaId, 'q1')
    assert.equal(decoded.messageContextInfo?.messageSecret?.byteLength, 32)
})

test('isSendAudioStickerMessage narrows cleanly without colliding with isSendMediaMessage', () => {
    const sendObj = {
        type: 'audio-sticker' as const,
        media: makeVp8xAnimatedWebp(),
        audio: makeSyntheticOggOpus(4)
    }
    assert.equal(isSendAudioStickerMessage(sendObj), true)
    assert.equal(isSendMediaMessage(sendObj), false)
    assert.equal(isSendTypedMessage(sendObj), true)

    const sanitized = sanitizeStickerAudioMessage(
        {
            directPath: '/v/audio',
            mediaKey: new Uint8Array(32).fill(1),
            ptt: true
        },
        9.4
    )
    assert.equal(sanitized.seconds, 9)
    assert.equal(sanitized.ptt, false)
    assert.equal(sanitized.mimetype, WA_AUDIO_STICKER_MIMETYPE)
})

function hasFfmpeg(): boolean {
    try {
        execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' })
        return true
    } catch {
        return false
    }
}

test(
    'toStickerAudio and toWebpSticker convert synthetic MP4 video with sound via ffmpeg',
    { skip: !hasFfmpeg() },
    async () => {
        const { mkdtempSync, readFileSync, rmSync } = await import('node:fs')
        const { tmpdir } = await import('node:os')
        const { join } = await import('node:path')
        const dir = mkdtempSync(join(tmpdir(), 'wappmeow-as-test-'))
        const mp4Path = join(dir, 'sample.mp4')
        try {
            execFileSync(
                'ffmpeg',
                [
                    '-y',
                    '-f',
                    'lavfi',
                    '-i',
                    'color=c=red:s=320x240:d=1.5',
                    '-f',
                    'lavfi',
                    '-i',
                    'sine=frequency=440:duration=2',
                    '-shortest',
                    '-c:v',
                    'libx264',
                    '-pix_fmt',
                    'yuv420p',
                    '-c:a',
                    'aac',
                    mp4Path
                ],
                { stdio: 'ignore' }
            )
            const mp4Bytes = new Uint8Array(readFileSync(mp4Path))
            const [sticker, audio] = await Promise.all([
                toWebpSticker(mp4Bytes),
                toStickerAudio(mp4Bytes)
            ])
            assert.equal(isWebpBytes(sticker.bytes), true)
            assert.equal(sticker.width, 512)
            assert.equal(sticker.height, 512)
            assert.equal(sticker.isAnimated, true)
            assert.equal(isOggBytes(audio.bytes), true)
            assert.ok(audio.seconds >= 1)
            assert.equal(audio.mimetype, WA_AUDIO_STICKER_MIMETYPE)
        } finally {
            rmSync(dir, { recursive: true, force: true })
        }
    }
)
