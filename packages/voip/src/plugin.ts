import { defineWaClientPlugin } from '@eduh_dev021/wappmeow'

import type { VoipEvents } from './events.js'
import { WaVoipCoordinator, type WaVoipCoordinatorOptions } from './WaVoipCoordinator.js'

export interface VoipPluginOptions extends WaVoipCoordinatorOptions {}

/**
 * WaClient plugin that exposes {@link WaVoipCoordinator} at `client.voip`.
 *
 * @example
 * ```ts
 * import { WaClient } from '@eduh_dev021/wappmeow'
 * import { voipPlugin } from '@eduh_dev021/wappmeow-voip'
 *
 * const client = new WaClient({
 *   store,
 *   sessionId: 'main',
 *   plugins: [voipPlugin({ maxConcurrentCalls: 2 })]
 * })
 *
 * client.on('voip_call_incoming', (call) => {
 *   console.log('incoming', call.callId)
 * })
 * ```
 */
export function voipPlugin(options: VoipPluginOptions = {}) {
    return defineWaClientPlugin<'voip', WaVoipCoordinator, VoipEvents>({
        id: '@eduh_dev021/wappmeow-voip',
        exposeAs: 'voip',
        setup(ctx) {
            return new WaVoipCoordinator(ctx, options)
        },
        dispose(coordinator) {
            coordinator.dispose()
        }
    })
}
