# Changelog — `@eduh_dev021/wappmeow`

## 1.14.1

- **Compressão Progressiva Automática `<= 1 MB` na Figurinha + Áudio Longo (até 10+ minutos)**:
  - `toWebpSticker` / `sendAudioSticker` agora comprimem automaticamente qualquer imagem, GIF, vídeo ou WebP grande em múltiplos estágios (`libwebp` `-compression_level 6`, ajuste progressivo de FPS/qualidade/escala interna com canvas `512x512` transparente) garantindo **nunca passar de `1 MB` (`1_000_000` bytes)** e preservando **até `15` segundos** de animação (`WA_DEFAULT_MAX_STICKER_SECONDS = 15`).
  - `toStickerAudio` / `sendAudioSticker` suportam **áudios de até `10` minutos (`600s`) por padrão** (`WA_DEFAULT_MAX_AUDIO_SECONDS = 600`, Opus `48k` VBR até `64 MiB`), ou duração **100% ilimitada** passando `maxAudioSeconds: 0`.

## 1.14.0

- **Suporte Nativo Completo a Figurinhas com Áudio (`audioStickerMessage` — campo 134 + `StickerMessage.audioMessage` campo 26)**:
  - `client.message.sendAudioSticker(jid, input, options)` e `client.message.send(jid, { type: 'audio-sticker', ... })`.
  - Aceita `Buffer`/`Uint8Array`, caminho de arquivo, `Readable` **ou diretamente eventos `WaIncomingMessageEvent` / `Proto.IMessage`** (imagem, vídeo, figurinha ou áudio marcado).
  - Conversão automática nativa via `ffmpeg` (`toWebpSticker` `512x512 <= 2 MiB` + `toStickerAudio` `audio/ogg; codecs=opus` `48kHz`), incluindo extração simultânea de WebP animado + trilha sonora a partir de um único vídeo!
  - Inspetores binários em puro TypeScript sem processos externos quando já em WebP + OGG/Opus (`detectWebpMetadata` `VP8`/`VP8L`/`VP8X`/`ANMF` + `parseOggOpusDurationSeconds`).
  - Recebimento e download nativos: `isAudioStickerMessage()`, `extractAudioSticker()` (com fallback `$unknowns`) e `client.message.downloadAudioSticker()`.

## 1.13.0

- **Temas de Conversa & Papel de Parede Nativos (`CHAT_THEME_SETTING = 34`)**: `sendTheme()`, `clearTheme()`, `uploadWallpaper()`, `WA_OFFICIAL_COLOR_SCHEMES` (20 paletas oficiais) e `WA_THEME_PALETTES`.
- **Álbuns, GIFs e Status de Canal**: `sendAlbum()`, suporte nativo a `{ type: 'gif' }` e métodos completos de `client.newsletter.{sendStatus, reactStatus, revokeStatus, fetchStatuses, fetchStatusUpdates}`.
- **Versão Oficial Web & Android com Validade Automática**:
  - `fetchLatestWaWebVersion()` e `fetchWaWebVersionHistory()` puxando direto de `https://wppconnect.io/pt-BR/whatsapp-versions/` com validação de `expiresAt` (`isExpired === false`) e fallback automático (`versions.json` -> `sw.js`).
  - `fetchLatestWaMobileVersion()` atualizado para Android (`2.YY.WW.RR`) com validação de janela de 60 dias (`apkpure` -> `google-play`).
  - `recoverFromClientTooOld` ativo por padrão (`true`) e renovação automática caso `WA_VERSION_EXPIRES_AT` / `WA_MOBILE_VERSION_EXPIRES_AT` expirem.
- **Melhorias de Estabilidade (`whatsmeow` Nov 2026)**: NACK `495` em `msmsg` do Meta AI, mídias sem criptografia (`encSHA256 == plainSHA256`), cabeçalhos CDN oficiais, desencapsulamento de `SpoilerMessage` e `Poll Add Option`.
- **Documentação Unificada Completa (`README.md`)**: 21 seções cobrindo 100% da base `zapo-js`, equivalências `Baileys` e recursos exclusivos `wappmeow`.
