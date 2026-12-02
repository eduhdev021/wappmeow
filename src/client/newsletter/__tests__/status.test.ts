import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { buildStatusTextMessage, parseStatusAck } from '@client/newsletter/status'
import {
    buildNewsletterStatusNode,
    buildNewsletterStatusReactionNode,
    buildNewsletterStatusRevokeNode,
    toNewsletterStatusServerId
} from '@transport/node/builders/newsletter-status'

describe('newsletter channel status builders & text composer', () => {
    it('builds colored text status messages and status stanzas', () => {
        const msg = buildStatusTextMessage({
            text: 'WappMeow v1.13.0 Live!',
            palette: 'white-red',
            font: 'calistoga-regular'
        })
        assert.equal(msg.extendedTextMessage?.text, 'WappMeow v1.13.0 Live!')
        assert.equal(msg.extendedTextMessage?.backgroundArgb, 0xffda292c)

        const node = buildNewsletterStatusNode({
            to: '120363000000000000@newsletter',
            id: 'STATUS_1',
            plaintext: new Uint8Array([1, 2, 3])
        })
        assert.equal(node.tag, 'status')
        assert.equal(node.attrs.type, 'text')

        const react = buildNewsletterStatusReactionNode({
            to: '120363000000000000@newsletter',
            id: 'REACT_1',
            parentServerId: toNewsletterStatusServerId(150),
            reactionCode: '🔥'
        })
        assert.equal(react.attrs.type, 'reaction')

        const revoke = buildNewsletterStatusRevokeNode({
            to: '120363000000000000@newsletter',
            statusId: 'STATUS_1'
        })
        assert.equal(revoke.attrs.edit, '8')

        const ack = parseStatusAck({
            tag: 'ack',
            attrs: { class: 'status', server_id: '245' }
        })
        assert.equal(ack.serverId, 245)
    })
})
