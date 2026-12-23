import { createEngine, type Options } from 'gacha-calendar-core'
import { calendarPools, poolIds } from './sources.ts'
import { stellaNews, stellaPools } from './stella.ts'

const hosts = new Set([
  'wiki.biligame.com', 'api-takumi-static.mihoyo.com', 'act-api-takumi-static.mihoyo.com',
  'www.benghuai.com', 'bbs-api.miyoushe.com', 'aki-gm-resources-back.aki-game.com',
  'api.biligame.com', 'infinitynikki.nuanpaper.com', 'nikki4.papegames.cn',
  'media-cdn-zspms.kurogame.com', 'p5x.wanmei.com', 'yh.wanmei.com', 'ht.wanmei.com',
  'hlr.163.com', 'yys.163.com', 'raw.githubusercontent.com', 'bluearchive-cn.com',
  'prts.wiki', 'api.fz.wiki', 'fz.wiki', 'fgo.wiki', 'api-grp.manjuu.com', 'www.taptap.cn',
  'l1-all-plat-server.manjuu.com', 'le3-prod-bili-gs-fever.bilibiligame.net',
  'wqmt.aisnogames.com', 'stellasora.yostar.cn', 'gf2-web-preregister-api.sunborngame.com',
  'notice.sl916.com', 'promilia.wiki', 'ak.hypergryph.com', 'sekai-world.github.io',
])

async function fetchRaw(input: string, options: Options = {}) {
  const direct = input.replace('https://gh-proxy.com/https://raw.githubusercontent.com/',
    'https://raw.githubusercontent.com/')
  const u = new URL(direct)
  if (u.protocol !== 'https:' || u.port || u.username || u.password || !hosts.has(u.hostname)) {
    throw Error('排期数据源未列入白名单')
  }
  const { body, headers, referer, signal } = options
  const requestHeaders = new Headers(headers)
  if (referer) requestHeaders.set('Referer', referer)
  requestHeaders.set('User-Agent', 'Liusui/1.0 (+https://github.com/ztcaoll222/liusui)')
  const request = await fetch(u, {
    headers: requestHeaders, method: body ? 'POST' : 'GET', body, redirect: 'error',
    signal: AbortSignal.any([AbortSignal.timeout(14_000), ...(signal ? [signal] : [])]),
  })
  return request
}

export async function readCalendar(now: number) {
  const config = new Map<string, unknown>()
  const engine = createEngine({
    storage: {
      async get(key) { return config.get(key) },
      async set(key, value) { config.set(key, value) },
    },
    transport: {
      fetchRaw,
      async fetchViaProxy(input, options) {
        const result = await fetchRaw(input, options)
        if (!result.ok) throw Error('排期 HTTP ' + result.status)
        return result.text()
      },
    },
  })
  const catalog = await engine.listGames()
  config.set('shown', [...poolIds])
  config.set('hidden', catalog.filter(g => !poolIds.has(g.id) || !g.source || g.id === 'stellasora').map(g => g.id))
  const stella = fetchRaw(stellaNews).then(r => r.json()).then(j => stellaPools(j.data.rows, now))
    .catch(() => {
      console.warn('星塔旅人官方公告暂不可用')
      return []
    })
  const { games } = await engine.refresh()
  const dates = [...calendarPools(games, now), ...await stella]
  const count = new Set(dates.map(e => e.id)).size
  console.log('游戏公告和 Wiki 当期可用排期', count, '/', catalog.filter(g => poolIds.has(g.id) && g.source).length)
  if (!dates.length) throw Error('全部卡池公告不可用')
  return dates
}
