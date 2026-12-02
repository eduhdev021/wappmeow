import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { MEDIA_UPLOAD_PATHS } from '@media/constants'
import { WaMediaCrypto } from '@media/crypto/WaMediaCrypto'
import {
    isSendMediaMessage,
    isSendThemeMessage,
    isSendTypedMessage,
    normalizeGifSendContent,
    resolveEncMediaType,
    resolveMessageTypeAttr,
    unwrapMessage
} from '@message/encode/content'
import {
    buildChatThemeMessage,
    hexToArgb,
    normalizeColorSchemeId,
    normalizeDimLevel,
    WA_OFFICIAL_COLOR_SCHEMES,
    WA_THEME_PALETTES
} from '@message/kinds/theme'
import { assertValidAlbumItems } from '@message/types'
import { proto } from '@proto'
import { getWaMediaHkdfInfo } from '@protocol/media'

describe('WhatsApp Chat Theme (CHAT_THEME_SETTING = 34) & wappmeow extensions', () => {
    it('registers HKDF info, CDN upload path, and stanza attributes for chat themes', async () => {
        const hkdfInfo = new TextDecoder().decode(getWaMediaHkdfInfo('chat-wallpaper-image'))
        assert.equal(hkdfInfo, 'WhatsApp Chat Wallpaper Keys')
        assert.equal(MEDIA_UPLOAD_PATHS['chat-wallpaper-image'], '/mms/chat-wallpaper-image')

        const mediaKey = new Uint8Array(32).fill(0x42)
        const rawWallpaper = new Uint8Array(256).map((_, idx) => idx & 0xff)
        const encrypted = await WaMediaCrypto.encryptBytes(
            'chat-wallpaper-image',
            mediaKey,
            rawWallpaper
        )
        const decrypted = await WaMediaCrypto.decryptBytes(
            'chat-wallpaper-image',
            mediaKey,
            encrypted.ciphertextHmac
        )
        assert.deepEqual(decrypted.plaintext, rawWallpaper)

        const msg = buildChatThemeMessage(
            {
                colorSchemeId: 'red',
                dimLevel: 25
            },
            {
                directPath: '/v/t62.7118-24/wallpaper.enc',
                mediaKey,
                fileEncSha256: encrypted.fileEncSha256,
                fileSha256: encrypted.fileSha256
            },
            1_764_350_000_000
        )

        assert.equal(
            msg.protocolMessage?.type,
            proto.Message.ProtocolMessage.Type.CHAT_THEME_SETTING
        )
        assert.equal(msg.protocolMessage?.chatThemeSetting?.colorSchemeId, 'Red@Minimal')
        assert.equal(msg.protocolMessage?.chatThemeSetting?.customImage?.dimLevel, 0.25)
        assert.equal(resolveMessageTypeAttr(msg), 'media')
        assert.equal(resolveEncMediaType(msg), 'chat_theme')
    })

    it('supports all 9 official schemes, solid ARGB palettes, stock wallpapers, and clearTheme', () => {
        assert.equal(WA_OFFICIAL_COLOR_SCHEMES.length, 9)
        assert.equal(normalizeColorSchemeId('pink'), 'Pink@Minimal')
        assert.equal(normalizeColorSchemeId('emerald@tonal'), 'Emerald@Tonal@Minimal')
        assert.equal(hexToArgb('#DC2626'), 0xffdc2626)
        assert.equal(normalizeDimLevel(40), 0.4)
        assert.equal(normalizeDimLevel(0.15), 0.15)

        const dracula = buildChatThemeMessage({ palette: 'DRACULA' }, undefined, 1000)
        assert.equal(dracula.protocolMessage?.chatThemeSetting?.colorSchemeId, 'Tyrian-Purple@Minimal')
        assert.equal(
            dracula.protocolMessage?.chatThemeSetting?.solidColor?.backgroundDarkArgb,
            hexToArgb(WA_THEME_PALETTES.DRACULA.dark)
        )

        const stock = buildChatThemeMessage(
            { colorSchemeId: 'Royal-Blue@Minimal', stockImage: 'wallpaper_3', dimLevel: 10 },
            undefined,
            2000
        )
        assert.equal(stock.protocolMessage?.chatThemeSetting?.stockImage?.stockImageId, 'wallpaper_3')
        assert.equal(stock.protocolMessage?.chatThemeSetting?.stockImage?.dimLevel, 0.1)

        const cleared = buildChatThemeMessage({ clearTheme: true }, undefined, 3000)
        assert.equal(cleared.protocolMessage?.chatThemeSetting?.clearTheme, true)
        assert.equal(resolveMessageTypeAttr(cleared), 'media')
        assert.equal(resolveEncMediaType(cleared), 'chat_theme')
    })

    it('routes typed theme, gif, album validation, and spoiler unwrap cleanly', () => {
        const themeTyped = { type: 'theme' as const, media: new Uint8Array([1, 2, 3]), palette: 'OCEAN' }
        assert.equal(isSendThemeMessage(themeTyped), true)
        assert.equal(isSendMediaMessage(themeTyped), false)
        assert.equal(isSendTypedMessage(themeTyped), true)

        const gifNormalized = normalizeGifSendContent({
            type: 'gif',
            media: new Uint8Array([9, 9]),
            mimetype: 'video/mp4'
        })
        assert.equal((gifNormalized as { type: string }).type, 'video')
        assert.equal((gifNormalized as { gifPlayback?: boolean }).gifPlayback, true)

        assert.throws(() =>
            assertValidAlbumItems([{ type: 'image', media: new Uint8Array([1]), mimetype: 'image/jpeg' }])
        )

        const unwrapped = unwrapMessage({
            spoilerMessage: {
                message: {
                    conversation: 'hidden spoiler'
                }
            }
        })
        assert.equal(unwrapped.conversation, 'hidden spoiler')
    })
})
