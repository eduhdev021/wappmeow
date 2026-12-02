# WhatsApp Chat Theme Protocol & Payload Specification (`CHAT_THEME_SETTING = 34`)

> Extracted from `AkameV11/bunker/funcoes/temas-whatsapp.js` + `patch-baileys-theme.js` and natively integrated into **`@eduh_dev021/wappmeow` v1.13.0**.

---

## 1. End-to-End Wire Architecture

WhatsApp Chat Themes synchronize across Android, iOS, macOS, and WhatsApp Web via a `ProtocolMessage` of type **`CHAT_THEME_SETTING` (`34`)**. Unlike ordinary `ProtocolMessage` payloads (which travel as `<message type="text">`), WhatsApp servers **strictly enforce media stanza framing** on Chat Theme messages:

| Protocol Layer | Exact Value Required | `@eduh_dev021/wappmeow` Module |
| :--- | :--- | :--- |
| **Protobuf Envelope** | `ProtocolMessage.Type.CHAT_THEME_SETTING` (`34`) | `src/message/kinds/theme.ts` |
| **HKDF Info (80-byte key expansion)** | `WhatsApp Chat Wallpaper Keys` | `src/protocol/media.ts` (`WA_MEDIA_HKDF_INFO['chat-wallpaper-image']`) |
| **CDN Upload Endpoint** | `/mms/chat-wallpaper-image` (`sidecar: false`) | `src/media/constants.ts` (`MEDIA_UPLOAD_PATHS['chat-wallpaper-image']`) |
| **Outer `<message>` Stanza Attr** | `type="media"` | `src/message/encode/content.ts` (`resolveMessageTypeAttr`) |
| **Inner `<enc>` Stanza Attr** | `mediatype="chat_theme"` | `src/message/encode/content.ts` (`resolveEncMediaType`) |

### Outbound Binary XMPP Stanza (`1:1` Signal & `@g.us` Sender-Key)

```xml
<!-- 1:1 Direct Chat (PN / LID device fanout) -->
<message to="559774004582@s.whatsapp.net" id="3EB0A9F4..." type="media">
  <participants>
    <to jid="559774004582:0@s.whatsapp.net">
      <enc v="2" type="msg" mediatype="chat_theme"><!-- Signal Ciphertext --></enc>
    </to>
  </participants>
</message>

<!-- Group Chat (@g.us) -->
<message to="120363025891000000@g.us" id="3EB0B1C2..." type="media">
  <enc v="2" type="skmsg" mediatype="chat_theme"><!-- SenderKey Ciphertext --></enc>
</message>
```

> **Why generic Baileys / `@eduh_dev021/wappmeow` builds fail without native hooks:** Without `resolveMessageTypeAttr` returning `'media'` and `resolveEncMediaType` returning `'chat_theme'`, `ProtocolMessage` defaults to `<message type="text">` with no `mediatype`, causing Android/iOS recipients to silently drop the theme or fail CDN wallpaper decryption.

---

## 2. Exact Protobuf Payload Structure (`WAProto`)

```ts
const payload: Proto.IMessage = {
    protocolMessage: {
        type: proto.Message.ProtocolMessage.Type.CHAT_THEME_SETTING, // 34
        chatThemeSetting: {
            settingTimestampMs: Date.now(), // int64 / Long / number

            // Optional: Reset chat back to WhatsApp's default theme
            clearTheme: false,

            // Optional: Official bubble color scheme identifier
            colorSchemeId: 'Red@Minimal',

            // Wallpaper (oneof — choose ONE of the modes below):

            // Mode A: Custom Encrypted HD Image (/mms/chat-wallpaper-image)
            customImage: {
                directPath: '/v/t62.7118-24/...',
                mediaKey: Uint8Array(32),      // HKDF('WhatsApp Chat Wallpaper Keys')
                fileEncSha256: Uint8Array(32), // SHA-256(IV || AES-CBC || HMAC10)
                fileSha256: Uint8Array(32),    // SHA-256(plaintext JPEG)
                dimLevel: 0.2                  // float [0.0 .. 1.0]
            },

            // Mode B: Solid Light/Dark ARGB Wallpaper + Optional Doodle Overlay
            solidColor: {
                backgroundLightArgb: 0xffdc2626, // uint32 0xAARRGGBB
                backgroundDarkArgb: 0xff1a0508,  // uint32 0xAARRGGBB
                doodleLightArgb: 0xfff87171,     // optional uint32
                doodleDarkArgb: 0xff7f1d1d,      // optional uint32
                isDoodleEnabled: true
            },

            // Mode C: Built-in Stock Wallpaper
            stockImage: {
                stockImageId: 'wallpaper_1', // 'wallpaper_1' .. 'wallpaper_6'
                dimLevel: 0.15
            },

            // Mode D: Classic Default Wallpaper
            defaultWallpaper: {
                isDoodleEnabled: true
            }
        }
    }
}
```

---

## 3. Verified `colorSchemeId` Identifiers (`WA_OFFICIAL_COLOR_SCHEMES`)

| Alias / Short Name | Official Wire `colorSchemeId` | Visual Style |
| :--- | :--- | :--- |
| `blue` / `default-blue` | `Default-Blue@Minimal` | Minimalist Azure Blue |
| `default-blue@tonal` | `Default-Blue@Tonal@Minimal` | Tonal Ocean Blue |
| `emerald` | `Emerald@Minimal` | Crisp Emerald Green |
| `emerald@tonal` | `Emerald@Tonal@Minimal` | Tonal Forest Emerald |
| `pink` | `Pink@Minimal` | Sakura / Rose Pink |
| `red` | `Red@Minimal` | Crimson Red |
| `royal-blue` | `Royal-Blue@Minimal` | Deep Royal Sapphire |
| `purple` / `tyrian-purple` | `Tyrian-Purple@Minimal` | Tyrian Imperial Purple |
| `green` / `whatsapp-green` | `WhatsApp-Green@Minimal` | Classic WhatsApp Green |

---

## 4. Ready-to-Use API in `@eduh_dev021/wappmeow`

```ts
import { readFile } from 'node:fs/promises'
import { WaClient } from '@eduh_dev021/wappmeow'

// 1. Custom HD Wallpaper + Crimson Bubble Scheme (auto-encrypted & cached by SHA-256!)
await client.message.sendTheme(chatJid, {
    colorSchemeId: 'Red@Minimal',
    media: await readFile('./wallpaper-hd.jpg'), // Uint8Array | filePath | Readable
    dimLevel: 20 // 0..100% or 0..1 float
})

// 2. Curated Solid-Color Preset (CRIMSON_DARK, CYBERPUNK, DRACULA, SAKURA, MIDNIGHT, OCEAN...)
await client.message.sendTheme(chatJid, {
    palette: 'CRIMSON_DARK'
})

// 3. Custom Hex Light/Dark Solid ARGB + Doodle Colors
await client.message.sendTheme(chatJid, {
    colorSchemeId: 'Royal-Blue@Minimal',
    solidColor: {
        light: '#0284C7',
        dark: '#082F49',
        doodleLight: '#7DD3FC',
        doodleDark: '#0369A1',
        isDoodleEnabled: true
    }
})

// 4. Pre-upload once, apply to 100+ chats with zero re-upload overhead
const wallpaper = await client.message.uploadWallpaper('./brand-bg.jpg')
await client.message.sendTheme(groupJid, {
    colorSchemeId: 'Tyrian-Purple@Minimal',
    customImage: wallpaper,
    dimLevel: 0.25
})

// 5. Reset Chat Theme to WhatsApp Default
await client.message.clearTheme(chatJid)
```
