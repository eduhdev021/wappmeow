import { createAdminOps, type WaNewsletterAdminOps } from '@client/newsletter/admin'
import { createDiscoveryOps, type WaNewsletterDiscoveryOps } from '@client/newsletter/discovery'
import {
    createMessagingOps,
    type WaNewsletterMessagingDeps,
    type WaNewsletterMessagingOps
} from '@client/newsletter/messaging'
import type { WaNewsletterMexDeps } from '@client/newsletter/mex'
import {
    createNewsletterStatusOps,
    WA_STATUS_TEXT_FONTS,
    WA_STATUS_TEXT_PALETTE,
    type WaNewsletterStatusOps,
    type WaNewsletterStatusOpsDeps,
    type WaNewsletterStatusSendResult
} from '@client/newsletter/status'

export { parseNewsletterMetadata } from '@client/newsletter/parse'
export { WA_STATUS_TEXT_FONTS, WA_STATUS_TEXT_PALETTE, type WaNewsletterStatusSendResult }

export type {
    WaNewsletterAdminInfo,
    WaNewsletterAdminInviteInput,
    WaNewsletterAdminInviteResult,
    WaNewsletterAdminProfile,
    WaNewsletterCapabilityExposure,
    WaNewsletterCreateInput,
    WaNewsletterDehydratedMetadata,
    WaNewsletterDirectoryCategoriesPreviewOptions,
    WaNewsletterDirectoryCategoryPreview,
    WaNewsletterDirectoryListOptions,
    WaNewsletterDirectoryResults,
    WaNewsletterDirectorySearchOptions,
    WaNewsletterDirectoryView,
    WaNewsletterFetchOptions,
    WaNewsletterFollower,
    WaNewsletterFollowersOptions,
    WaNewsletterFollowersPage,
    WaNewsletterInsightMetricRequest,
    WaNewsletterMetadata,
    WaNewsletterMuteInput,
    WaNewsletterPicture,
    WaNewsletterPollVoter,
    WaNewsletterReactInput,
    WaNewsletterReactionSenders,
    WaNewsletterRecommendedOptions,
    WaNewsletterRevokeInput,
    WaNewsletterSendOptions,
    WaNewsletterSendResult,
    WaNewsletterSimilarOptions,
    WaNewsletterStatus,
    WaNewsletterStatusInput,
    WaNewsletterStatusReactionInput,
    WaNewsletterStatusRevokeInput,
    WaNewsletterUpdateInput,
    WaNewsletterViewReceiptInput,
    WaNewsletterVotePollInput,
    WaPageInfo
} from '@client/newsletter/types'

/**
 * Newsletter coordinator surface – combines the discovery, admin, messaging,
 * and channel status operation sets. Accessed via {@link WaClient.newsletter}.
 */
export type WaNewsletterCoordinator = WaNewsletterDiscoveryOps &
    WaNewsletterAdminOps &
    WaNewsletterMessagingOps &
    WaNewsletterStatusOps

export type WaNewsletterCoordinatorOptions = WaNewsletterMessagingDeps &
    Partial<
        Pick<
            WaNewsletterStatusOpsDeps,
            'sendStatusNodeAwaitAck' | 'awaitStatusEcho' | 'ackTimeoutMs' | 'echoTimeoutMs'
        >
    >

/** Builds a {@link WaNewsletterCoordinator} from its MEX/messaging dependencies. */
export function createNewsletterCoordinator(
    options: WaNewsletterCoordinatorOptions
): WaNewsletterCoordinator {
    const mexDeps: WaNewsletterMexDeps = options
    const sendStatusNodeAwaitAck =
        options.sendStatusNodeAwaitAck ??
        (() => Promise.reject(new Error('newsletter status requires sendStatusNodeAwaitAck')))
    return {
        ...createDiscoveryOps(mexDeps),
        ...createAdminOps(mexDeps),
        ...createMessagingOps(options),
        ...createNewsletterStatusOps({
            ...options,
            sendStatusNodeAwaitAck
        })
    }
}
