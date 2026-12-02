<div align="center">

# 🐾 `@eduh_dev021/wappmeow`

**Engine WhatsApp Multi-Device (Web & Android) em TypeScript / JavaScript (`CJS` + `ESM`)**
<br />
*Figurinhas com Áudio Nativas (`audioStickerMessage`) • Temas de Conversa • Álbuns de Mídia • Botões & Listas • VoIP em Tempo Real • Renovação Automática de Versão*

[![npm version](https://img.shields.io/npm/v/@eduh_dev021/wappmeow?style=for-the-badge&logo=npm&logoColor=white&color=DC2626)](https://www.npmjs.com/package/@eduh_dev021/wappmeow)
[![npm downloads](https://img.shields.io/npm/dt/@eduh_dev021/wappmeow?style=for-the-badge&logo=npm&logoColor=white&color=EF4444)](https://www.npmjs.com/package/@eduh_dev021/wappmeow)
[![WA Web](https://img.shields.io/badge/WA_Web-2.3000.1056670190-10B981?style=for-the-badge&logo=whatsapp&logoColor=white)](https://wppconnect.io/pt-BR/whatsapp-versions/)
[![WA Android](https://img.shields.io/badge/WA_Android-2.26.46.82-059669?style=for-the-badge&logo=android&logoColor=white)](./spec/version/version.json)
[![Node](https://img.shields.io/badge/Node-%3E%3D20.9.0-16A34A?style=for-the-badge&logo=nodedotjs&logoColor=white)](./package.json)
[![TypeScript](https://img.shields.io/badge/TypeScript-CJS_%2B_ESM-2563EB?style=for-the-badge&logo=typescript&logoColor=white)](./tsconfig.json)
[![License](https://img.shields.io/badge/Licen%C3%A7a-MIT-F59E0B?style=for-the-badge)](./LICENSE)

[**Instalação**](#1-instalação) · [**Bancos de Sessão**](#2-configurando-o-banco-de-sessão) · [**Conectar (QR / Código)**](#3-conectando-ao-whatsapp) · [**Enviar Mensagens & Botões**](#7-enviando-mensagens-clientmessagesend--todos-os-tipos) · [**Temas de Conversa**](#8-temas-de-conversa-e-papel-de-parede) · [**Grupos**](#11-grupos-e-comunidades-clientgroup) · [**VoIP**](#18-chamadas-de-voz-voip-plugins-wam-mobile-e-email) · [**Migração (`zapo` & `Baileys`)**](#21-migração--equivalência-completa-de-zapo-js-e-da-baileys-para-wappmeow)

</div>

---

### Por que usar a `@eduh_dev021/wappmeow`?

| Recurso | O que você tem pronto para usar |
| :--- | :--- |
| 🔊 **Figurinhas com Áudio Nativas** | `sendAudioSticker()` e `{ type: 'audio-sticker' }` (converte foto/vídeo p/ WebP 512x512 + MP3/vídeo p/ OGG Opus automaticamente ou extrai ambos de um único vídeo!). |
| 🎨 **Temas de Conversa & Wallpaper** | `sendTheme()`, `clearTheme()`, `uploadWallpaper()` + 20 esquemas de cores oficiais (`WA_OFFICIAL_COLOR_SCHEMES`). |
| 🖼️ **Álbuns, GIFs, PTV & Botões** | `sendAlbum()` nativo, `type: 'gif'` automático, vídeo redondo (`ptv`), `interactiveMessage`, `listMessage`, enquetes e eventos. |
| 🔄 **Versão Web & Android com Validade** | Puxa e valida `Expiração` direto de [`wppconnect.io/pt-BR/whatsapp-versions`](https://wppconnect.io/pt-BR/whatsapp-versions/) (Web) e feed Android (`2.YY.WW.RR`), com auto-recovery `405` ligado por padrão. |
| 🗄️ **Zero Corrupção de Sessão** | `createStore` oficial com **SQLite** (arquivo único), **Redis**, **PostgreSQL**, **MySQL**, **MongoDB** ou **Memória**, suportando múltiplas sessões no mesmo banco. |
| 📞 **VoIP, Canais, Meta AI & Rust** | Chamadas de voz 1:1/grupo (`voipPlugin`), Status de Canal (`newsletter.*Status`), Telemetria `wamPlugin` e criptografia nativa Rust (`N-API` / `WASM`). |
| 🔁 **100% Compatível com `zapo-js`** | Drop-in direto para projetos `zapo-js` (mesma API e mesmo banco sem migração) + guia completo de equivalência para quem vem da `@whiskeysockets/baileys`. |

---

## Sumário Completo

1. [Instalação](#1-instalação)
2. [Configurando o Banco de Sessão (SQLite, Memória, Redis, Postgres, MySQL, Mongo)](#2-configurando-o-banco-de-sessão)
3. [Conectando ao WhatsApp (QR Code, Código de Pareamento de 8 Dígitos, Reconexão e Logout)](#3-conectando-ao-whatsapp)
4. [Opções do `new WaClient(options)`](#4-opções-do-new-waclientoptions)
5. [Todos os Eventos (`client.on`)](#5-todos-os-eventos-clienton)
6. [Lendo Mensagens Recebidas (Texto, Mídia, Grupo, LID/PN, Quoted)](#6-lendo-mensagens-recebidas)
7. [Enviando Mensagens (`client.message.send`) — Todos os Tipos](#7-enviando-mensagens-clientmessagesend--todos-os-tipos)
   - [Texto, Menções, Responder (Quote), Encaminhar e Link Preview](#71-texto-menções-responder-quote-encaminhar-e-link-preview)
   - [Editar, Apagar (Revoke), Reagir, Fixar (Pin) e Manter (Keep)](#72-editar-apagar-revoke-reagir-fixar-pin-e-manter-keep)
   - [Imagem, Vídeo, GIF, Recado de Vídeo Redondo (PTV) e Visualização Única (`viewOnce`)](#73-imagem-vídeo-gif-recado-de-vídeo-ptv-e-viewonce)
   - [Áudio, Nota de Voz Gravada (`ptt: true`) e Documento (PDF/ZIP/APK)](#74-áudio-nota-de-voz-ptt-e-documento)
   - [Figurinha (`sticker`), Pacote de Figurinhas (`sticker-pack`) e Álbum (`sendAlbum`)](#75-figurinha-pacote-de-figurinhas-e-álbum-sendalbum)
   - [Localização, Contato (vCard), Enquetes (`poll`) e Eventos (`event`)](#76-localização-contato-vcard-enquetes-e-eventos)
   - [Botões Interativos (`interactiveMessage`), Listas (`listMessage`) e Convite de Grupo](#77-botões-interativos-listas-e-convite-de-grupo)
8. [Temas de Conversa e Papel de Parede (`sendTheme`, `clearTheme`, `uploadWallpaper`)](#8-temas-de-conversa-e-papel-de-parede)
9. [Baixar Mídias, Upload Manual e Re-upload (`downloadBytes`, `downloadToFile`, `upload`)](#9-baixar-mídias-upload-manual-e-re-upload)
10. [Confirmação de Leitura (Blue Ticks) e Presença ("Digitando...", "Gravando áudio...", Online)](#10-confirmação-de-leitura-e-presença)
11. [Grupos e Comunidades (`client.group.*` — Todos os Métodos)](#11-grupos-e-comunidades-clientgroup)
12. [Ações na Conversa: Silenciar, Fixar, Arquivar, Limpar, Favoritar e Histórico (`client.chat.*`)](#12-ações-na-conversa-clientchat)
13. [Perfil, Foto, Recado (Bio), `@username` e Consultar LID/Número (`client.profile.*`)](#13-perfil-foto-recado-username-e-consultar-lidnúmero-clientprofile)
14. [Privacidade e Bloquear/Desbloquear Contatos (`client.privacy.*`)](#14-privacidade-e-bloqueardesbloquear-contatos-clientprivacy)
15. [Status / Stories (`client.status.*`) e Listas de Transmissão (`client.broadcastList.*`)](#15-status--stories-e-listas-de-transmissão)
16. [Canais / Newsletters e Status de Canal (`client.newsletter.*`)](#16-canais--newsletters-e-status-de-canal-clientnewsletter)
17. [WhatsApp Business, Meta AI Bots, Controle de Sessão Signal/Cotas, `ignoreKey`, Proxy e Raw Nodes](#17-whatsapp-business-meta-ai-chamadas-ignorekey-proxy-e-raw-nodes)
18. [Chamadas de Voz VoIP (`voipPlugin`), Telemetria (`wamPlugin`), Plugins (`defineWaClientPlugin`), Mobile & Email](#18-chamadas-de-voz-voip-plugins-wam-mobile-e-email)
19. [Processador de Mídia (`media-utils`), Acelerador Rust (`native`), Fake Server e MCP Server](#19-processador-de-mídia-acelerador-rust-fake-server-e-mcp-server)
20. [Utilitários de JID, Versão WA Web e Subpath Imports](#20-utilitários-de-jid-versão-wa-web-e-subpath-imports)
21. [Migração & Equivalência Completa: De `zapo-js` **e** da `Baileys` para `@eduh_dev021/wappmeow`](#21-migração--equivalência-completa-de-zapo-js-e-da-baileys-para-wappmeow)

---

## 1. Instalação

```bash
# Instalação base
npm install @eduh_dev021/wappmeow ws pino qrcode-terminal

# Recomendado para produção (Banco SQLite + Miniaturas/Áudio automáticos + Acelerador nativo)
npm install @eduh_dev021/wappmeow-store-sqlite \
            @eduh_dev021/wappmeow-media-utils \
            @eduh_dev021/wappmeow-native
```

Funciona tanto com **ESM (`import`)** quanto com **CommonJS (`require`)**:

```ts
// ESM / TypeScript
import { WaClient, createStore } from '@eduh_dev021/wappmeow'

// CommonJS
const { WaClient, createStore } = require('@eduh_dev021/wappmeow')
```

---

## 2. Configurando o Banco de Sessão

Diferente do `useMultiFileAuthState` da Baileys (que corrompe JSONs em alta concorrência), a `wappmeow` usa `createStore(...)` com suporte a **SQLite**, **Memória**, **Redis**, **PostgreSQL**, **MySQL** ou **MongoDB**, além de suportar múltiplas sessões no mesmo banco trocando apenas o `sessionId`.

### Opção A: SQLite em Arquivo Único (Recomendado para Bots)

```ts
import { createStore } from '@eduh_dev021/wappmeow'
import { createSqliteStore } from '@eduh_dev021/wappmeow-store-sqlite'

const store = createStore({
    backends: {
        sqlite: createSqliteStore({
            path: './sessao/auth.sqlite',
            driver: 'auto' // usa better-sqlite3 ou node:sqlite automaticamente
        })
    },
    providers: {
        auth: 'sqlite',
        signal: 'sqlite',
        preKey: 'sqlite',
        session: 'sqlite',
        identity: 'sqlite',
        senderKey: 'sqlite',
        appState: 'sqlite',
        privacyToken: 'sqlite',
        messages: 'sqlite', // necessário para retry, enquetes, edições e shareGroupHistory
        threads: 'sqlite',
        contacts: 'sqlite'
    }
})
```

### Opção B: Somente em Memória (Para Testes Rápidos)

```ts
import { createStore } from '@eduh_dev021/wappmeow'

const store = createStore({
    backends: {},
    providers: {
        auth: 'memory',
        signal: 'memory',
        preKey: 'memory',
        session: 'memory',
        identity: 'memory',
        senderKey: 'memory',
        appState: 'memory',
        privacyToken: 'memory',
        messages: 'memory',
        threads: 'memory',
        contacts: 'memory'
    }
})
```

### Opção C: Todos os Bancos Externos (`Redis`, `PostgreSQL`, `MySQL`, `MongoDB`) e Mix de Stores

Assim como na base `zapo-js`, você tem **11 domínios persistentes** (`auth`, `signal`, `preKey`, `session`, `identity`, `senderKey`, `appState`, `privacyToken`, `messages`, `threads`, `contacts` — os 3 últimos aceitam `'none'` para economizar disco se você não quiser arquivar histórico) e **4 domínios de cache** (`retry`, `groupMetadata`, `deviceList`, `messageSecret` configuráveis em `cacheProviders`).

```ts
// 1. Redis (@eduh_dev021/wappmeow-store-redis + ioredis) — TTL nativo sem poller!
import { createRedisStore } from '@eduh_dev021/wappmeow-store-redis'

const redisBackend = createRedisStore({
    redis: { host: '127.0.0.1', port: 6379 },
    keyPrefix: 'wa:',
    storeTtlMs: {
        messagesMs: 30 * 24 * 60 * 60 * 1000, // expira histórico após 30 dias
        signalMs: 90 * 24 * 60 * 60 * 1000    // sliding TTL para sessões ociosas
    }
})

// 2. PostgreSQL (@eduh_dev021/wappmeow-store-postgres + pg)
import { createPostgresStore } from '@eduh_dev021/wappmeow-store-postgres'

const pgBackend = createPostgresStore({
    pool: { connectionString: process.env.DATABASE_URL },
    tablePrefix: 'wa_'
})
const pgPoller = pgBackend.startCleanup('bot-principal') // limpa caches expirados em background

// 3. MySQL / MariaDB (@eduh_dev021/wappmeow-store-mysql + mysql2)
import { createMysqlStore } from '@eduh_dev021/wappmeow-store-mysql'

const mysqlBackend = createMysqlStore({
    pool: { host: '127.0.0.1', user: 'root', password: '123', database: 'bot' },
    tablePrefix: 'wa_'
})
const mysqlPoller = mysqlBackend.startCleanup('bot-principal')

// 4. MongoDB (@eduh_dev021/wappmeow-store-mongo + mongodb) — TTL index automático!
import { createMongoStore } from '@eduh_dev021/wappmeow-store-mongo'

const mongoBackend = createMongoStore({
    db: { uri: 'mongodb://127.0.0.1:27017', database: 'bot' },
    collectionPrefix: 'wa_'
})

// 5. Exemplo Avançado (Híbrido): Sessão no Postgres + Caches rápidos no Redis + Sem salvar mensagens
const storeHibrido = createStore({
    backends: { pg: pgBackend, redis: redisBackend },
    providers: {
        auth: 'pg',
        signal: 'pg',
        preKey: 'pg',
        session: 'pg',
        identity: 'pg',
        senderKey: 'pg',
        appState: 'pg',
        privacyToken: 'pg',
        messages: 'none', // 'none' desativa arquivo de mensagens para gastar 0 disco
        threads: 'none',
        contacts: 'pg'
    },
    cacheProviders: {
        retry: 'redis',
        groupMetadata: 'redis',
        deviceList: 'redis',
        messageSecret: 'redis'
    }
})
```

### Compartilhando a Mesma Conexão SQLite com Seu Bot

```ts
import { createSqliteStore, openSqliteConnection } from '@eduh_dev021/wappmeow-store-sqlite'

const conn = await openSqliteConnection({
    path: './app.sqlite',
    sessionId: 'compartilhado',
    pragmas: { journal_mode: 'WAL', synchronous: 'NORMAL' }
})
const store = createStore({
    backends: { sqlite: createSqliteStore({ connection: conn }) },
    providers: {
        auth: 'sqlite', signal: 'sqlite', senderKey: 'sqlite', appState: 'sqlite', privacyToken: 'sqlite'
    }
})
```

---

## 3. Conectando ao WhatsApp

### Conexão via QR Code + Reconexão Automática

> **Importante:** Registre os eventos (`client.on(...)`) **antes** de chamar `client.connect()`.

```ts
import qrcode from 'qrcode-terminal'
import { WaClient, createStore, createPinoLogger } from '@eduh_dev021/wappmeow'
import { createSqliteStore } from '@eduh_dev021/wappmeow-store-sqlite'
import { createMediaProcessor } from '@eduh_dev021/wappmeow-media-utils'

const logger = await createPinoLogger({ level: 'info', pretty: true })

const store = createStore({
    backends: { sqlite: createSqliteStore({ path: './sessao/bot.sqlite' }) },
    providers: {
        auth: 'sqlite',
        signal: 'sqlite',
        preKey: 'sqlite',
        session: 'sqlite',
        identity: 'sqlite',
        senderKey: 'sqlite',
        appState: 'sqlite',
        privacyToken: 'sqlite',
        messages: 'sqlite',
        threads: 'sqlite',
        contacts: 'sqlite'
    }
})

const client = new WaClient(
    {
        store,
        sessionId: 'bot-principal',
        deviceBrowser: 'Chrome',
        deviceOsDisplayName: 'Windows',
        markOnlineOnConnect: true,
        media: {
            processor: createMediaProcessor() // gera thumbs, duração e waveform de áudio sozinho
        }
    },
    logger
)

// Exibe o QR Code no terminal
client.on('auth_qr', ({ qr }) => {
    qrcode.generate(qr, { small: true })
})

client.on('auth_paired', ({ credentials }) => {
    console.log('Pareado com sucesso! JID:', credentials.meJid, 'LID:', credentials.meLid)
})

// Monitora conexão e reconecta se cair (exceto se foi desconectado pelo celular/logout)
client.on('connection', ({ status, reason, isLogout }) => {
    console.log('Conexão:', status, '| Motivo:', reason)
    if (status === 'close' && !isLogout && reason !== 'client_disconnected') {
        setTimeout(() => {
            client.connect().catch((err) => console.error('Erro ao reconectar:', err))
        }, 3000)
    }
})

await client.connect()
```

### Conexão via Código de Pareamento de 8 Dígitos (Pairing Code)

Dispare o `client.connect()` sem `await` (pois ele só resolve após parear), aguarde o evento `auth_pairing_required` e chame `client.auth.requestPairingCode(...)`:

```ts
// 1. Inicia o handshake em paralelo
void client.connect()

// 2. Aguarda o servidor liberar a tela de pareamento
await new Promise<void>((resolve) => client.once('auth_pairing_required', () => resolve()))

// 3. Solicita o código (somente números, com DDI + DDD + número)
const code = await client.auth.requestPairingCode(
    '559774004582', // número do bot
    true,           // enviar notificação push no celular (opcional, padrão true)
    'EDUH2026'      // código personalizado de 8 caracteres (opcional)
)

console.log('Digite no seu WhatsApp:', code.match(/.{1,4}/g)?.join('-'))
```

### Métodos de Controle de Conexão e Sessão

```ts
// Retorna { connected, registered, hasQr, hasPairingCode }
const estado = client.getState()

// Retorna credenciais atuais ({ meJid, meLid, meDisplayName, ... }) ou null
const creds = client.getCredentials()

// Retorna diferença de relógio entre sua máquina e a Meta (ms)
const skewMs = client.getClockSkewMs()

// Desconecta o socket sem apagar a sessão salva (pode chamar connect() depois)
await client.disconnect()

// Faz logout oficial no servidor do WhatsApp e limpa os dados da sessão
await client.logout()

// Limpa apenas as credenciais locais sem enviar IQ de logout (forçar novo QR)
await client.auth.clearStoredCredentials()
```

---

## 4. Opções do `new WaClient(options)`

| Opção | Tipo | Descrição |
| :--- | :--- | :--- |
| `store` | `WaStore` | **Obrigatório.** Instância criada com `createStore(...)`. |
| `sessionId` | `string` | **Obrigatório.** Nome da sessão no banco (ex.: `'principal'`, `'cliente_01'`). |
| `deviceBrowser` | `string` | Navegador exibido em *Aparelhos Conectados* (ex.: `'Chrome'`, `'Ubuntu'`, `'Mac OS'`). |
| `deviceOsDisplayName` | `string` | Nome do SO exibido no celular (ex.: `'Windows'`, `'Linux'`, `'macOS'`). |
| `version` | `string \| (() => string \| Promise<string>)` | Versão WA Web (`2.3000.x`) ou Android (`2.YY.WW.RR`), ou função assíncrona executada ao conectar. |
| `autoFetchLatestVersion` | `boolean` | Se `true`, puxa antes de conectar a versão válida mais recente de `wppconnect.io/pt-BR/whatsapp-versions/` (Web) ou do feed Android. *(Mesmo omitido, atualiza sozinho se a validade `WA_VERSION_EXPIRES_AT` / `WA_MOBILE_VERSION_EXPIRES_AT` já tiver vencido!)* |
| `markOnlineOnConnect` | `boolean` | Se `true`, fica Online ao conectar; se `false`, mantém o status do celular principal. |
| `recoverFromClientTooOld` | `boolean` | **Ativo por padrão (`true`).** Se o WhatsApp recusar com `405 / client_too_old`, puxa a versão válida (Web ou Android) e reconecta sozinho. |
| `history` | `{ enabled?: boolean; requireFullSync?: boolean }` | Controla o recebimento do histórico inicial ao parear. |
| `media` | `{ processor?: WaMediaProcessor }` | Processador automático de thumbs, duração de vídeo/áudio e normalização de voz PTT. |
| `linkPreview` | `{ enabled?: boolean; fetcher?: WaLinkPreviewFetcher }` | Ativa/customiza prévia automática de links em mensagens de texto. |
| `addons` | `{ persistAllSecrets?: boolean }` | Salva `messageSecret` de todas as mensagens para descriptografar edições/reações futuras. |
| `proxy` | `WaClientProxyOptions` | Proxy separado para WebSocket (`ws`), upload (`mediaUpload`) e download (`mediaDownload`). |
| `connectTimeoutMs` | `number` | Timeout para abrir conexão WebSocket (padrão `15000`). |
| `iqTimeoutMs` | `number` | Timeout padrão de queries IQ (padrão `20000`). |
| `nodeQueryTimeoutMs` | `number` | Timeout geral de queries de nós XMPP. |
| `keepAliveIntervalMs` | `number` | Intervalo de ping keep-alive da conexão. |
| `messageAckTimeoutMs` | `number` | Tempo máximo aguardando ACK de envio de mensagem. |
| `messageMaxAttempts` | `number` | Tentativas automáticas de reenvio caso o ACK expire. |
| `writeBehind` | `WaWriteBehindOptions` | Agrupa escritas no banco em lote para máxima performance sob flood. |

---

## 5. Todos os Eventos (`client.on`)

Todos os eventos possuem tipagem automática completa:

| Evento | Quando Dispara / O que Entrega |
| :--- | :--- |
| `auth_qr` | `{ qr, ttlMs }` — Novo QR Code gerado para leitura. |
| `auth_pairing_required` | `{ forceManual }` — Handshake pronto para chamar `client.auth.requestPairingCode(...)`. |
| `auth_pairing_code` | `{ code }` — Código de pareamento emitido. |
| `auth_paired` | `{ credentials }` — Aparelho pareado com sucesso (`meJid`, `meLid`). |
| `auth_passkey_required` | `{ hasSigner }` — Conta exigiu confirmação Passkey/WebAuthn. |
| `connection` | `{ status: 'open' \| 'close' \| 'connecting', reason, code, isLogout, isNewLogin }`. |
| `message` | `WaIncomingMessageEvent` — Nova mensagem recebida (PV, grupo, status ou canal). |
| `message_send` | `{ to, id, message }` — Toda mensagem enviada por este cliente. |
| `message_addon` | Reações criptografadas, votos em enquetes (`poll_vote`), respostas de eventos (`event_response`), edições. |
| `message_protocol` | Mensagens de protocolo recebidas (mensagens apagadas/revoke, modo temporário, temas de chat, pins). |
| `message_unavailable` | Mensagem que não pôde ser entregue diretamente e entrou na fila de resgate do celular principal. |
| `message_bot_chunk` | Chunks de streaming em tempo real de respostas da Meta AI (`@bot`). |
| `receipt` | `{ status: 'delivered' \| 'read' \| 'played' \| 'inactive', messageIds, participantJid, ... }`. |
| `presence` | `{ chatJid, type: 'available' \| 'unavailable', lastSeen, groupOnlineCount }`. |
| `chatstate` | `{ chatJid, participantJid, state: 'composing' \| 'recording' \| 'paused', media }`. |
| `group` | Eventos de grupo em tempo real: entrada, saída, ban, promote, demote, nome, descrição, aprovação, subgrupos. |
| `call` | `{ callId, callCreatorJid, callerPnJid, groupJid, isVideo, type, callerPushName, ... }` — Chamadas de voz/vídeo. |
| `newsletter` | Eventos de canal (mudança de metadados, cargo, exclusão, mute). |
| `newsletter_message_update` | Atualizações de contadores de reações e votos em mensagens de canal. |
| `privacy` | Mudança nas configurações de privacidade sincronizada de outro aparelho. |
| `blocklist` | Lista de bloqueados atualizada (`{ jids, entries }`). |
| `picture` | Foto de perfil de usuário ou grupo alterada/removida. |
| `business` | Perfil comercial atualizado. |
| `own_username` | `{ kind: 'set' \| 'delete' \| 'modify', username }` — Seu `@username` mudou. |
| `mutation` | Mutação de App-State recebida (chat silenciado, fixado, arquivado, lido, mensagem favoritada). |
| `mutation_send` | Mutação de App-State disparada por este cliente. |
| `history_sync_chunk` | Pacote de mensagens históricas sincronizado do aparelho principal. |
| `group_history_bundle` | Pacote de histórico de grupo recebido ao entrar em um grupo com histórico compartilhado. |
| `offline_resume` | Resumo de reconexão após processar fila de mensagens offline. |
| `offline_thread_metadata` | Metadados e contadores de não-lidas das conversas no resume offline. |
| `stream_failure` | Falha crítica reportada pelo stream da Meta. |
| `stanza_error` | Nó `<error>` recebido do servidor. |

---

## 6. Lendo Mensagens Recebidas

Use os utilitários nativos `unwrapMessage`, `getContentType` e `getContextInfo` para desencapsular automaticamente mensagens temporárias (`ephemeralMessage`), visualização única (`viewOnceMessageV2`), documentos com legenda, stickers Lottie/áudio e spoilers:

```ts
import { unwrapMessage, getContentType, getContextInfo } from '@eduh_dev021/wappmeow'

client.on('message', async (ev) => {
    // Dados da chave (identificadores prontos!)
    const chatJid = ev.key.remoteJid          // JID da conversa (@s.whatsapp.net, @lid, @g.us, @newsletter)
    const messageId = ev.key.id               // ID da mensagem
    const fromMe = ev.key.fromMe              // true se foi enviada pelo próprio bot
    const isGroup = ev.key.isGroup            // true se for grupo (@g.us)
    const isNewsletter = ev.key.isNewsletter  // true se for canal (@newsletter)
    const isBroadcast = ev.key.isBroadcast    // true se for status@broadcast / lista
    const pushName = ev.pushName ?? 'Usuário' // Nome de exibição de quem enviou

    // Quem enviou de fato (no grupo é participant; no PV é remoteJid)
    // Dica: participantAlt / remoteJidAlt trazem o número @s.whatsapp.net quando o chat usa @lid!
    const senderJid = isGroup ? (ev.key.participant ?? '') : chatJid
    const senderPn = isGroup
        ? (ev.key.participantAlt ?? ev.key.participant)
        : (ev.key.remoteJidAlt ?? chatJid)

    if (!ev.message || fromMe) return

    // Remove envelopes (viewOnce, ephemeral, spoiler, documentWithCaption, etc.)
    const msg = unwrapMessage(ev.message)
    const tipo = getContentType(msg) // 'conversation' | 'extendedTextMessage' | 'imageMessage' | 'videoMessage' | ...

    // Extrai texto ou legenda de qualquer tipo de mídia
    const body =
        msg.conversation ??
        msg.extendedTextMessage?.text ??
        msg.imageMessage?.caption ??
        msg.videoMessage?.caption ??
        msg.documentMessage?.caption ??
        msg.buttonsResponseMessage?.selectedButtonId ??
        msg.listResponseMessage?.singleSelectReply?.selectedRowId ??
        msg.templateButtonReplyMessage?.selectedId ??
        ''

    // Extrai informações de resposta (mensagem marcada/quoted) e menções
    const ctx = getContextInfo(msg)
    const quotedMsg = ctx?.quotedMessage      // Proto.IMessage da mensagem respondida
    const quotedId = ctx?.stanzaId            // ID da mensagem respondida
    const quotedSender = ctx?.participant     // Autor da mensagem respondida
    const mentionedJids = ctx?.mentionedJid ?? []

    console.log(`[${tipo}] ${pushName} (${senderPn}): ${body}`)
})
```

### Lendo Votos de Enquetes, Reações Criptografadas e Respostas de Eventos (`message_addon`)

```ts
client.on('message_addon', (addon) => {
    console.log('Tipo de addon:', addon.kind) // 'poll_vote' | 'reaction' | 'event_response' | 'edit' | ...
    console.dir(addon, { depth: null })
})
```

---

## 7. Enviando Mensagens (`client.message.send`) — Todos os Tipos

`client.message.send(to, content, options?)` aceita número puro (`'559774004582'`), JID de usuário (`'...@s.whatsapp.net'`), LID (`'...@lid'`), grupo (`'...@g.us'`) ou canal (`'...@newsletter'`).

### 7.1 Texto, Menções, Responder (Quote), Encaminhar e Link Preview

```ts
// 1. Texto simples (atalho direto com string)
await client.message.send(chatJid, 'Olá, mundo!')

// 2. Responder uma mensagem recebida (passando o evento `ev` ou `ev.key` em `quote`)
await client.message.send(chatJid, 'Respondendo sua mensagem!', {
    quote: ev
})

// 3. Mencionar usuários no grupo
await client.message.send(groupJid, {
    type: 'text',
    text: 'Atenção @559774004582 e @5511999999999!'
}, {
    mentions: ['559774004582@s.whatsapp.net', '5511999999999@s.whatsapp.net'],
    quote: ev
})

// 4. Encaminhar mensagem (com selo "Encaminhada" ou "Encaminhada com frequência")
await client.message.send(destinoJid, ev.message!, {
    forward: true // ou { score: 999 } para "Encaminhada com frequência"
})

// 5. Texto com Link Preview customizado (ou linkPreview: false para desativar)
await client.message.send(chatJid, {
    type: 'text',
    text: 'Confira a documentação: https://npmjs.com/package/@eduh_dev021/wappmeow',
    linkPreview: {
        url: 'https://npmjs.com/package/@eduh_dev021/wappmeow',
        title: '@eduh_dev021/wappmeow',
        description: 'Biblioteca WhatsApp Web completa em TypeScript'
    }
})
```

### 7.2 Editar, Apagar (Revoke), Reagir, Fixar (Pin) e Manter (Keep)

```ts
// 1. Enviar e depois EDITAR a própria mensagem
const enviada = await client.message.send(chatJid, 'Texto com erro de digitaçã')
await client.message.send(chatJid, 'Texto corrigido!', {
    editKey: { id: enviada.id }
})

// 2. Apagar mensagem para todos ( funciona para mensagens do bot ou de membros se o bot for admin!)
await client.message.send(chatJid, {
    type: 'revoke',
    target: ev // pode passar o evento `ev` inteiro ou `{ remoteJid, id, fromMe, participant }`
})

// 3. Reagir com emoji a uma mensagem
await client.message.send(chatJid, {
    type: 'reaction',
    emoji: '🩸',
    target: ev
})

// 4. Remover a reação (basta enviar emoji vazio '')
await client.message.send(chatJid, {
    type: 'reaction',
    emoji: '',
    target: ev
})

// 5. Fixar mensagem no topo da conversa / grupo (24h = 86400, 7d = 604800, 30d = 2592000)
await client.message.send(chatJid, {
    type: 'pin',
    target: ev,
    durationSecs: 604_800 // 7 dias
})

// 6. Desafixar mensagem
await client.message.send(chatJid, {
    type: 'unpin',
    target: ev
})

// 7. Manter / Desmanter mensagem em conversa temporária
await client.message.send(chatJid, {
    type: 'keep', // ou 'unkeep'
    target: ev
})
```

### 7.3 Imagem, Vídeo, GIF, Recado de Vídeo (PTV) e `viewOnce`

O campo `media` aceita **`Uint8Array` / `Buffer`**, **caminho de arquivo (`string`)** ou **`Readable` stream**:

```ts
import { readFile } from 'node:fs/promises'
import { createReadStream } from 'node:fs'

// 1. Imagem (por caminho de arquivo, Buffer ou Stream)
await client.message.send(chatJid, {
    type: 'image',
    media: './arquivos/foto.jpg', // ou await readFile('./foto.jpg') ou createReadStream('./foto.jpg')
    mimetype: 'image/jpeg',
    caption: 'Legenda da foto 📍'
}, { quote: ev })

// 2. Imagem ou Vídeo de Visualização Única (View Once)
await client.message.send(chatJid, {
    type: 'image',
    media: './arquivos/segredo.jpg',
    mimetype: 'image/jpeg',
    caption: 'Abre só uma vez!'
}, { viewOnce: true })

// 3. Vídeo MP4
await client.message.send(chatJid, {
    type: 'video',
    media: './arquivos/clipe.mp4',
    mimetype: 'video/mp4',
    caption: 'Vídeo completo'
})

// 4. GIF Animado (MP4 reproduzido em loop sem som como GIF no WhatsApp)
await client.message.send(chatJid, {
    type: 'gif',
    media: './arquivos/animacao.mp4',
    mimetype: 'video/mp4',
    caption: 'GIF nativo!'
})

// 5. Recado de Vídeo Redondo / Instant Video Note (PTV)
await client.message.send(chatJid, {
    type: 'ptv',
    media: './arquivos/bolinha.mp4',
    mimetype: 'video/mp4'
})
```

### 7.4 Áudio, Nota de Voz (`ptt`) e Documento

```ts
// 1. Áudio comum (arquivo de música)
await client.message.send(chatJid, {
    type: 'audio',
    media: './arquivos/musica.mp3',
    mimetype: 'audio/mpeg',
    ptt: false
})

// 2. Nota de Voz ("Gravado na hora" com ondas sonoras)
// Dica: com `createMediaProcessor()` configurado no WaClient, converte qualquer MP3/WAV para Opus OGG e gera a waveform sozinho!
await client.message.send(chatJid, {
    type: 'audio',
    media: './arquivos/voz.ogg',
    mimetype: 'audio/ogg; codecs=opus',
    ptt: true
})

// 3. Documento (PDF, ZIP, XLSX, APK, etc.)
await client.message.send(chatJid, {
    type: 'document',
    media: './arquivos/relatorio.pdf',
    mimetype: 'application/pdf',
    fileName: 'Relatorio-2026.pdf',
    caption: 'Segue o PDF em anexo.'
})
```

### 7.5 Figurinha, Pacote de Figurinhas e Álbum (`sendAlbum`)

```ts
// 1. Figurinha estática ou animada (.webp) — detecta animação automaticamente!
await client.message.send(chatJid, {
    type: 'sticker',
    media: './arquivos/figurinha.webp',
    mimetype: 'image/webp'
})

// 2. Pacote Completo de Figurinhas instalável direto pelo chat ('sticker-pack')
await client.message.send(chatJid, {
    type: 'sticker-pack',
    stickerPackId: 'pacote-akame-01',
    name: 'Pack Akame 🩸',
    publisher: 'Eduardo Develop',
    trayIcon: {
        media: './stickers/icone.png',
        fileName: 'tray.png'
    },
    coverThumbnail: './stickers/capa.jpg',
    stickers: [
        { media: './stickers/01.webp', fileName: '01.webp', emojis: ['🔥', '🩸'] },
        { media: './stickers/02.webp', fileName: '02.webp', emojis: ['😎'], isAnimated: true }
    ]
})

// 3. Figurinha com Áudio Nativa (audioStickerMessage — campo 134 + StickerMessage.audioMessage campo 26)
// • Figurinha animada: até 15s com compressão progressiva automática garantida <= 1 MB!
// • Áudio embutido: até 10 minutos (600s) por padrão (ou ilimitado passando `maxAudioSeconds: 0`)!

// Caso A: Passando só um vídeo com som -> extrai o áudio OGG/Opus + gera o WebP animado <= 1 MB em paralelo!
await client.message.sendAudioSticker(chatJid, {
    media: './videos/meme-com-som.mp4' // ou Buffer, Stream, ou próprio evento `ev` de vídeo recebido!
}, { quote: ev })

// Caso B: Foto/Vídeo/Sticker + Música inteira (ex: MP3 de 4~10 minutos do YouTube ou evento de áudio marcado!)
await client.message.sendAudioSticker(chatJid, {
    media: eventoImagemOuSticker,      // comprime automaticamente p/ WebP 512x512 <= 1 MB (até 15s se animado)
    audio: mp3BufferOuEventoDeAudio,   // toca até 10 minutos por padrão (passe `maxAudioSeconds: 0` p/ sem limite!)
    crop: false                        // `true` corta quadrado central 512x512; `false` mantém borda transparente
}, { quote: ev })

// Caso C: Direto pelo client.message.send(...) ou com WebP + OGG/Opus já prontos (0 processos externos!)
await client.message.send(chatJid, {
    type: 'audio-sticker',
    media: stickerWebpBytes,
    audio: audioOggOpusBytes
})

// Caso D: Receber, detectar e baixar Figurinha com Áudio (WebP + OGG/Opus separados!)
import { isAudioStickerMessage, extractAudioSticker } from '@eduh_dev021/wappmeow'

if (isAudioStickerMessage(ev)) {
    const { stickerBytes, audioBytes, isAnimated, seconds } = await client.message.downloadAudioSticker(ev)
    console.log('Figurinha com som recebida! Animada:', isAnimated, 'Segundos:', seconds)
}

// 4. Álbum Nativo de Mídias (agrupa várias fotos, vídeos e GIFs num único balão de grade!)
const resultadoAlbum = await client.message.sendAlbum(chatJid, [
    { type: 'image', media: './fotos/1.jpg', mimetype: 'image/jpeg', caption: 'Fotos do evento' },
    { type: 'image', media: './fotos/2.jpg', mimetype: 'image/jpeg' },
    { type: 'video', media: './fotos/3.mp4', mimetype: 'video/mp4' },
    { type: 'gif',   media: './fotos/4.mp4', mimetype: 'video/mp4' }
], {
    quote: ev,
    delayMs: 120 // intervalo opcional entre cada item do álbum
})
```

### 7.6 Localização, Contato (vCard), Enquetes e Eventos

```ts
// 1. Localização Fixa
await client.message.send(chatJid, {
    locationMessage: {
        degreesLatitude: -5.8091,
        degreesLongitude: -61.3003,
        name: 'Manicoré - AM',
        address: 'Amazonas, Brasil'
    }
})

// 2. Contato Único (vCard)
const vcard = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    'FN:Eduardo Develop',
    'TEL;type=CELL;type=VOICE;waid=559774004582:+55 97 7400-4582',
    'END:VCARD'
].join('\n')

await client.message.send(chatJid, {
    contactMessage: {
        displayName: 'Eduardo Develop',
        vcard
    }
})

// 3. Lista com Vários Contatos (contactsArrayMessage)
await client.message.send(chatJid, {
    contactsArrayMessage: {
        displayName: 'Equipe Suporte',
        contacts: [
            { displayName: 'Eduardo Develop', vcard }
        ]
    }
})

// 4. Criar Enquete (Poll)
const pollSent = await client.message.send(chatJid, {
    type: 'poll',
    name: 'Qual recurso você prefere?',
    options: ['Temas de Chat', 'Álbuns de Mídia', 'Status de Canal'],
    selectableCount: 1,         // 1 = escolha única; >1 ou 0 = múltipla escolha
    allowAddOption: true,       // opcional: permite que usuários adicionem opções
    hideParticipantName: false  // opcional: voto anônimo quando true
})

// 5. Votar em uma Enquete por código
await client.message.send(chatJid, {
    type: 'poll-vote',
    poll: {
        id: pollId,
        fromMe: false,
        participant: autorNoGrupoJid, // apenas em grupos
        authorJid: autorOriginalJid,
        messageSecret: pollMessageSecret32Bytes
    },
    selectedOptionNames: ['Temas de Chat']
})

// 6. Criar Evento de Grupo / Conversa
await client.message.send(groupJid, {
    type: 'event',
    name: 'Reunião da Staff',
    description: 'Alinhamento semanal do projeto',
    startTime: Math.floor(Date.now() / 1000) + 3600, // daqui a 1 hora (em segundos Unix)
    endTime: Math.floor(Date.now() / 1000) + 7200,
    extraGuestsAllowed: true,
    hasReminder: true,
    reminderOffsetSec: 1800, // lembrete 30 min antes
    location: {
        latitude: -5.8091,
        longitude: -61.3003,
        name: 'Sala Principal'
    }
})

// 7. Responder a um Evento ('going' | 'not_going' | 'maybe')
await client.message.send(groupJid, {
    type: 'event-response',
    event: {
        id: eventMsgId,
        fromMe: false,
        participant: criadorNoGrupoJid,
        authorJid: criadorJid,
        messageSecret: eventSecret32Bytes
    },
    response: 'going',
    extraGuestCount: 1
})
```

### 7.7 Botões Interativos, Listas e Convite de Grupo

A `wappmeow` detecta automaticamente os nós binários adicionais (`interactive`, `list`, etc.) quando você passa `interactiveMessage` ou `listMessage`:

```ts
// 1. Botões Interativos Modernos (Native Flow: Resposta Rápida, Copiar Código, Abrir URL e Lista Single-Select)
await client.message.send(chatJid, {
    interactiveMessage: {
        header: {
            title: '🩸 PAINEL CENTRAL',
            hasMediaAttachment: false
        },
        body: {
            text: 'Escolha uma das ações abaixo:'
        },
        footer: {
            text: 'Powered by @eduh_dev021/wappmeow'
        },
        nativeFlowMessage: {
            buttons: [
                {
                    name: 'quick_reply',
                    buttonParamsJson: JSON.stringify({
                        display_text: '📍 Menu Completo',
                        id: '[menu'
                    })
                },
                {
                    name: 'cta_copy',
                    buttonParamsJson: JSON.stringify({
                        display_text: 'Copiar PIX / Chave',
                        copy_code: 'chave-exemplo-123'
                    })
                },
                {
                    name: 'cta_url',
                    buttonParamsJson: JSON.stringify({
                        display_text: 'Ver no NPM',
                        url: 'https://www.npmjs.com/package/@eduh_dev021/wappmeow'
                    })
                },
                {
                    name: 'single_select',
                    buttonParamsJson: JSON.stringify({
                        title: 'Abrir Categorias',
                        sections: [
                            {
                                title: 'Comandos Principais',
                                rows: [
                                    { header: 'Admin', title: 'Gerenciar Grupo', description: 'Ban, promote, link', id: '[adm' },
                                    { header: 'Visual', title: 'Mudar Tema', description: 'Aplica tema no chat', id: '[tema' }
                                ]
                            }
                        ]
                    })
                }
            ]
        }
    }
})

// 2. Lista Clássica (listMessage)
await client.message.send(chatJid, {
    listMessage: {
        title: 'Menu de Opções',
        description: 'Selecione um item da lista',
        buttonText: 'Ver Opções',
        footerText: 'Eduardo Develop',
        listType: 1, // SINGLE_SELECT
        sections: [
            {
                title: 'Geral',
                rows: [
                    { title: 'Ping', description: 'Testar latência', rowId: '[ping' },
                    { title: 'Suporte', description: 'Falar com o dono', rowId: '[dono' }
                ]
            }
        ]
    }
})

// 3. Cartão de Convite de Grupo (groupInviteMessage)
await client.message.send(userJid, {
    groupInviteMessage: {
        groupJid: '120363000000000000@g.us',
        inviteCode: 'AbCdEfGhIjKlMnOp',
        inviteExpiration: Math.floor(Date.now() / 1000) + 86400 * 3,
        groupName: 'Grupo Oficial',
        caption: 'Entre no nosso grupo!'
    }
})
```

---

## 8. Temas de Conversa e Papel de Parede

Exclusivo da `@eduh_dev021/wappmeow`: altera a cor das bolhas e o papel de parede da conversa (PV ou Grupo `@g.us`) para todos os participantes.

### Todos os Métodos de Tema

```ts
import {
    WA_OFFICIAL_COLOR_SCHEMES,
    WA_THEME_PALETTES,
    WA_STOCK_WALLPAPER_IDS
} from '@eduh_dev021/wappmeow'

// 1. Enviar Papel de Parede HD Customizado + Cor das Bolhas
await client.message.sendTheme(chatJid, {
    colorSchemeId: 'Red@Minimal',     // ou 'red', 'pink', 'royal-blue', 'purple', 'emerald', 'green', 'blue'
    media: './wallpapers/akame.jpg',  // Buffer/Uint8Array, caminho do arquivo ou Readable stream
    dimLevel: 20                      // escurecimento de 0 a 100% (ou 0.0 a 1.0)
})

// 2. Usar uma das 10 Paletas Sólidas Prontas (não precisa enviar imagem!)
// Opções: 'CRIMSON_DARK' | 'CYBERPUNK' | 'DRACULA' | 'SAKURA' | 'MIDNIGHT' | 'OCEAN' | 'LAVENDER' | 'AMBER' | 'FOREST' | 'MONOCHROME'
await client.message.sendTheme(chatJid, {
    palette: 'CRIMSON_DARK'
})

// 3. Cor Sólida Hexadecimal Personalizada (Modo Claro + Modo Escuro + Rabiscos Doodle)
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

// 4. Papel de Parede Oficial Embutido do WhatsApp ('wallpaper_1' até 'wallpaper_6')
await client.message.sendTheme(chatJid, {
    colorSchemeId: 'Emerald@Tonal@Minimal',
    stockImage: { id: 'wallpaper_3', dimLevel: 15 }
})

// 5. Fazer upload do Wallpaper 1 única vez e reutilizar em vários chats sem re-upload
const wallpaper = await client.message.uploadWallpaper('./wallpapers/padrao.jpg')
await client.message.sendTheme(grupo1Jid, { colorSchemeId: 'Pink@Minimal', customImage: wallpaper })
await client.message.sendTheme(grupo2Jid, { colorSchemeId: 'Red@Minimal', customImage: wallpaper })

// 6. Resetar a conversa para o tema padrão original do WhatsApp
await client.message.clearTheme(chatJid)
```

### Lista Oficial de `colorSchemeId` Aceitos (`WA_OFFICIAL_COLOR_SCHEMES`)

- `'Default-Blue@Minimal'` (atalho: `'blue'`)
- `'Default-Blue@Tonal@Minimal'` (atalho: `'default-blue@tonal'`)
- `'Emerald@Minimal'` (atalho: `'emerald'`)
- `'Emerald@Tonal@Minimal'` (atalho: `'emerald@tonal'`)
- `'Pink@Minimal'` (atalho: `'pink'`)
- `'Red@Minimal'` (atalho: `'red'`)
- `'Royal-Blue@Minimal'` (atalho: `'royal-blue'`)
- `'Tyrian-Purple@Minimal'` (atalho: `'purple'` ou `'tyrian-purple'`)
- `'WhatsApp-Green@Minimal'` (atalho: `'green'`)

---

## 9. Baixar Mídias, Upload Manual e Re-upload

Funciona com imagens, vídeos, GIFs, áudios/PTT, documentos, figurinhas, PTV e históricos.

```ts
import { downloadMediaMessage } from '@eduh_dev021/wappmeow'

// 1. Baixar direto para Uint8Array / Buffer em memória
const bytes = await client.message.downloadBytes(ev) // aceita o evento `ev` ou um `Proto.IMessage` (ex: quotedMsg!)
const buffer = Buffer.from(bytes)

// Baixar mídia de uma mensagem respondida (quotedMessage)!
const quoted = getContextInfo(unwrapMessage(ev.message!))?.quotedMessage
if (quoted) {
    const quotedBytes = await client.message.downloadBytes(quoted)
}

// 2. Salvar direto no disco sem gastar memória RAM (Streaming)
await client.message.downloadToFile(ev, './downloads/arquivo.mp4')

// 3. Obter o Readable Stream descriptografado
const stream = await client.message.download(ev, {
    maxBytes: 50 * 1024 * 1024, // limite opcional de segurança (50 MB)
    timeoutMs: 60_000
})

// 4. Download standalone sem precisar da instância do WaClient
const standaloneStream = await downloadMediaMessage(ev)

// 5. Pedir ao celular remetente para re-enviar mídia expirada no CDN (404 / 410)
const reupload = await client.message.requestMediaReupload(ev)

// 6. Upload manual antecipado para o CDN do WhatsApp (retorna url, directPath, mediaKey, hashes)
const uploaded = await client.message.upload('./arquivos/video.mp4', {
    type: 'video', // 'image' | 'video' | 'audio' | 'document' | 'sticker' | 'gif' | 'ptt' | 'ptv' | 'chat-wallpaper-image'
    mimetype: 'video/mp4'
})
```

---

## 10. Confirmação de Leitura e Presença

> **Nota:** O recebimento (`'delivery'`) já é confirmado automaticamente pela biblioteca. Use `sendReceipt` quando quiser marcar mensagens como **lidas (`'read'`)** ou áudios como **reproduzidos (`'played'`)**.

```ts
// 1. Marcar mensagem (ou lista de mensagens) como LIDA (dois traços azuis)
await client.message.sendReceipt(ev, { type: 'read' })

// Ou passando JID + IDs manualmente:
await client.message.sendReceipt(chatJid, [ev.key.id], {
    type: 'read', // 'read' | 'read-self' | 'played' | 'inactive'
    participant: ev.key.participant // obrigatório se for mensagem de grupo
})

// 2. Definir presença global do bot ('available' = Online | 'unavailable' = Offline)
await client.presence.send('available')
await client.presence.send('unavailable')

// 3. Mostrar "Digitando...", "Gravando áudio..." ou parar na conversa
await client.presence.sendChatstate(chatJid, { state: 'composing' })                  // Digitando...
await client.presence.sendChatstate(chatJid, { state: 'recording', media: 'audio' })  // Gravando áudio...
await client.presence.sendChatstate(chatJid, { state: 'paused' })                     // Parou de digitar

// 4. Assinar atualizações de Online / Visto por Último de um contato (dispara evento `presence`)
await client.presence.subscribe(userJid)
```

---

## 11. Grupos e Comunidades (`client.group.*`)

Todos os **29 métodos** de gerenciamento de grupos e comunidades:

### Consultas e Criação de Grupos

```ts
// 1. Buscar metadados completos do grupo (nome, descrição, dono, admins, participantes, LIDs, configs)
const meta = await client.group.queryGroupMetadata(groupJid)
console.log(meta.subject, meta.participants.length, meta.addressingMode)

// 2. Listar todos os grupos em que o bot participa
const todosGrupos = await client.group.queryAllGroups()

// 3. Criar um novo grupo
const novoGrupo = await client.group.createGroup(
    'Nome do Grupo',
    ['559774004582@s.whatsapp.net', '5511999999999@s.whatsapp.net'],
    { description: 'Descrição inicial do grupo' }
)
```

### Editar Nome, Descrição, Foto e Regras do Grupo

```ts
import { readFile } from 'node:fs/promises'

// Mudar o nome (assunto) do grupo
await client.group.setSubject(groupJid, 'Novo Nome do Grupo 🩸')

// Mudar ou remover a descrição do grupo (passe null para apagar)
await client.group.setDescription(groupJid, 'Regras atualizadas do grupo!', meta.descId)

// Mudar ou remover a FOTO do grupo (usa client.profile passando o groupJid no 2º parâmetro!)
await client.profile.setProfilePicture(await readFile('./logo-grupo.jpg'), groupJid)
await client.profile.deleteProfilePicture(groupJid)

// Fechar grupo (só admins falam) / Abrir grupo (todos falam)
await client.group.setSetting(groupJid, 'announcement', true)  // fechar grupo
await client.group.setSetting(groupJid, 'announcement', false) // abrir grupo

// Trancar dados do grupo (só admins editam nome/foto/descrição)
await client.group.setSetting(groupJid, 'locked', true)  // só admins editam
await client.group.setSetting(groupJid, 'locked', false) // todos editam

// Ativar / desativar aprovação de admin para novos membros entrarem
await client.group.setSetting(groupJid, 'membership_approval_mode', true)

// Definir quem pode adicionar membros ('all_member_add' | 'admin_add')
await client.group.setMemberAddMode(groupJid, 'all_member_add')

// Mensagens temporárias no grupo (0 = desativado | 86400 = 24h | 604800 = 7d | 7776000 = 90d)
await client.group.setEphemeralDuration(groupJid, 86_400)
```

### Membros: Adicionar, Banir, Promover, Rebaixar e Sair

```ts
// Adicionar membros
await client.group.addParticipants(groupJid, ['5511999999999@s.whatsapp.net'])

// Remover / Banir membros
await client.group.removeParticipants(groupJid, ['5511999999999@s.whatsapp.net'])

// Promover para Admin
await client.group.promoteParticipants(groupJid, ['5511999999999@s.whatsapp.net'])

// Rebaixar Admin para membro comum
await client.group.demoteParticipants(groupJid, ['5511999999999@s.whatsapp.net'])

// Sair de um ou vários grupos
await client.group.leaveGroup([groupJid])
```

### Links de Convite e Pedidos de Entrada Pendentes

```ts
// Pegar o código do link (https://chat.whatsapp.com/<codigo>)
const code = await client.group.queryInviteCode(groupJid)
console.log(`https://chat.whatsapp.com/${code}`)

// Resetar / revogar o link atual do grupo (gera um novo)
const { code: novoCode } = await client.group.revokeInvite(groupJid)

// Inspecionar informações de um grupo pelo código do link ANTES de entrar
const info = await client.group.queryGroupInviteInfo('AbCdEfGhIjKlMnOp')

// Entrar em um grupo pelo código do link (retorna status: 'joined' | 'pending')
const entrada = await client.group.joinGroupViaLink('AbCdEfGhIjKlMnOp')

// Listar pedidos pendentes de entrada no grupo
const pendentes = await client.group.queryMembershipApprovalRequests(groupJid)

// Aprovar ou rejeitar pedidos de entrada
await client.group.approveMembershipRequests(groupJid, pendentes.map((p) => p.jid))
await client.group.rejectMembershipRequests(groupJid, ['5511999999999@s.whatsapp.net'])
await client.group.cancelMembershipRequests(groupJid, ['5511999999999@s.whatsapp.net'])

// Compartilhar histórico recente do grupo com membros recém-chegados
await client.message.shareGroupHistory(groupJid, {
    toJids: ['5511999999999@s.whatsapp.net'],
    count: 50
})
```

### Comunidades (`Community`)

```ts
// Criar uma Comunidade
const comunidade = await client.group.createCommunity('Comunidade Oficial', {
    description: 'Central de grupos',
    membershipApprovalMode: 'open',
    allowNonAdminSubGroupCreation: false,
    createGeneralChat: true
})

// Vincular e desvincular grupos existentes na Comunidade
await client.group.linkSubGroups(comunidade.jid, [groupJid])
await client.group.unlinkSubGroups(comunidade.jid, [groupJid], { removeOrphanedMembers: false })

// Listar todos os subgrupos e grupo de avisos da Comunidade
const subgrupos = await client.group.fetchSubGroups(comunidade.jid)

// Listar participantes dos grupos vinculados, entrar em subgrupo, transferir posse ou desativar
const membrosComunidade = await client.group.queryLinkedGroupsParticipants(comunidade.jid)
await client.group.joinLinkedGroup(comunidade.jid, subGrupoJid)
await client.group.transferCommunityOwnership(comunidade.jid, novoDonoJid)
await client.group.deactivateCommunity(comunidade.jid)
```

---

## 12. Ações na Conversa (`client.chat.*`)

Sincroniza ações da lista de conversas em todos os aparelhos conectados à conta:

```ts
// 1. Silenciar conversa (por ex. 8 horas) e Dessilenciar
await client.chat.setChatMute(chatJid, true, Date.now() + 8 * 60 * 60 * 1000)
await client.chat.setChatMute(chatJid, false)

// 2. Fixar / Desafixar conversa no topo do WhatsApp
await client.chat.setChatPin(chatJid, true)
await client.chat.setChatPin(chatJid, false)

// 3. Arquivar / Desarquivar conversa
await client.chat.setChatArchive(chatJid, true)
await client.chat.setChatArchive(chatJid, false)

// 4. Marcar conversa inteira como Lida ou Não Lida
await client.chat.setChatRead(chatJid, true)
await client.chat.setChatRead(chatJid, false)

// 5. Trancar / Destrancar conversa (Chat Lock)
await client.chat.setChatLock(chatJid, true)

// 6. Favoritar / Desfavoritar mensagem (Estrela)
await client.chat.setMessageStar(
    { chatJid, id: ev.key.id, fromMe: ev.key.fromMe, participantJid: ev.key.participant },
    true
)

// 7. Apagar uma mensagem SOMENTE PARA MIM
await client.chat.deleteMessageForMe(
    { chatJid, id: ev.key.id, fromMe: ev.key.fromMe, participantJid: ev.key.participant },
    { deleteMedia: true }
)

// 8. Limpar todas as mensagens de uma conversa (mantendo o chat na lista)
await client.chat.clearChat(chatJid, { deleteStarred: false, deleteMedia: true })

// 9. Apagar a conversa inteira
await client.chat.deleteChat(chatJid, { deleteMedia: true })

// 10. Pedir mais mensagens antigas de um chat ao celular principal (chegam no evento `history_sync_chunk`)
await client.message.requestHistorySync({
    chatJid,
    count: 50,
    oldestMsgId: ev.key.id,
    oldestMsgFromMe: ev.key.fromMe,
    oldestMsgTimestampMs: (ev.timestampSeconds ?? 0) * 1000
})
```

---

## 13. Perfil, Foto, Recado, `@username` e Consultar LID/Número (`client.profile.*`)

```ts
import { readFile } from 'node:fs/promises'

// 1. Alterar o próprio nome de exibição (Push Name)
await client.profile.setPushName('Akame Bot 🩸')

// 2. Ler e alterar o próprio Recado / Bio ("Sobre")
await client.profile.setStatus('Online 24h | Powered by wappmeow')
const bio = await client.profile.getAboutStatus('559774004582@s.whatsapp.net')

// 3. Pegar URL da foto de perfil ('image' = alta resolução | 'preview' = miniatura)
const pic = await client.profile.getProfilePicture('559774004582@s.whatsapp.net', 'image')
console.log('Foto URL:', pic.url)

// 4. Alterar ou remover a própria foto de perfil
await client.profile.setProfilePicture(await readFile('./avatar.jpg'))
await client.profile.deleteProfilePicture()

// 5. Consultar perfis / existência no WhatsApp e converter Números em LIDs
const perfis = await client.profile.getProfiles([
    '559774004582@s.whatsapp.net',
    '5511999999999@s.whatsapp.net'
])
const lids = await client.profile.getLidsByPhoneNumbers(['559774004582', '5511999999999'])

// 6. Configurar duração padrão de mensagens temporárias para novas conversas (0, 86400, 604800, 7776000)
await client.profile.setDisappearingMode(86_400)
const modos = await client.profile.getDisappearingMode(['559774004582@s.whatsapp.net'])

// 7. Recado Temporário com Emoji (Text Status moderno do perfil)
await client.profile.setTextStatus({ text: 'Codando', emoji: '💻', expirationSeconds: 86_400 })
const textStatuses = await client.profile.getTextStatuses(['559774004582@s.whatsapp.net'])

// 8. Gerenciar @username do WhatsApp
const disp = await client.profile.checkUsernameAvailability('eduardo_dev')
await client.profile.setUsername({ username: 'eduardo_dev' })
await client.profile.setUsernameKey('1234') // PIN de proteção do username
const meuUser = await client.profile.getOwnUsername()
const achado = await client.profile.resolveUsername({ username: 'eduardo_dev' })
await client.profile.deleteUsername()
```

---

## 14. Privacidade e Bloquear/Desbloquear Contatos (`client.privacy.*`)

```ts
// 1. Bloquear e Desbloquear usuário (aceita número puro, @s.whatsapp.net ou @lid!)
await client.privacy.blockUser('5511999999999@s.whatsapp.net')
await client.privacy.unblockUser('5511999999999@s.whatsapp.net')

// 2. Listar todos os contatos bloqueados
const bloqueados = await client.privacy.getBlocklist()
console.log('Total bloqueados:', bloqueados.jids.length)

// 3. Ler todas as configurações de privacidade atuais
const priv = await client.privacy.getPrivacySettings()

// 4. Alterar configurações de privacidade
// Categorias: 'last' (visto por último), 'online', 'profile' (foto), 'status' (recado), 'groupadd', 'readreceipts', 'calladd', 'messages'
await client.privacy.setPrivacySetting('last', 'contacts')         // 'all' | 'contacts' | 'contact_blacklist' | 'none'
await client.privacy.setPrivacySetting('online', 'match_last_seen') // 'all' | 'match_last_seen'
await client.privacy.setPrivacySetting('profile', 'all')
await client.privacy.setPrivacySetting('readreceipts', 'all')       // 'all' | 'none'
await client.privacy.setPrivacySetting('calladd', 'known')          // silenciar chamadas de desconhecidos

// 5. Gerenciar exceções ("Meus contatos, exceto...")
await client.privacy.setDisallowedList('profile', {
    add: ['5511888888888@s.whatsapp.net'],
    remove: []
})
const excecoes = await client.privacy.getDisallowedList('profile')
```

---

## 15. Status / Stories e Listas de Transmissão

```ts
// 1. Publicar Foto, Vídeo ou Texto nos Status (Stories) para lista de contatos
const statusPostado = await client.status.send({
    content: {
        type: 'image',
        media: './arquivos/story.jpg',
        mimetype: 'image/jpeg',
        caption: 'Bom dia! 🔥'
    },
    recipients: ['559774004582@s.whatsapp.net', '5511999999999@s.whatsapp.net']
})

// 2. Apagar (Revogar) um Status postado
await client.status.revokeStatus({
    messageId: statusPostado.id,
    recipients: ['559774004582@s.whatsapp.net', '5511999999999@s.whatsapp.net']
})

// 3. Configurar privacidade dos seus Status e silenciar Status de alguém
await client.status.setPrivacy({ mode: 'contacts' }) // 'contacts' | 'allow_list' | 'deny_list'
await client.status.setUserMuted('5511999999999@s.whatsapp.net', true)

// 4. Listas de Transmissão (Contas WhatsApp Business)
await client.broadcastList.setList({
    id: '1710000000@broadcast',
    listName: 'Clientes VIP',
    participants: [{ lidJid: '90310831034422@lid', pnJid: '559774004582@s.whatsapp.net' }]
})
await client.broadcastList.send({
    listJid: '1710000000@broadcast',
    recipients: ['559774004582@s.whatsapp.net'],
    content: 'Promoção exclusiva!'
})
```

---

## 16. Canais / Newsletters e Status de Canal (`client.newsletter.*`)

Suporte completo a WhatsApp Channels (`@newsletter`) + **Status de Canal exclusivo da `wappmeow`**:

```ts
import { readFile } from 'node:fs/promises'

// 1. Criar, Atualizar e Deletar um Canal
const canal = await client.newsletter.create({
    name: 'Canal Oficial',
    description: 'Novidades e atualizações',
    picture: await readFile('./capa-canal.jpg')
})
await client.newsletter.update(canal.jid, { description: 'Nova descrição!' })
// await client.newsletter.delete(canal.jid)

// 2. Buscar dados do canal (por JID ou código do link https://whatsapp.com/channel/<codigo>)
const info = await client.newsletter.fetch(canal.jid)
const infoConvite = await client.newsletter.fetchByInvite('0029VaAbCdEfGhIjKl')
const inscritos = await client.newsletter.listSubscribed()

// 3. Seguir, Deixar de Seguir e Silenciar Canal
await client.newsletter.follow(canal.jid)
await client.newsletter.mute({ newsletterJid: canal.jid, mute: true })
await client.newsletter.unfollow(canal.jid)

// 4. Enviar Mensagens, Fotos, Vídeos e GIFs no Canal
const pub = await client.newsletter.send(canal.jid, {
    type: 'image',
    media: './post.jpg',
    mimetype: 'image/jpeg',
    caption: 'Postagem nova no canal!'
})

// 5. Editar, Reagir e Apagar Mensagem no Canal
await client.newsletter.editMessage(canal.jid, pub.id, 'Texto atualizado no canal!')
await client.newsletter.react({
    newsletterJid: canal.jid,
    parentMessageServerId: 125, // serverId da mensagem do canal
    reactionCode: '🔥'
})
await client.newsletter.revoke({
    newsletterJid: canal.jid,
    originalMessageId: pub.id
})

// 6. STATUS DE CANAL (Exclusivo @eduh_dev021/wappmeow!)
// Paletas: 'default' | 'white-red' | 'white-blue' | 'white-green' | 'white-purple' | 'white-pink' | 'black-yellow' | 'black-green' | 'black-blue' | 'white-black'
// Fontes: 'system' | 'system-bold' | 'fb-script' | 'morningbreeze-regular' | 'calistoga-regular' | 'exo2-extrabold' | 'courierprime-bold'
const st = await client.newsletter.sendStatus(canal.jid, {
    text: 'Status colorido direto no Canal!',
    palette: 'white-red',
    font: 'calistoga-regular'
})

// Status de Canal com Foto, Vídeo ou GIF
await client.newsletter.sendStatus(canal.jid, {
    media: { type: 'image', media: './status-canal.jpg', mimetype: 'image/jpeg', caption: 'Olha isso!' }
})

// Reagir, Buscar e Apagar Status de Canal
if (st.serverId) {
    await client.newsletter.reactStatus({
        newsletterJid: canal.jid,
        parentServerId: st.serverId,
        reactionCode: '❤️'
    })
}
const listaStatus = await client.newsletter.fetchStatuses({ newsletterJid: canal.jid, count: 20 })
await client.newsletter.revokeStatus({ newsletterJid: canal.jid, statusId: st.id })

// 7. Buscar no Diretório Global, Seguidores e Administração do Canal
const busca = await client.newsletter.searchDirectory({ query: 'tecnologia', limit: 10 })
const seguidores = await client.newsletter.fetchFollowers(canal.jid)
const conviteAdm = await client.newsletter.createAdminInvite({ newsletterJid: canal.jid, userJid: '559774004582@s.whatsapp.net' })
```

---

## 17. WhatsApp Business, Meta AI, Chamadas, `ignoreKey`, Proxy e Raw Nodes

### Perfil WhatsApp Business (`client.business.*`)

```ts
// Ler perfil comercial e selo verificado de qualquer conta
const perfisBiz = await client.business.getBusinessProfile(['5511999999999@s.whatsapp.net'])
const nomeVerificado = await client.business.getVerifiedName('5511999999999@s.whatsapp.net')

// Editar o próprio perfil comercial (apenas contas WhatsApp Business)
await client.business.editBusinessProfile({
    address: 'Centro, Manicoré - AM',
    description: 'Atendimento Automatizado',
    email: 'contato@empresa.com',
    websites: ['https://empresa.com']
})
await client.business.updateCoverPhoto('./capa-loja.jpg')
```

### Meta AI e Bots (`client.bot.*`)

```ts
const bots = await client.bot.listBots()
const perfilBot = await client.bot.getBotProfile('13135550002@s.whatsapp.net')

// Envia prompt para a Meta AI (respostas em streaming chegam no evento `message_bot_chunk`)
await client.bot.sendPrompt('13135550002@s.whatsapp.net', 'Me explique TypeScript em 3 linhas')
```

### Chamadas de Voz e Vídeo (`call` + `@eduh_dev021/wappmeow-voip`)

```ts
// Detectar quem está ligando para o bot
client.on('call', async (call) => {
    console.log(`Chamada recebida de ${call.callerPnJid ?? call.callCreatorJid} | Vídeo: ${call.isVideo}`)
    // Para atender/rejeitar/fazer chamadas VoIP com áudio Opus em tempo real, instale @eduh_dev021/wappmeow-voip
})
```

### Filtrar / Ignorar Spammers ou Grupos na Entrada (`client.ignoreKey`)

Descarta stanzas indesejadas na porta de entrada antes de gastar CPU nos seus handlers (e já envia o ACK pro servidor parar de reentregar):

```ts
// Ignorar tudo de um JID específico
const pararDeIgnorar = client.ignoreKey({ remoteJid: '5511000000000@s.whatsapp.net' })

// Ignorar usando função customizada (ex: ignorar chamadas de vídeo)
client.ignoreKey((ctx) => ctx.kind === 'call')

// Para remover o filtro depois:
pararDeIgnorar()
```

### Enviar e Consultar Nós XMPP Brutos (`client.lowlevel.*`)

Ideal caso você queira montar um IQ ou nó binário customizado igual ao `sock.query` / `sock.sendNode` da Baileys:

```ts
// Enviar nó sem aguardar resposta
await client.lowlevel.sendNode({
    tag: 'presence',
    attrs: { type: 'available' }
})

// Enviar IQ e aguardar resposta do servidor
const respostaNode = await client.lowlevel.query({
    tag: 'iq',
    attrs: { to: 's.whatsapp.net', type: 'get', xmlns: 'w:p' },
    content: [{ tag: 'ping', attrs: {} }]
})

// Interceptar qualquer tag XMPP customizada que chegue do servidor
const removerHandler = client.lowlevel.registerIncomingHandler({
    tag: 'notification',
    handler: async (node) => {
        console.log('Notificação bruta:', node.attrs)
        return false // false = deixa o fluxo normal do WaClient continuar processando também
    }
})
```

### Usando Proxy (WebSocket + Upload/Download CDN)

```ts
import { HttpsProxyAgent } from 'https-proxy-agent'

const agent = new HttpsProxyAgent('http://usuario:senha@127.0.0.1:8080')

const client = new WaClient({
    store,
    sessionId: 'bot-proxy',
    proxy: {
        ws: agent,
        mediaUpload: agent,
        mediaDownload: agent
    }
})
```

### Controle Avançado de Sessão Signal, Restrições (Timelock) e Cota de Novos Chats (`zapo` Core)

```ts
// 1. Forçar ressincronização de chaves Signal com um contato (útil se der falha de sessão/identidade)
await client.message.syncSignalSession('5511999999999@s.whatsapp.net', {
    force: true,
    reasonIdentity: true
})

// 2. Verificar se a conta sofreu Reachout Timelock (bloqueio temporário para chamar números novos)
const timelock = await client.message.getReachoutTimelock()
console.log('Timelock ativo?', timelock.isActive, 'Termina em:', timelock.enforcementEndsAt)

// 3. Consultar limite/cota restante de abertura de conversas com desconhecidos (Message Capping)
const cota = await client.message.getNewChatMessageCapping()
console.log(`Usado: ${cota.usedQuota} / Total: ${cota.totalQuota}`)

// 4. Reprocessar descriptografia de addon (voto/reação) ou chunk de IA manualmente após sincronizar mensagem pai
await client.message.tryDecryptAddon(ev)
await client.bot.tryDecryptChunk(ev)

// 5. Sincronizar e descarregar mutações pendentes de App-State manualmente
const syncRes = await client.chat.sync()
await client.chat.flushMutations()
```

---

## 18. Chamadas de Voz VoIP, Plugins, WAM, Mobile e Email

Toda a arquitetura de plugins da `zapo-js` funciona nativamente na `@eduh_dev021/wappmeow` (inclusive aceitando plugins `@eduh_dev021/wappmeow-*` ou `@zapo-js/*`).

### Fazendo, Atendendo e Rejeitando Ligações de Voz em Tempo Real (`@eduh_dev021/wappmeow-voip`)

```bash
npm install @eduh_dev021/wappmeow-voip libmlow-wasm-fork @roamhq/wrtc
```

```ts
import { WaClient } from '@eduh_dev021/wappmeow'
import { voipPlugin, EndCallReason } from '@eduh_dev021/wappmeow-voip'

const client = new WaClient({
    store,
    sessionId: 'bot-voz',
    plugins: [voipPlugin({ maxConcurrentCalls: 2 })]
})

// 1. Receber ligação: atender, rejeitar ou ouvir áudio recebido em PCM 16kHz
client.on('voip_call_incoming', async (call) => {
    console.log('Ligação recebida de:', call.peerJid, 'ID:', call.callId)
    await client.voip.acceptCall(call.callId)
    // Ou rejeitar na hora:
    // await client.voip.rejectCall(call.callId)
})

// Receber frames de áudio da pessoa falando (Float32Array @ 16kHz mono a cada 60ms)
client.on('voip_call_inbound_audio', ({ call, pcm }) => {
    // enviar pcm para Whisper / STT / gravação
})

// 2. Ligar para alguém e tocar um arquivo MP3/WAV na chamada (requer ffmpeg no PATH)
const callId = await client.voip.startCall({
    peerJid: '559774004582@s.whatsapp.net'
})
await client.voip.loadAudio(callId, './audios/boas-vindas.mp3')

client.on('voip_call_outbound_audio_finished', async (call) => {
    await client.voip.endCall(call.callId, EndCallReason.UserEnded)
})

// 3. Injetar áudio ao vivo (TTS / IA conversacional em tempo real)
client.voip.setExternalAudioMode(callId, true)
const bufferedMs = client.voip.feedLiveAudio(callId, float32PcmChunk)

// 4. Iniciar chamada de voz em GRUPO
const groupCallId = await client.voip.startCall({
    groupJid: '120363000000000000@g.us',
    participants: [{ jid: '90310831034422@lid' }]
})
await client.voip.leaveCall(groupCallId)
```

### Telemetria Anti-Fingerprinting (`@eduh_dev021/wappmeow-wam`)

Envia os mesmos lotes de métricas `w:stats` (WAM/Falco) do WhatsApp Web oficial para deixar a conexão indistinguível de um navegador real:

```ts
import { wamPlugin } from '@eduh_dev021/wappmeow-wam'

const client = new WaClient({
    store,
    sessionId: 'bot-stealth',
    plugins: [wamPlugin({ syntheticUi: true })]
})
```

### Criando Seu Próprio Plugin (`defineWaClientPlugin`)

```ts
import { defineWaClientPlugin } from '@eduh_dev021/wappmeow'

const meuPlugin = defineWaClientPlugin({
    name: 'auto-ping',
    install(ctx) {
        // executa ao conectar; retorna dispose() opcional e métodos expostos no client
        return {
            expose: {
                pingar: (jid: string) => ctx.client.message.send(jid, 'pong!')
            }
        }
    }
})

const client = new WaClient({ store, sessionId: 'main', plugins: [meuPlugin] })
await client.pingar('559774004582@s.whatsapp.net')
```

### Coordenadores Mobile Primary (`client.mobile.*` e `client.email.*`)

Quando conectado como dispositivo primário móvel (`mobileTransport`):

```ts
// Parear/gerenciar aparelhos secundários (WhatsApp Web / Desktop) conectados à conta primária
await client.mobile.linkCompanion(qrStringDoNavegador)
await client.mobile.linkCompanionByCode(codigo8Digitos)
const aparelhos = await client.mobile.listCompanions()
await client.mobile.revokeCompanion(deviceJid)
await client.mobile.revokeAllCompanions()

// Vincular e verificar e-mail da conta (exclusivo Mobile Primary)
const statusEmail = await client.email.getStatus()
await client.email.setEmail('seu@email.com')
await client.email.requestVerificationCode({ method: 'email' })
await client.email.verifyCode('123456')
await client.email.confirm()
```

---

## 19. Processador de Mídia, Acelerador Rust, Fake Server e MCP Server

### `@eduh_dev021/wappmeow-media-utils` (`createMediaProcessor`)

Gera miniaturas JPEG/PNG (`sharp`), extrai largura/altura/duração (`ffprobe`), calcula as 64 barras da onda sonora de áudios e converte notas de voz automaticamente para Opus 16kHz mono (`ffmpeg`):

```ts
import { createMediaProcessor } from '@eduh_dev021/wappmeow-media-utils'

const processor = createMediaProcessor({
    ffmpegPath: 'ffmpeg',     // opcional (usa o PATH do sistema por padrão)
    ffprobePath: 'ffprobe',   // opcional
    imageThumbMaxEdge: 100,   // tamanho máx da thumb em px
    imageThumbQuality: 75,    // qualidade JPEG (1..100)
    waveformPoints: 64        // barras visuais na nota de voz PTT
})
```

> Se `file-type` estiver instalado, você nem precisa informar `mimetype` ao enviar mídias — o `processor` detecta sozinho!

### `@eduh_dev021/wappmeow-native` (Acelerador Criptográfico Rust NAPI / WASM)

Acelera `X25519` ECDH e assinaturas `XEdDSA` automaticamente assim que instalado (aceita `@eduh_dev021/wappmeow-native` ou `@zapo-js/native` sem mudar 1 linha de código).

Variáveis de ambiente opcionais (compatíveis com prefixo `WAPPMEOW_*` e `ZAPO_*`):

| Variável | Valores | Efeito |
| :--- | :--- | :--- |
| `WAPPMEOW_NATIVE_BACKEND` (ou `ZAPO_NATIVE_BACKEND`) | `auto` (padrão), `napi`, `wasm`, `js`, `off` | Escolhe entre addon nativo NAPI, WebAssembly ou JS puro |
| `WAPPMEOW_X25519_FORCE_JS` | `1` | Força curva X25519 em `node:crypto`/JS |
| `WAPPMEOW_XEDDSA_FORCE_JS` | `1` | Força assinatura XEdDSA em JS |

### `@eduh_dev021/wappmeow-fake-server` e `@eduh_dev021/wappmeow-mcp-server`

- **`@eduh_dev021/wappmeow-fake-server`**: Servidor WhatsApp Web falso em memória (com Noise handshake e XMPP binário reais) para rodar testes automatizados do seu bot sem precisar de chip nem internet.
- **`@eduh_dev021/wappmeow-mcp-server`**: Servidor MCP (Model Context Protocol) de desenvolvimento para conectar Claude Code / Cursor direto a múltiplas sessões do `WaClient`.

---

## 20. Utilitários de JID, Versão WA Web e Subpath Imports

```ts
import {
    // Utilitários de JID
    isGroupJid,            // true se termina em @g.us
    isUserJid,             // true se termina em @s.whatsapp.net
    isLidJid,              // true se termina em @lid
    isNewsletterJid,       // true se termina em @newsletter
    isBroadcastJid,        // true se for lista/status broadcast
    isStatusBroadcastJid,  // true se for 'status@broadcast'
    isBotJid,              // true se for bot Meta AI (@bot / 1313555...)
    isHostedDeviceJid,     // true se for aparelho Cloud/Hosted
    toUserJid,             // '559774004582:12@s.whatsapp.net' -> '559774004582@s.whatsapp.net'
    normalizeDeviceJid,    // normaliza JID preservando ':device'
    normalizeRecipientJid, // '559774004582' -> '559774004582@s.whatsapp.net'
    parsePhoneJid,         // extrai e valida JID numérico de telefone
    parseJidFull,          // retorna { user, server, device, ... }
    splitJid,              // divide user e server rapidamente
    isOwnAccountJid,       // verifica se um JID (PN ou LID) pertence ao próprio bot

    // Utilitários de Mensagens & Versão Oficial com Validade (Web + Android)
    unwrapMessage,         // desencapsula viewOnce, ephemeral, spoiler, lottie/audio sticker
    getContentType,        // retorna 'conversation' | 'imageMessage' | 'extendedTextMessage' | ...
    getContextInfo,        // retorna contextInfo (quotedMessage, mentionedJid, forwardingScore)
    resolveMediaPayload,   // extrai directPath, mediaKey e hashes de qualquer mensagem de mídia
    WA_VERSION,                 // versão WA Web embutida ('2.3000.1056670190')
    WA_VERSION_EXPIRES_AT,      // validade ISO da versão WA Web ('2027-02-01T11:30:34.773Z')
    WA_MOBILE_VERSION,          // versão WhatsApp Android embutida ('2.26.46.82')
    WA_MOBILE_VERSION_EXPIRES_AT, // validade ISO da versão Android ('2027-01-29T00:00:00.000Z')
    fetchLatestWaWebVersion,    // puxa de wppconnect.io/pt-BR/whatsapp-versions/ validando expiração!
    fetchWaWebVersionHistory,   // histórico completo de versões + lançamento e validade
    fetchLatestWaMobileVersion, // puxa a versão Android 4-partes (2.YY.WW.RR) + validade de 60 dias
    isWaVersionExpired,         // checa se um expiresAt ISO já venceu
    // Utilitários Nativos de Figurinha com Áudio (audioStickerMessage)
    isAudioStickerMessage,      // true se a mensagem/evento for figurinha com som
    extractAudioSticker,        // extrai { stickerMessage, audioMessage, isAnimated, seconds }
    buildAudioStickerMessage,   // monta o Proto.IMessage (campo 134 + campo 26 + messageSecret)
    toStickerAudio,             // converte MP3/M4A/WAV/MP4 -> OGG/Opus 48kHz (suporta 10+ minutos!)
    toWebpSticker,              // converte e comprime PNG/JPG/GIF/MP4 -> WebP 512x512 <= 1 MB (até 15s animado)
    detectWebpMetadata,         // lê width/height/isAnimated/firstFrameLength em puro TS
    parseOggOpusDurationSeconds,// lê duração exata de um OGG/Opus em puro TS
    ConsoleLogger,
    createPinoLogger,
    createNoopLogger,
    proto,                 // namespace completo do WAProto compilado
    delay                  // await delay(1000)
} from '@eduh_dev021/wappmeow'

// Buscar versão WA Web + validade direto do https://wppconnect.io/pt-BR/whatsapp-versions/
const webVer = await fetchLatestWaWebVersion()
// -> { version: '2.3000.1056670190', rawVersion: '2.3000.1056670190-alpha', releasedAt: '...', expiresAt: '2027-02-01T11:30:34.773Z', isExpired: false, source: 'wppconnect' }

// Buscar versão WhatsApp Android (4 partes) + validade de 60 dias
const androidVer = await fetchLatestWaMobileVersion()
// -> { version: '2.26.46.82', parts: [2, 26, 46, 82], releasedAt: '2026-11-30T00:00:00.000Z', expiresAt: '2027-01-29T00:00:00.000Z', isExpired: false, source: 'apkpure' }
```

### Todos os Subpaths Exportados (`package.json#exports`)

Assim como na `zapo-js`, você pode importar submódulos específicos:

- `@eduh_dev021/wappmeow`
- `@eduh_dev021/wappmeow/client`
- `@eduh_dev021/wappmeow/message`
- `@eduh_dev021/wappmeow/media`
- `@eduh_dev021/wappmeow/signal`
- `@eduh_dev021/wappmeow/store`
- `@eduh_dev021/wappmeow/appstate`
- `@eduh_dev021/wappmeow/auth`
- `@eduh_dev021/wappmeow/transport`
- `@eduh_dev021/wappmeow/protocol`
- `@eduh_dev021/wappmeow/retry`
- `@eduh_dev021/wappmeow/crypto`
- `@eduh_dev021/wappmeow/util`
- `@eduh_dev021/wappmeow/proto`

---

## 21. Migração & Equivalência Completa: De `zapo-js` e da `Baileys` para `wappmeow`

### Parte A: Vindo da `zapo-js` (100% Drop-in + Extras Exclusivos)

A `@eduh_dev021/wappmeow` compartilha **100% da API base da `zapo-js@1.12.2`** — qualquer código escrito para `zapo-js` funciona trocando apenas o nome do pacote no `import`, e você ganha todos os recursos exclusivos abaixo sem gambiarras:

| Pacote na `zapo` | Equivalente na `wappmeow` | O que muda / O que tem a mais na `wappmeow` |
| :--- | :--- | :--- |
| `zapo-js` | `@eduh_dev021/wappmeow` | **100% compatível** + `sendTheme`, `clearTheme`, `uploadWallpaper`, `sendAlbum`, `type: 'gif'`, `newsletter.sendStatus`/`reactStatus`/`revokeStatus`/`fetchStatuses`/`fetchStatusUpdates`, download CDN não-criptografado (`encHash == plainHash`), unwrap de `SpoilerMessage` e proteção contra loop de retry no Meta AI Side-Chat |
| `@zapo-js/native` | `@eduh_dev021/wappmeow-native` | A `wappmeow` detecta **qualquer um dos dois** automaticamente (`WAPPMEOW_NATIVE_BACKEND` ou `ZAPO_NATIVE_BACKEND`) |
| `@zapo-js/store-sqlite` | `@eduh_dev021/wappmeow-store-sqlite` | Mesmo schema SQLite — pode abrir um `.sqlite` criado na `zapo` direto sem migrar nada! |
| `@zapo-js/store-redis` | `@eduh_dev021/wappmeow-store-redis` | Mesmas chaves e `storeTtlMs` |
| `@zapo-js/store-postgres` | `@eduh_dev021/wappmeow-store-postgres` | Mesmo schema PostgreSQL + `startCleanup` |
| `@zapo-js/store-mysql` | `@eduh_dev021/wappmeow-store-mysql` | Mesmo schema MySQL + `startCleanup` |
| `@zapo-js/store-mongo` | `@eduh_dev021/wappmeow-store-mongo` | Mesmas coleções e índices TTL |
| `@zapo-js/media-utils` | `@eduh_dev021/wappmeow-media-utils` | Mesmo contrato `WaMediaProcessor` |
| `@zapo-js/voip` | `@eduh_dev021/wappmeow-voip` | Mesmo plugin `client.voip` |
| `@zapo-js/voip-media` | `@eduh_dev021/wappmeow-voip-media` | Mesmo motor SRTP / MLow |
| `@zapo-js/wam` | `@eduh_dev021/wappmeow-wam` | Mesmo plugin `client.wam` |
| `@zapo-js/fake-server` | `@eduh_dev021/wappmeow-fake-server` | Mesmo servidor mock de testes |
| `@zapo-js/mcp-server` | `@eduh_dev021/wappmeow-mcp-server` | Mesmo servidor MCP multi-sessão |

### Parte B: Vindo da `@whiskeysockets/baileys`

| O que você fazia na Baileys | Como fazer na `@eduh_dev021/wappmeow` |
| :--- | :--- |
| `makeWASocket({ auth })` | `new WaClient({ store, sessionId: 'bot' })` + `await client.connect()` |
| `sock.requestPairingCode(num)` | `await client.auth.requestPairingCode(num, true, customCode?)` |
| `sock.ev.on('messages.upsert', ...)` | `client.on('message', (ev) => ...)` |
| `sock.ev.on('connection.update', ...)` | `client.on('connection', (ev) => ...)` + `client.on('auth_qr', ...)` |
| `sock.ev.on('group-participants.update', ...)` | `client.on('group', (ev) => ...)` |
| `sock.sendMessage(jid, { text }, { quoted })` | `await client.message.send(jid, texto, { quote: ev })` |
| `sock.sendMessage(jid, { image, caption })` | `await client.message.send(jid, { type: 'image', media, mimetype: 'image/jpeg', caption })` |
| `sock.sendMessage(jid, { video, gifPlayback: true })` | `await client.message.send(jid, { type: 'gif', media, mimetype: 'video/mp4' })` |
| `sock.sendMessage(jid, { audio, ptt: true })` | `await client.message.send(jid, { type: 'audio', media, mimetype: 'audio/ogg; codecs=opus', ptt: true })` |
| `sock.sendMessage(jid, { sticker })` | `await client.message.send(jid, { type: 'sticker', media })` |
| `sock.sendMessage(jid, { react: { text, key } })` | `await client.message.send(jid, { type: 'reaction', emoji: text, target: ev })` |
| `sock.sendMessage(jid, { delete: key })` | `await client.message.send(jid, { type: 'revoke', target: ev })` |
| `sock.sendMessage(jid, { text, edit: key })` | `await client.message.send(jid, novoTexto, { editKey: { id: key.id } })` |
| `sock.sendMessage(jid, { poll: { name, values } })` | `await client.message.send(jid, { type: 'poll', name, options: values })` |
| *(Patch manual de Tema de Chat)* | `await client.message.sendTheme(jid, { colorSchemeId: 'Red@Minimal', media })` |
| *(Loop manual de Álbum)* | `await client.message.sendAlbum(jid, [ ...itens ])` |
| `downloadMediaMessage(msg, 'buffer')` | `Buffer.from(await client.message.downloadBytes(ev))` |
| `sock.readMessages([key])` | `await client.message.sendReceipt(ev, { type: 'read' })` |
| `sock.sendPresenceUpdate('composing', jid)` | `await client.presence.sendChatstate(jid, { state: 'composing' })` |
| `sock.groupMetadata(jid)` | `await client.group.queryGroupMetadata(jid)` |
| `sock.groupFetchAllParticipating()` | `await client.group.queryAllGroups()` |
| `sock.groupCreate(nome, membros)` | `await client.group.createGroup(nome, membros)` |
| `sock.groupUpdateSubject(jid, nome)` | `await client.group.setSubject(jid, nome)` |
| `sock.groupUpdateDescription(jid, desc)` | `await client.group.setDescription(jid, desc)` |
| `sock.groupSettingUpdate(jid, 'announcement')` | `await client.group.setSetting(jid, 'announcement', true)` |
| `sock.groupParticipantsUpdate(jid, [u], 'remove')` | `await client.group.removeParticipants(jid, [u])` (`add` / `promote` / `demote`) |
| `sock.groupInviteCode(jid)` | `await client.group.queryInviteCode(jid)` |
| `sock.groupAcceptInvite(code)` | `await client.group.joinGroupViaLink(code)` |
| `sock.groupLeave(jid)` | `await client.group.leaveGroup([jid])` |
| `sock.chatModify({ mute }, jid)` | `await client.chat.setChatMute(jid, true, timestampMs)` |
| `sock.chatModify({ pin }, jid)` | `await client.chat.setChatPin(jid, true)` |
| `sock.chatModify({ archive }, jid)` | `await client.chat.setChatArchive(jid, true)` |
| `sock.updateProfileName(nome)` | `await client.profile.setPushName(nome)` |
| `sock.updateProfileStatus(bio)` | `await client.profile.setStatus(bio)` |
| `sock.profilePictureUrl(jid, 'image')` | `(await client.profile.getProfilePicture(jid, 'image')).url` |
| `sock.updateProfilePicture(jid, buf)` | `await client.profile.setProfilePicture(buf, jid)` |
| `sock.updateBlockStatus(jid, 'block')` | `await client.privacy.blockUser(jid)` / `unblockUser(jid)` |
| `sock.logout()` | `await client.logout()` |

---

## Licença

Distribuído sob a licença **MIT** por **Eduardo Develop (`@eduh_dev021`)**.
