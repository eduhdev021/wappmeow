import { buildNewsletterMessageContent } from '@client/newsletter/content'
import type { WaNewsletterMessagingDeps } from '@client/newsletter/messaging'
import type {
    WaNewsletterSendOptions,
    WaNewsletterStatus,
    WaNewsletterStatusInput,
    WaNewsletterStatusReactionInput,
    WaNewsletterStatusRevokeInput
} from '@client/newsletter/types'
import type { Logger } from '@infra/log/types'
import { normalizeGifSendContent } from '@message/encode/content'
import { proto, type Proto } from '@proto'
import { isNewsletterJid } from '@protocol/jid'
import {
    buildNewsletterStatusesIq,
    buildNewsletterStatusNode,
    buildNewsletterStatusReactionNode,
    buildNewsletterStatusRevokeNode,
    buildNewsletterStatusUpdatesIq,
    toNewsletterStatusServerId
} from '@transport/node/builders/newsletter-status'
import { findNodeChild } from '@transport/node/helpers'
import type { BinaryNode } from '@transport/types'

/** Result of a published channel status. */
export interface WaNewsletterStatusSendResult {
    readonly id: string
    readonly to: string
    readonly serverId?: number
}

/** WhatsApp Web's own text status palette (background ARGB -> matching text ARGB). */
export const WA_STATUS_TEXT_PALETTE: Readonly<
    Record<string, { readonly textArgb: number; readonly backgroundArgb: number }>
> = Object.freeze({
    default: { textArgb: 0xff000000, backgroundArgb: 0xfff1f1f1 },
    'white-red': { textArgb: 0xffffffff, backgroundArgb: 0xffda292c },
    'white-blue': { textArgb: 0xffffffff, backgroundArgb: 0xff027fa5 },
    'white-green': { textArgb: 0xffffffff, backgroundArgb: 0xff00a693 },
    'white-purple': { textArgb: 0xffffffff, backgroundArgb: 0xff8465b4 },
    'white-pink': { textArgb: 0xffffffff, backgroundArgb: 0xffe5a663 },
    'black-yellow': { textArgb: 0xff17252d, backgroundArgb: 0xfff2cb0f },
    'black-green': { textArgb: 0xff17252d, backgroundArgb: 0xff6dd69b },
    'black-blue': { textArgb: 0xff17252d, backgroundArgb: 0xff5fb2d9 },
    'white-black': { textArgb: 0xfff1f1f1, backgroundArgb: 0xff17252d }
})

/** Friendly font names mapped to `Message.ExtendedTextMessage.FontType`. */
export const WA_STATUS_TEXT_FONTS: Readonly<Record<string, number>> = Object.freeze({
    system: proto.Message.ExtendedTextMessage.FontType.SYSTEM,
    'system-text': proto.Message.ExtendedTextMessage.FontType.SYSTEM_TEXT,
    'fb-script': proto.Message.ExtendedTextMessage.FontType.FB_SCRIPT,
    'system-bold': proto.Message.ExtendedTextMessage.FontType.SYSTEM_BOLD,
    'morningbreeze-regular': proto.Message.ExtendedTextMessage.FontType.MORNINGBREEZE_REGULAR,
    'calistoga-regular': proto.Message.ExtendedTextMessage.FontType.CALISTOGA_REGULAR,
    'exo2-extrabold': proto.Message.ExtendedTextMessage.FontType.EXO2_EXTRABOLD,
    'courierprime-bold': proto.Message.ExtendedTextMessage.FontType.COURIERPRIME_BOLD
})

function resolveStatusColors(input: WaNewsletterStatusInput): {
    readonly textArgb?: number
    readonly backgroundArgb?: number
} {
    if (input.palette !== undefined) {
        const palette = WA_STATUS_TEXT_PALETTE[input.palette]
        if (palette === undefined) {
            throw new Error(
                `unknown status palette '${input.palette}'; available: ${Object.keys(WA_STATUS_TEXT_PALETTE).join(', ')}`
            )
        }
        return palette
    }
    return {
        ...(input.textArgb !== undefined ? { textArgb: input.textArgb } : {}),
        ...(input.backgroundArgb !== undefined ? { backgroundArgb: input.backgroundArgb } : {})
    }
}

function resolveStatusFont(
    input: WaNewsletterStatusInput
): Proto.Message.ExtendedTextMessage.FontType | undefined {
    if (input.font === undefined) return undefined
    if (typeof input.font === 'number') {
        const name = proto.Message.ExtendedTextMessage.FontType[input.font]
        if (name === undefined || name === '') {
            throw new Error(`unknown status font id ${input.font}`)
        }
        return input.font as Proto.Message.ExtendedTextMessage.FontType
    }
    const font = WA_STATUS_TEXT_FONTS[input.font]
    if (font === undefined) {
        throw new Error(
            `unknown status font '${input.font}'; available: ${Object.keys(WA_STATUS_TEXT_FONTS).join(', ')}`
        )
    }
    return font as Proto.Message.ExtendedTextMessage.FontType
}

const MEDIA_SUBMESSAGE_KEYS = [
    'imageMessage',
    'videoMessage',
    'audioMessage',
    'ptvMessage'
] as const

function buildStatusAttributionContext(): {
    readonly statusAttributions: readonly Proto.IStatusAttribution[]
    readonly featureEligibilities: NonNullable<Proto.IContextInfo['featureEligibilities']>
} {
    return {
        statusAttributions: [{ type: proto.StatusAttribution.Type.NEWSLETTER_STATUS }],
        featureEligibilities: { canBeReshared: true }
    }
}

function mergeContextInfo(
    existing: Proto.IContextInfo | null | undefined,
    additions: ReturnType<typeof buildStatusAttributionContext>
): Proto.IContextInfo {
    return {
        ...(existing ?? {}),
        statusAttributions: [
            ...(existing?.statusAttributions ?? []),
            ...additions.statusAttributions
        ],
        featureEligibilities: {
            ...(existing?.featureEligibilities ?? {}),
            ...additions.featureEligibilities
        }
    }
}

function withStatusAttribution(
    message: Proto.IMessage,
    statusAttribution?: boolean
): Proto.IMessage {
    if (statusAttribution === false) return message
    const contextInfo = buildStatusAttributionContext()
    const extended = message.extendedTextMessage
    if (extended !== undefined && extended !== null) {
        return {
            extendedTextMessage: {
                ...extended,
                contextInfo: mergeContextInfo(extended.contextInfo, contextInfo)
            }
        }
    }
    for (const key of MEDIA_SUBMESSAGE_KEYS) {
        const sub = message[key]
        if (sub !== undefined && sub !== null && typeof sub === 'object') {
            return {
                [key]: {
                    ...sub,
                    contextInfo: mergeContextInfo(sub.contextInfo, contextInfo)
                }
            }
        }
    }
    return message
}

export function buildStatusTextMessage(input: WaNewsletterStatusInput): Proto.IMessage {
    const text = (input.text ?? '').trim()
    if (!text) {
        throw new Error('newsletter status requires a non-empty text')
    }
    const colors = resolveStatusColors(input)
    const font = resolveStatusFont(input)
    const extended: Proto.Message.IExtendedTextMessage = {
        text,
        ...(colors.textArgb !== undefined ? { textArgb: colors.textArgb } : {}),
        ...(colors.backgroundArgb !== undefined ? { backgroundArgb: colors.backgroundArgb } : {}),
        ...(font !== undefined ? { font } : {})
    }
    return withStatusAttribution({ extendedTextMessage: extended }, input.statusAttribution)
}

function resolveStatusMediaType(message: Proto.IMessage): string | undefined {
    if (message.imageMessage) return 'image'
    if (message.videoMessage) {
        return message.videoMessage.gifPlayback ? 'gif' : 'video'
    }
    if (message.audioMessage) return 'audio'
    return undefined
}

function parseOptionalIntAttr(value: string | undefined): number | undefined {
    if (value === undefined || value === '') return undefined
    const parsed = Number.parseInt(value, 10)
    return Number.isFinite(parsed) ? parsed : undefined
}

function parsePlaintextMessage(node: BinaryNode): Proto.IMessage | undefined {
    const plaintext = findNodeChild(node, 'plaintext')
    const bytes = plaintext?.content
    if (!(bytes instanceof Uint8Array)) return undefined
    try {
        return proto.Message.decode(bytes)
    } catch {
        return undefined
    }
}

function parseStatusNode(node: BinaryNode): WaNewsletterStatus {
    const meta = findNodeChild(node, 'meta')
    return {
        id: node.attrs.id,
        serverId: parseOptionalIntAttr(node.attrs.server_id),
        timestampSeconds: parseOptionalIntAttr(node.attrs.t),
        isSender: node.attrs.is_sender === 'true',
        type: node.attrs.type,
        edit: node.attrs.edit,
        interactionType: meta?.attrs.interaction_type,
        message: parsePlaintextMessage(node),
        rawNode: node
    }
}

function parseStatusesResponse(node: BinaryNode, logger: Logger): readonly WaNewsletterStatus[] {
    const statuses = findNodeChild(node, 'statuses')
    if (!statuses || !Array.isArray(statuses.content)) {
        logger.warn('newsletter statuses response missing <statuses> child')
        return []
    }
    return statuses.content.filter((child) => child?.tag === 'status').map(parseStatusNode)
}

export function parseStatusAck(node: BinaryNode): {
    readonly serverId?: number
    readonly error?: string
} {
    if (node.tag !== 'ack') {
        throw new Error(`newsletter status expected <ack>, got <${String(node.tag)}>`)
    }
    if (node.attrs.class !== undefined && node.attrs.class !== 'status') {
        throw new Error(`newsletter status ack has class "${node.attrs.class}", expected "status"`)
    }
    return {
        serverId: parseOptionalIntAttr(node.attrs.server_id),
        error:
            node.attrs.error !== undefined && node.attrs.error !== ''
                ? String(node.attrs.error)
                : undefined
    }
}

export interface WaNewsletterStatusOpsDeps extends WaNewsletterMessagingDeps {
    readonly sendStatusNodeAwaitAck: (
        node: BinaryNode,
        stanzaId: string,
        timeoutMs: number
    ) => Promise<BinaryNode>
    readonly awaitStatusEcho?: (
        newsletterJid: string,
        stanzaId: string,
        timeoutMs: number
    ) => Promise<BinaryNode | null>
    readonly ackTimeoutMs?: number
    readonly echoTimeoutMs?: number
}

export interface WaNewsletterStatusOps {
    readonly sendStatus: (
        newsletterJid: string,
        input: WaNewsletterStatusInput,
        options?: WaNewsletterSendOptions
    ) => Promise<WaNewsletterStatusSendResult>
    readonly reactStatus: (
        input: WaNewsletterStatusReactionInput
    ) => Promise<{ readonly stanzaId: string }>
    readonly revokeStatus: (
        input: WaNewsletterStatusRevokeInput
    ) => Promise<{ readonly stanzaId: string }>
    readonly fetchStatuses: (input: {
        readonly newsletterJid: string
        readonly count?: number
        readonly before?: number
        readonly after?: number
        readonly viewRole?: string
    }) => Promise<readonly WaNewsletterStatus[]>
    readonly fetchStatusUpdates: (input: {
        readonly newsletterJid: string
        readonly count?: number
        readonly since?: number
        readonly before?: number
        readonly after?: number
    }) => Promise<readonly WaNewsletterStatus[]>
}

const DEFAULT_ACK_TIMEOUT_MS = 20_000
const DEFAULT_ECHO_TIMEOUT_MS = 8_000

async function buildStatusPlaintext(
    deps: WaNewsletterStatusOpsDeps,
    input: WaNewsletterStatusInput
): Promise<{ readonly message: Proto.IMessage; readonly mediaHandle?: string }> {
    if (input.media === undefined) {
        return { message: buildStatusTextMessage(input), mediaHandle: input.mediaHandle }
    }
    if (deps.mediaTransfer === undefined || deps.getMediaConn === undefined) {
        throw new Error(
            'newsletter media status requires mediaTransfer and getMediaConn dependencies'
        )
    }
    const built = await buildNewsletterMessageContent(
        {
            logger: deps.logger,
            mediaTransfer: deps.mediaTransfer,
            getMediaConn: deps.getMediaConn,
            ...(deps.linkPreviewResolver !== undefined
                ? { linkPreviewResolver: deps.linkPreviewResolver }
                : {})
        },
        normalizeGifSendContent(input.media),
        null
    )
    return {
        message: withStatusAttribution(
            proto.Message.decode(built.plaintext),
            input.statusAttribution
        ),
        mediaHandle: input.mediaHandle ?? built.upload?.handle
    }
}

export function createNewsletterStatusOps(deps: WaNewsletterStatusOpsDeps): WaNewsletterStatusOps {
    async function resolveStanzaId(provided?: string): Promise<string> {
        return provided ?? deps.generateStanzaId()
    }

    async function publishStatusNode(
        newsletterJid: string,
        node: BinaryNode,
        stanzaId: string
    ): Promise<{ readonly serverId?: number }> {
        const echoPromise =
            deps.awaitStatusEcho !== undefined
                ? deps
                      .awaitStatusEcho(
                          newsletterJid,
                          stanzaId,
                          deps.echoTimeoutMs ?? DEFAULT_ECHO_TIMEOUT_MS
                      )
                      .catch(() => null)
                : Promise.resolve(null)
        const ackNode = await deps.sendStatusNodeAwaitAck(
            node,
            stanzaId,
            deps.ackTimeoutMs ?? DEFAULT_ACK_TIMEOUT_MS
        )
        const ack = parseStatusAck(ackNode)
        if (ack.error !== undefined) {
            const hint =
                ack.error === '403' || ack.error === '401'
                    ? '; the channel may be missing the CHANNEL_STATUS_PRODUCER capability (check fetchAdminCapabilities first)'
                    : ''
            throw new Error(`newsletter status rejected by server (${ack.error})${hint}`)
        }
        let serverId = ack.serverId
        if (serverId === undefined) {
            const echo = await echoPromise
            serverId = echo !== null ? parseOptionalIntAttr(echo.attrs.server_id) : undefined
        }
        return serverId !== undefined ? { serverId } : {}
    }

    return {
        sendStatus: async (newsletterJid, input, options) => {
            if (!isNewsletterJid(newsletterJid)) {
                throw new Error('newsletter status target must be a @newsletter JID')
            }
            const { message, mediaHandle } = await buildStatusPlaintext(deps, input)
            const mediaType = resolveStatusMediaType(message)
            if (mediaType === undefined && input.interactionType === 'question_reshare') {
                throw new Error('question_reshare requires media')
            }
            const stanzaId = await resolveStanzaId(options?.stanzaId)
            const node = buildNewsletterStatusNode({
                to: newsletterJid,
                id: stanzaId,
                plaintext: proto.Message.encode(message).finish(),
                ...(mediaType !== undefined ? { mediaType } : {}),
                ...(mediaType !== undefined && mediaHandle !== undefined
                    ? { mediaId: mediaHandle }
                    : {}),
                ...(input.interactionType !== undefined
                    ? { interactionType: input.interactionType }
                    : {}),
                ...(input.parentServerId !== undefined
                    ? { parentServerId: input.parentServerId }
                    : {}),
                ...(input.responseServerId !== undefined
                    ? { responseServerId: input.responseServerId }
                    : {})
            })
            const published = await publishStatusNode(newsletterJid, node, stanzaId)
            return { id: stanzaId, to: newsletterJid, ...published }
        },
        reactStatus: async (input) => {
            if (!isNewsletterJid(input.newsletterJid)) {
                throw new Error('newsletter status reaction target must be a @newsletter JID')
            }
            toNewsletterStatusServerId(input.parentServerId, 'parentServerId')
            const stanzaId = await resolveStanzaId(input.stanzaId)
            const node = buildNewsletterStatusReactionNode({
                to: input.newsletterJid,
                id: stanzaId,
                parentServerId: input.parentServerId,
                ...(input.reactionCode !== undefined ? { reactionCode: input.reactionCode } : {})
            })
            await publishStatusNode(input.newsletterJid, node, stanzaId)
            return { stanzaId }
        },
        revokeStatus: async (input) => {
            if (!isNewsletterJid(input.newsletterJid)) {
                throw new Error('newsletter status revoke target must be a @newsletter JID')
            }
            const node = buildNewsletterStatusRevokeNode({
                to: input.newsletterJid,
                statusId: input.statusId
            })
            await publishStatusNode(input.newsletterJid, node, input.statusId)
            return { stanzaId: input.statusId }
        },
        fetchStatuses: async (input) => {
            if (!isNewsletterJid(input.newsletterJid)) {
                throw new Error('newsletter statuses target must be a @newsletter JID')
            }
            if (deps.queryWithContext === undefined) {
                throw new Error('newsletter fetchStatuses requires queryWithContext')
            }
            const result = await deps.queryWithContext(
                'newsletter.fetch_statuses',
                buildNewsletterStatusesIq({
                    newsletterJid: input.newsletterJid,
                    count: input.count ?? 20,
                    ...(input.before !== undefined ? { before: input.before } : {}),
                    ...(input.after !== undefined ? { after: input.after } : {}),
                    ...(input.viewRole !== undefined ? { viewRole: input.viewRole } : {})
                })
            )
            return parseStatusesResponse(result, deps.logger)
        },
        fetchStatusUpdates: async (input) => {
            if (!isNewsletterJid(input.newsletterJid)) {
                throw new Error('newsletter status updates target must be a @newsletter JID')
            }
            if (deps.queryWithContext === undefined) {
                throw new Error('newsletter fetchStatusUpdates requires queryWithContext')
            }
            const result = await deps.queryWithContext(
                'newsletter.fetch_status_updates',
                buildNewsletterStatusUpdatesIq({
                    newsletterJid: input.newsletterJid,
                    count: input.count ?? 20,
                    ...(input.since !== undefined ? { since: input.since } : {}),
                    ...(input.before !== undefined ? { before: input.before } : {}),
                    ...(input.after !== undefined ? { after: input.after } : {})
                })
            )
            const updates = findNodeChild(result, 'status_updates')
            if (!updates) {
                deps.logger.warn('newsletter status updates response missing <status_updates>')
                return []
            }
            return parseStatusesResponse(updates, deps.logger)
        }
    }
}
