import { WA_IQ_TYPES, WA_XMLNS } from '@protocol/nodes'
import { buildIqNode } from '@transport/node/query'
import type { BinaryNode } from '@transport/types'

/** Media types a newsletter status publish accepts (plaintext `mediatype` attr). */
export const WA_NEWSLETTER_STATUS_MEDIA_TYPES: ReadonlySet<string> = new Set([
    'image',
    'video',
    'gif',
    'audio'
])

/** Media types WhatsApp Web itself publishes as channel status. */
export const WA_NEWSLETTER_STATUS_WEB_MEDIA_TYPES: ReadonlySet<string> = new Set([
    'image',
    'video'
])

export const WA_NEWSLETTER_STATUS_EDIT_ATTRS = Object.freeze({
    /** Removes your own reaction from a status. */
    REACTION_REVOKE: '7',
    /** Admin-revokes (deletes) a status. */
    ADMIN_REVOKE: '8'
} as const)

export const WA_NEWSLETTER_STATUS_SERVER_ID_MIN = 99
export const WA_NEWSLETTER_STATUS_SERVER_ID_MAX = 2_147_476_647

/** Parses and range-checks a newsletter `server_id` (99..2147476647). */
export function toNewsletterStatusServerId(value: number | string, label?: string): number {
    const parsed = typeof value === 'number' ? value : Number.parseInt(String(value).trim(), 10)
    if (
        !Number.isInteger(parsed) ||
        parsed < WA_NEWSLETTER_STATUS_SERVER_ID_MIN ||
        parsed > WA_NEWSLETTER_STATUS_SERVER_ID_MAX
    ) {
        throw new Error(
            `${JSON.stringify(value)} is not a newsletter server id${label ? ` for ${label}` : ''}; the server accepts ${WA_NEWSLETTER_STATUS_SERVER_ID_MIN}..${WA_NEWSLETTER_STATUS_SERVER_ID_MAX}, and you get one from fetchStatuses or a sent status`
        )
    }
    return parsed
}

export interface BuildNewsletterStatusNodeInput {
    readonly to: string
    readonly id: string
    /** Encoded `Message` plaintext bytes. */
    readonly plaintext: Uint8Array
    /** Omit for a text status; set for a media status. */
    readonly mediaType?: string
    /** Upload handle from the newsletter media upload (`upload.handle`). */
    readonly mediaId?: string
    /** Question interactions: reply target / reshare ids. */
    readonly interactionType?: 'question' | 'question_response' | 'question_reshare'
    readonly parentServerId?: number
    readonly responseServerId?: number
}

/**
 * Builds the channel status publish stanza. Unlike a channel message (`<message
 * type="text">`), a status post is a bare `<status>` element whose mixins merge
 * into the same node - reconstructed from the WhatsApp Web bundle
 * (`WASmaxOutStatusPublishPostNewsletterStatusRequest`).
 */
export function buildNewsletterStatusNode(input: BuildNewsletterStatusNodeInput): BinaryNode {
    if (
        input.mediaType !== undefined &&
        !WA_NEWSLETTER_STATUS_MEDIA_TYPES.has(input.mediaType)
    ) {
        throw new Error(`unsupported newsletter status media type: ${input.mediaType}`)
    }
    if (
        input.mediaType === undefined &&
        (input.mediaId !== undefined || input.interactionType === 'question_reshare')
    ) {
        throw new Error(
            'newsletter status media requires a mediaType (and vice versa for mediaId)'
        )
    }
    if (input.mediaType !== undefined && input.mediaId === undefined) {
        throw new Error(
            'newsletter status media requires the media handle returned by the newsletter upload'
        )
    }
    if (input.interactionType === 'question_response') {
        if (input.mediaType !== undefined) {
            throw new Error('question_response is published as a text status')
        }
        if (input.parentServerId === undefined) {
            throw new Error('question_response requires parentServerId')
        }
    }
    const attrs: Record<string, string> = {
        to: input.to,
        id: input.id,
        type: input.mediaType !== undefined ? 'media' : 'text'
    }
    if (input.mediaType !== undefined && input.mediaId !== undefined) {
        attrs.media_id = input.mediaId
    }
    if (input.interactionType === 'question_response' && input.parentServerId !== undefined) {
        attrs.server_id = String(toNewsletterStatusServerId(input.parentServerId, 'parentServerId'))
    }
    const content: BinaryNode[] = [
        {
            tag: 'plaintext',
            attrs: input.mediaType !== undefined ? { mediatype: input.mediaType } : {},
            content: input.plaintext
        }
    ]
    if (input.interactionType !== undefined || input.responseServerId !== undefined) {
        const meta: Record<string, string> = {}
        if (input.interactionType !== undefined) {
            meta.interaction_type = input.interactionType
        }
        if (input.interactionType === 'question_reshare') {
            if (input.parentServerId === undefined || input.responseServerId === undefined) {
                throw new Error('question_reshare requires parentServerId and responseServerId')
            }
            meta.parent_server_id = String(
                toNewsletterStatusServerId(input.parentServerId, 'parentServerId')
            )
            meta.response_server_id = String(input.responseServerId)
        } else if (input.responseServerId !== undefined) {
            meta.response_server_id = String(input.responseServerId)
        }
        content.push({ tag: 'meta', attrs: meta })
    }
    return { tag: 'status', attrs, content }
}

export interface BuildNewsletterStatusReactionNodeInput {
    readonly to: string
    readonly id: string
    readonly parentServerId: number
    /** Omit to revoke your own reaction. */
    readonly reactionCode?: string
}

/** Builds the channel status reaction (or reaction-revoke) `<status>` stanza. */
export function buildNewsletterStatusReactionNode(
    input: BuildNewsletterStatusReactionNodeInput
): BinaryNode {
    const isRevoke = input.reactionCode === undefined || input.reactionCode === ''
    return {
        tag: 'status',
        attrs: {
            to: input.to,
            id: input.id,
            server_id: String(toNewsletterStatusServerId(input.parentServerId, 'parentServerId')),
            type: 'reaction',
            ...(isRevoke ? { edit: WA_NEWSLETTER_STATUS_EDIT_ATTRS.REACTION_REVOKE } : {})
        },
        content: [{ tag: 'reaction', attrs: isRevoke ? {} : { code: input.reactionCode } }]
    }
}

/** Builds the admin revoke (delete) stanza for a previously-posted status. */
export function buildNewsletterStatusRevokeNode(input: {
    readonly to: string
    readonly statusId: string
}): BinaryNode {
    return {
        tag: 'status',
        attrs: {
            to: input.to,
            id: input.statusId,
            type: 'text',
            edit: WA_NEWSLETTER_STATUS_EDIT_ATTRS.ADMIN_REVOKE
        },
        content: [{ tag: 'plaintext', attrs: {} }]
    }
}

export interface BuildNewsletterStatusesIqInput {
    readonly newsletterJid: string
    readonly count: number
    readonly before?: number
    readonly after?: number
    readonly viewRole?: string
}

/** `<iq><statuses type="jid" jid=... count=.../>` - fetch a channel's status posts. */
export function buildNewsletterStatusesIq(input: BuildNewsletterStatusesIqInput): BinaryNode {
    const attrs: Record<string, string> = {
        type: 'jid',
        jid: input.newsletterJid,
        count: String(input.count)
    }
    if (input.viewRole !== undefined) attrs.view_role = input.viewRole.toLowerCase()
    if (input.before !== undefined) {
        attrs.before = String(toNewsletterStatusServerId(input.before, 'before'))
    } else if (input.after !== undefined) {
        attrs.after = String(toNewsletterStatusServerId(input.after, 'after'))
    }
    return buildIqNode(WA_IQ_TYPES.GET, 's.whatsapp.net', WA_XMLNS.NEWSLETTER, [
        { tag: 'statuses', attrs }
    ])
}

export interface BuildNewsletterStatusUpdatesIqInput {
    readonly newsletterJid: string
    readonly count: number
    readonly since?: number
    readonly before?: number
    readonly after?: number
}

/** `<iq to=canal><status_updates .../></iq>` - delta-sync of channel statuses. */
export function buildNewsletterStatusUpdatesIq(
    input: BuildNewsletterStatusUpdatesIqInput
): BinaryNode {
    if (input.before === undefined && input.after === undefined) {
        throw new Error('newsletter status updates require before or after')
    }
    const attrs: Record<string, string> = { count: String(input.count) }
    if (input.since !== undefined) attrs.since = String(input.since)
    if (input.before !== undefined) {
        attrs.before = String(toNewsletterStatusServerId(input.before, 'before'))
    } else if (input.after !== undefined) {
        attrs.after = String(toNewsletterStatusServerId(input.after, 'after'))
    }
    return buildIqNode(WA_IQ_TYPES.GET, input.newsletterJid, WA_XMLNS.NEWSLETTER, [
        { tag: 'status_updates', attrs }
    ])
}
