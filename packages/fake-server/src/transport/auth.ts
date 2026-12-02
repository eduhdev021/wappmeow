/**
 * Layer 1 – credential/store type wrapper.
 *
 * Re-exports the auth and store types from @eduh_dev021/wappmeow so the fixture layer can
 * seed a registered session without importing @eduh_dev021/wappmeow directly.
 */

export type { WaAuthCredentials, WaMobileTransportDeviceInfo } from '@eduh_dev021/wappmeow/auth'
export type { WaStore } from '@eduh_dev021/wappmeow/store'
