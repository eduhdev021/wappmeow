import assert from 'node:assert/strict'
import test from 'node:test'

import type { WaProxyTransport } from '@transport/types'
import {
    APKPURE_ANDROID_URL,
    fetchLatestWaMobileVersion,
    fetchLatestWaWebVersion,
    fetchWaWebVersionHistory,
    GOOGLE_PLAY_ANDROID_URL,
    isWaVersionExpired,
    WA_WEB_SW_JS_URL,
    WPPCONNECT_JSON_URL,
    WPPCONNECT_VERSIONS_URL
} from '@transport/wa-version-fetcher'

function makeFetchStub(
    handler: (url: string, init: RequestInit) => Promise<Response> | Response
): typeof fetch {
    return async (input: Parameters<typeof fetch>[0], init: RequestInit = {}) =>
        handler(typeof input === 'string' ? input : input.toString(), init)
}

function hangingFetchStub(bodyOnResolve: string): typeof fetch {
    return (_input: Parameters<typeof fetch>[0], init: RequestInit = {}) =>
        new Promise<Response>((resolve, reject) => {
            const guard = setTimeout(() => resolve(new Response(bodyOnResolve)), 5_000)
            init.signal?.addEventListener(
                'abort',
                () => {
                    clearTimeout(guard)
                    reject(init.signal?.reason ?? new Error('aborted'))
                },
                { once: true }
            )
        })
}

const FIXED_NOW = Date.parse('2026-11-28T12:00:00.000Z')

const WPPCONNECT_HTML_FIXTURE = `
<!DOCTYPE html>
<html lang="pt-BR">
<body>
<section class="latest_HICH"><h2>2.3000.1056670190-alpha</h2></section>
<article class="card_RcCN">
  <div class="cardTop_xV07"><span class="channel_PCz1">alpha</span><span class="current_cGk2">Atual</span></div>
  <h3><a href="https://web.whatsapp.com/?v=2.3000.1056670190-alpha">2.3000.1056670190-alpha</a></h3>
  <dl>
    <div><dt>Lançamento</dt><dd><time datetime="2026-12-01T11:30:34.773Z">1 de dez. de 2026</time></dd></div>
    <div><dt>Expiração</dt><dd><time datetime="2027-02-01T11:30:34.773Z">1 de fev. de 2027</time></dd></div>
  </dl>
</article>
<article class="card_RcCN">
  <div class="cardTop_xV07"><span class="channel_PCz1">stable</span></div>
  <h3><a href="https://web.whatsapp.com/?v=2.3000.1056400000">2.3000.1056400000</a></h3>
  <dl>
    <div><dt>Lançamento</dt><dd><time datetime="2026-11-20T10:00:00.000Z">20 de nov. de 2026</time></dd></div>
    <div><dt>Expiração</dt><dd><time datetime="2027-01-20T10:00:00.000Z">20 de jan. de 2027</time></dd></div>
  </dl>
</article>
<article class="card_RcCN">
  <div class="cardTop_xV07"><span class="channel_PCz1">alpha</span></div>
  <h3><a href="https://web.whatsapp.com/?v=2.3000.1045000000-alpha">2.3000.1045000000-alpha</a></h3>
  <dl>
    <div><dt>Lançamento</dt><dd><time datetime="2026-08-01T00:00:00.000Z">1 de ago. de 2026</time></dd></div>
    <div><dt>Expiração</dt><dd><time datetime="2026-10-01T00:00:00.000Z">1 de out. de 2026</time></dd></div>
  </dl>
</article>
</body>
</html>
`

test('fetchLatestWaWebVersion pulls from wppconnect.io by default and validates expiration', async () => {
    const seenUrls: string[] = []
    let seenHeaders: Headers | undefined
    const fetchStub = makeFetchStub((url, init) => {
        seenUrls.push(url)
        seenHeaders = new Headers(init.headers)
        return new Response(WPPCONNECT_HTML_FIXTURE, { status: 200 })
    })

    const result = await fetchLatestWaWebVersion({ fetch: fetchStub, now: FIXED_NOW })

    assert.deepEqual(seenUrls, [WPPCONNECT_VERSIONS_URL])
    assert.match(seenHeaders?.get('user-agent') ?? '', /Mozilla/)
    assert.equal(result.version, '2.3000.1056670190')
    assert.equal(result.rawVersion, '2.3000.1056670190-alpha')
    assert.deepEqual(result.parts, [2, 3000, 1056670190])
    assert.equal(result.channel, 'alpha')
    assert.equal(result.releasedAt, '2026-12-01T11:30:34.773Z')
    assert.equal(result.expiresAt, '2027-02-01T11:30:34.773Z')
    assert.equal(result.isExpired, false)
    assert.equal(result.source, 'wppconnect')
})

test('fetchLatestWaWebVersion skips expired top version and picks newest valid version', async () => {
    const htmlWithExpiredNewest = `
    <article>
      <span class="channel_PCz1">alpha</span>
      <h3>2.3000.1099999999-alpha</h3>
      <time datetime="2026-09-01T00:00:00.000Z"></time>
      <time datetime="2026-11-01T00:00:00.000Z"></time>
    </article>
    <article>
      <span class="channel_PCz1">alpha</span>
      <h3>2.3000.1056500000-alpha</h3>
      <time datetime="2026-11-25T00:00:00.000Z"></time>
      <time datetime="2027-01-25T00:00:00.000Z"></time>
    </article>`
    const fetchStub = makeFetchStub(() => new Response(htmlWithExpiredNewest, { status: 200 }))

    const result = await fetchLatestWaWebVersion({ fetch: fetchStub, now: FIXED_NOW })
    assert.equal(result.version, '2.3000.1056500000')
    assert.equal(result.isExpired, false)
})

test('fetchLatestWaWebVersion throws when all wppconnect versions are expired', async () => {
    const expiredOnly = `
    <article>
      <span class="channel_PCz1">alpha</span>
      <h3>2.3000.1040000000-alpha</h3>
      <time datetime="2026-07-01T00:00:00.000Z"></time>
      <time datetime="2026-09-01T00:00:00.000Z"></time>
    </article>`
    const fetchStub = makeFetchStub(() => new Response(expiredOnly, { status: 200 }))

    await assert.rejects(
        () =>
            fetchLatestWaWebVersion({
                fetch: fetchStub,
                source: 'wppconnect',
                now: FIXED_NOW
            }),
        /expired/
    )
})

test('fetchLatestWaWebVersion filters by channel and fetchWaWebVersionHistory omits expired', async () => {
    const fetchStub = makeFetchStub(() => new Response(WPPCONNECT_HTML_FIXTURE, { status: 200 }))

    const stable = await fetchLatestWaWebVersion({
        fetch: fetchStub,
        channel: 'stable',
        now: FIXED_NOW
    })
    assert.equal(stable.version, '2.3000.1056400000')
    assert.equal(stable.channel, 'stable')

    const history = await fetchWaWebVersionHistory({ fetch: fetchStub, now: FIXED_NOW })
    assert.equal(history.length, 2)
    assert.ok(history.every((item) => !item.isExpired))
})

test('fetchLatestWaWebVersion falls back from wppconnect.io to versions.json then sw.js', async () => {
    const seenUrls: string[] = []
    const fetchStubJson = makeFetchStub((url) => {
        seenUrls.push(url)
        if (url === WPPCONNECT_VERSIONS_URL) {
            return new Response('unavailable', { status: 503 })
        }
        if (url === WPPCONNECT_JSON_URL) {
            return new Response(
                JSON.stringify({
                    currentVersion: '2.3000.1056600000-alpha',
                    versions: [
                        {
                            version: '2.3000.1056600000-alpha',
                            beta: false,
                            released: '2026-11-28T00:00:00.000Z',
                            expire: '2027-01-28T00:00:00.000Z'
                        }
                    ]
                }),
                { status: 200 }
            )
        }
        return new Response('not expected', { status: 404 })
    })

    const fromJson = await fetchLatestWaWebVersion({ fetch: fetchStubJson, now: FIXED_NOW })
    assert.deepEqual(seenUrls, [WPPCONNECT_VERSIONS_URL, WPPCONNECT_JSON_URL])
    assert.equal(fromJson.version, '2.3000.1056600000')
    assert.equal(fromJson.source, 'wa-version-json')
    assert.equal(fromJson.expiresAt, '2027-01-28T00:00:00.000Z')

    const seenSwUrls: string[] = []
    const fetchStubSw = makeFetchStub((url) => {
        seenSwUrls.push(url)
        if (url === WA_WEB_SW_JS_URL) {
            return new Response('{"client_revision":1056795695,"x":1}', { status: 200 })
        }
        return new Response('down', { status: 502 })
    })

    const fromSw = await fetchLatestWaWebVersion({ fetch: fetchStubSw, now: FIXED_NOW })
    assert.deepEqual(seenSwUrls, [WPPCONNECT_VERSIONS_URL, WPPCONNECT_JSON_URL, WA_WEB_SW_JS_URL])
    assert.equal(fromSw.version, '2.3000.1056795695')
    assert.equal(fromSw.source, 'whatsapp-sw')
})

test('fetchLatestWaWebVersion supports direct whatsapp-sw source and escaped client_revision', async () => {
    let seenUrl = ''
    let seenHeaders: Headers | undefined
    const fetchStub = makeFetchStub((url, init) => {
        seenUrl = url
        seenHeaders = new Headers(init.headers)
        return new Response('var x = "\\"client_revision\\":   42 ,"', { status: 200 })
    })
    const result = await fetchLatestWaWebVersion({
        fetch: fetchStub,
        source: 'whatsapp-sw',
        now: FIXED_NOW
    })
    assert.equal(seenUrl, WA_WEB_SW_JS_URL)
    assert.equal(seenHeaders?.get('sec-fetch-site'), 'none')
    assert.equal(result.version, '2.3000.42')
})

test('fetchLatestWaWebVersion forwards user-agent, headers, dispatcher and ignores http.Agent', async () => {
    let seenHeaders: Headers | undefined
    let seenDispatcher: unknown
    const dispatcher = { dispatch: () => undefined }
    const fetchStub = makeFetchStub((_url, init) => {
        seenHeaders = new Headers(init.headers)
        seenDispatcher = (init as RequestInit & { dispatcher?: unknown }).dispatcher
        return new Response(WPPCONNECT_HTML_FIXTURE, { status: 200 })
    })

    await fetchLatestWaWebVersion({
        fetch: fetchStub,
        userAgent: 'custom-ua/1.0',
        headers: { 'X-Trace': 'abc' },
        proxy: dispatcher,
        now: FIXED_NOW
    })
    assert.equal(seenHeaders?.get('user-agent'), 'custom-ua/1.0')
    assert.equal(seenHeaders?.get('x-trace'), 'abc')
    assert.equal(seenDispatcher, dispatcher)

    const agent = { addRequest: () => undefined } as unknown as WaProxyTransport
    await fetchLatestWaWebVersion({ fetch: fetchStub, proxy: agent, now: FIXED_NOW })
    assert.equal(seenDispatcher, undefined)
})

test('fetchLatestWaWebVersion handles errors, timeouts, and abort signals', async () => {
    await assert.rejects(
        () =>
            fetchLatestWaWebVersion({
                fetch: makeFetchStub(() => new Response('nope', { status: 503 })),
                source: 'wppconnect'
            }),
        /http 503/
    )

    await assert.rejects(
        () =>
            fetchLatestWaWebVersion({
                fetch: makeFetchStub(() => new Response('no revision here', { status: 200 })),
                source: 'whatsapp-sw'
            }),
        /client_revision not found/
    )

    await assert.rejects(
        () =>
            fetchLatestWaWebVersion({
                fetch: makeFetchStub(() => {
                    throw new Error('boom')
                }),
                source: 'whatsapp-sw'
            }),
        /failed to fetch sw\.js: boom/
    )

    await assert.rejects(
        () =>
            fetchLatestWaWebVersion({
                fetch: hangingFetchStub(WPPCONNECT_HTML_FIXTURE),
                source: 'wppconnect',
                timeoutMs: 25
            }),
        /timed out after 25ms/
    )

    const controller = new AbortController()
    const pending = fetchLatestWaWebVersion({
        fetch: hangingFetchStub(WPPCONNECT_HTML_FIXTURE),
        signal: controller.signal
    })
    controller.abort(new Error('user-cancelled'))
    await assert.rejects(pending, /user-cancelled/)
})

const APKPURE_HTML_FIXTURE =
    '<html><head><script type="application/ld+json">{"datePublished":"2026-11-25"}</script></head>' +
    '<body><h2>2.26.46.82</h2><section class="older">2.26.30.11</section></body></html>'

test('fetchLatestWaMobileVersion parses live Android version + validity from APKPure', async () => {
    let seenUrl = ''
    let seenHeaders: Headers | undefined
    const fetchStub = makeFetchStub((url, init) => {
        seenUrl = url
        seenHeaders = new Headers(init.headers)
        return new Response(APKPURE_HTML_FIXTURE, { status: 200 })
    })

    const result = await fetchLatestWaMobileVersion({ fetch: fetchStub, now: FIXED_NOW })

    assert.equal(seenUrl, APKPURE_ANDROID_URL)
    assert.match(seenHeaders?.get('user-agent') ?? '', /Android/)
    assert.equal(result.version, '2.26.46.82')
    assert.deepEqual(result.parts, [2, 26, 46, 82])
    assert.equal(result.releasedAt, '2026-11-25T00:00:00.000Z')
    assert.equal(result.expiresAt, '2027-01-24T00:00:00.000Z')
    assert.equal(result.isExpired, false)
    assert.equal(result.source, 'apkpure')
})

test('fetchLatestWaMobileVersion falls back to Google Play when primary fails or is expired', async () => {
    const seenUrls: string[] = []
    const fetchStub = makeFetchStub((url) => {
        seenUrls.push(url)
        if (url === APKPURE_ANDROID_URL) {
            return new Response(
                '<script>{"datePublished":"2026-06-01"}</script><h2>2.26.22.10</h2>',
                { status: 200 }
            )
        }
        return new Response('<div>2.24.2.76</div><div>2.26.45.76</div><div>2.26.16.72</div>', {
            status: 200
        })
    })

    const result = await fetchLatestWaMobileVersion({ fetch: fetchStub, now: FIXED_NOW })
    assert.deepEqual(seenUrls, [APKPURE_ANDROID_URL, GOOGLE_PLAY_ANDROID_URL])
    assert.equal(result.version, '2.26.45.76')
    assert.equal(result.source, 'google-play')
    assert.equal(result.isExpired, false)
})

test('fetchLatestWaMobileVersion ignores 3-part versions and honors url + versionPattern overrides', async () => {
    const fetchStub3Part = makeFetchStub(
        () => new Response('<h2>2.26.46</h2><h2>2.26.46.82</h2>', { status: 200 })
    )
    const result = await fetchLatestWaMobileVersion({ fetch: fetchStub3Part, now: FIXED_NOW })
    assert.equal(result.version, '2.26.46.82')

    await assert.rejects(
        () =>
            fetchLatestWaMobileVersion({
                fetch: makeFetchStub(() => new Response('<h2>2.26.46</h2>', { status: 200 })),
                source: 'apkpure',
                now: FIXED_NOW
            }),
        /wa-mobile version not found/
    )

    let seenCustomUrl = ''
    const custom = await fetchLatestWaMobileVersion({
        fetch: makeFetchStub((url) => {
            seenCustomUrl = url
            return new Response('current: v2.26.47.4 (build)', { status: 200 })
        }),
        url: 'https://mirror.example/whatsapp',
        versionPattern: /v(2(?:\.\d+){3})/,
        now: FIXED_NOW
    })
    assert.equal(seenCustomUrl, 'https://mirror.example/whatsapp')
    assert.equal(custom.version, '2.26.47.4')
    assert.equal(custom.source, 'custom')
})

test('fetchLatestWaMobileVersion handles headers, proxy, errors, timeouts, and isWaVersionExpired', async () => {
    assert.equal(isWaVersionExpired('2026-10-01T00:00:00.000Z', FIXED_NOW), true)
    assert.equal(isWaVersionExpired('2027-01-01T00:00:00.000Z', FIXED_NOW), false)
    assert.equal(isWaVersionExpired(null, FIXED_NOW), false)

    await assert.rejects(
        () =>
            fetchLatestWaMobileVersion({
                fetch: makeFetchStub(() => new Response('nope', { status: 503 })),
                source: 'apkpure'
            }),
        /http 503/
    )

    await assert.rejects(
        () =>
            fetchLatestWaMobileVersion({
                fetch: hangingFetchStub(APKPURE_HTML_FIXTURE),
                source: 'apkpure',
                timeoutMs: 25
            }),
        /timed out after 25ms/
    )
})
