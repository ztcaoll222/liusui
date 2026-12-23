import { test, expect, type Page } from '@playwright/test'
import { benchmarks, boardEntries, games } from '../../src/catalog'
import { DAY, HOUR } from '../../src/time'

const midnight = Date.parse('2032-04-04T00:00:00+08:00')
const at = midnight + 8 * HOUR
const seed = {
  schema: 1, checkedAt: at - HOUR,
  calendarAt: at - HOUR, timelineAt: at - HOUR, versionsAt: at - HOUR, officialAt: at - HOUR,
  events: [
    ...games.map((g, i) => ({ id: g.id, at: at - (i + 2) * DAY, title: '1.2.3', kind: 'version', source: 'apple' })),
    { id: 'hsr', at: at - HOUR, kind: 'version', title: '1.2.4', source: 'apple' },
    { id: 'wuwa', at: at + 4000, kind: 'pool', title: '试验招募', source: 'timeline', url: 'https://mc.kurogames.com/' },
    { id: 'hsr', at: at + 5000, kind: 'pool', title: '试验跃迁', source: 'calendar' },
  ],
}
test.beforeEach(async ({ page }) => {
  await page.route(/https:\/\/(?:pp\.myapp\.com|patchwiki\.biligame\.com|img-tc\.tapimg\.com|is1-ssl\.mzstatic\.com)\//, r => r.abort())
  await page.route(/\/data\.json(\?|$)/, r => r.fulfill({ json: seed }))
})

async function fixture(page: Page) {
  await page.clock.install({ time: at - 5_000 })
  await page.clock.pauseAt(at)
  await page.goto('./', { waitUntil: 'domcontentloaded' })
  await expect(page.locator('.entry').first()).toHaveAttribute('data-game', 'douyin')
  await expect(page.locator('[data-game=hsr]')).toHaveAttribute('data-rank', '2')
  await expect(page.getByText('实时流水（元）')).toBeVisible()
  await expect(page.locator('body')).not.toContainText('置顶')
}

test('live table crosses a card opening, carries a 24-hour streak and applies each drop at the right time', async ({ page }) => {
  await fixture(page)
  const amount = page.locator('.entry .amount').first()
  const before = await amount.innerText()
  await page.clock.fastForward(3000)
  await expect(amount).not.toHaveText(before)
  await page.getByRole('button', { name: '暂停模拟' }).click()
  const paused = await amount.innerText()
  await page.clock.fastForward(15_000)
  expect(await amount.innerText()).toBe(paused)
  await expect(page.locator('.entry').first()).toHaveAttribute('data-game', 'douyin')
  await page.getByRole('button', { name: '继续模拟' }).click()
  await expect(page.locator('[data-game=hsr]')).toHaveAttribute('data-rank', '1')
  await expect(page.locator('[data-game=hsr] .over-tag')).toHaveText('超抖')
  await expect(page.locator('.entry .drop-tag')).toHaveCount(0)
  await expect(page.locator('[data-game=douyin]')).toHaveAttribute('data-rank', '2')
  await expect(page.locator('[data-game=wuwa] .over-tag')).toHaveText('超腾')
  await expect(page.locator('[data-game=hsr] .event-desc')).toContainText('更新 + 换池')
  const amounts = await page.locator('.entry .amount b').allTextContents()
  const values = amounts.map(v => Number(v.replace(/\D/g, '')))
  expect(values).toEqual(values.slice().sort((a, b) => b - a))
  await page.clock.fastForward(16 * HOUR + 10_000)
  await page.getByText('查看更多', { exact: false }).click()
  const hsr = page.locator('[data-game=hsr]')
  await expect(hsr).toHaveAttribute('data-rank', '1')
  await expect(hsr.locator('.over-tag')).toHaveText('超抖')
  await expect(page.locator('[data-game=wuwa]')).toHaveAttribute('data-rank', '23')
  await expect(page.locator('[data-game=wuwa] .rank-diff')).toHaveText('▼10')
  await expect(page.locator('.entry .drop-tag')).toHaveCount(0)
  await expect(page.locator('.dispatch')).toContainText('买量一停，连夜飞榜')
  await hsr.locator('.game').click()
  await expect(page.getByRole('dialog')).toContainText('跨日超抖中')
  await expect(page.getByRole('dialog').locator('.drop-tag')).toHaveCount(0)
  await expect(page.getByRole('dialog')).toContainText('已拿下 24 小时档')
  await page.getByRole('button', { name: '关闭' }).click()
  await page.clock.fastForward(8 * HOUR)
  await expect(hsr).toHaveAttribute('data-rank', '11')
  await expect(hsr.locator('.rank-diff')).toHaveText('▼10')
  await expect(hsr.locator('.over-tag')).toHaveCount(0)
  await expect(page.locator('.entry .drop-tag')).toHaveCount(1)
  await expect(hsr.locator('.drop-tag')).toHaveText('即将飞榜')
  await hsr.locator('.game').click()
  await expect(page.getByRole('dialog').locator('.drop-tag')).toHaveText('即将飞榜')
  await expect(page.getByRole('dialog')).toContainText('昨收第 1，今报第 11')
  await page.getByRole('button', { name: '关闭' }).click()
  await expect(page.locator('[data-game=douyin]')).toHaveAttribute('data-rank', '1')
  await expect(page.locator('body')).not.toContainText('置顶')
})

test('follows survive a reload, search preserves overall rank, and the calendar opens a linked detail', async ({ page }) => {
  await fixture(page)
  await page.getByRole('button', { name: '关注崩坏：星穹铁道', exact: true }).click()
  await page.reload()
  await page.getByRole('button', { name: '我的关注' }).click()
  await expect(page.locator('.entry')).toHaveCount(1)
  await expect(page.locator('.entry')).toContainText('崩坏：星穹铁道')
  await page.getByRole('button', { name: '取消关注崩坏：星穹铁道' }).click()
  await expect(page.locator('.empty')).toBeVisible()
  await page.getByText('去看全部游戏').click()
  await page.getByRole('searchbox').fill('zzZ')
  await expect(page.locator('.entry')).toHaveCount(1)
  await expect(page.locator('.entry')).not.toHaveAttribute('data-rank', '1')
  await page.getByRole('searchbox').fill('xyzz-no-match')
  await page.getByText('清除搜索').click()
  await page.getByRole('button', { name: '更新日历', exact: true }).click()
  await page.getByRole('button', { name: '卡池', exact: true }).click()
  await expect(page.locator('.schedule-line')).toHaveCount(2)
  await page.getByText('试验招募').click()
  const detail = page.getByRole('dialog')
  await expect(detail).toContainText('鸣潮')
  await expect(detail.getByText('二游时间表')).toHaveAttribute('href', 'https://mc.kurogames.com/')
  await detail.getByRole('button', { name: '关闭' }).click()
  await page.getByRole('button', { name: '统计口径' }).click()
  await expect(detail).toContainText('每 10 分钟')
  await page.keyboard.press('Escape')
  await expect(detail).toHaveCount(0)
})

test('the exported report is frozen, loadable and can be saved as an image', async ({ page }) => {
  await page.goto('./')
  await page.getByRole('button', { name: '生成战报' }).click()
  const image = page.getByRole('dialog').getByRole('img')
  await expect(image).toBeVisible()
  expect(await image.evaluate(async el => {
    const img = el as HTMLImageElement
    await img.decode()
    return [img.naturalWidth, img.naturalHeight]
  })).toEqual([1200, 1450])
  const link = page.getByText('保存图片')
  await expect(link).toHaveAttribute('download', /模拟战报-.*\.png$/)
  const blob = await link.evaluate(async el => {
    const data = await (await fetch((el as HTMLAnchorElement).href)).blob()
    return { type: data.type, size: data.size }
  })
  expect(blob.type).toBe('image/png')
  expect(blob.size).toBeGreaterThan(10_000)
})

test('a failed refresh leaves an interactive built-in snapshot, with retry', async ({ page }) => {
  await page.route(/\/data\.json(\?|$)/, r => r.fulfill({ status: 503, body: '' }))
  await page.goto('./')
  await expect(page.locator('.warning')).toContainText('排期连接中断')
  await expect(page.locator('.entry')).toHaveCount(15)
  await page.route(/\/data\.json(\?|$)/, r => r.fulfill({ json: { ...seed, checkedAt: Date.now() + HOUR } }))
  await page.getByText('重新检查').click()
  await expect(page.locator('.warning')).toHaveCount(0)
  await page.getByText('查看更多', { exact: false }).click()
  await page.getByText('查看更多', { exact: false }).click()
  await page.getByText('查看更多', { exact: false }).click()
  await expect(page.locator('.entry')).toHaveCount(boardEntries.length)
})

test('no viewport overflow or overlapping cells at common and breakpoint widths', async ({ page }) => {
  await page.goto('./')
  await page.getByText('查看更多', { exact: false }).click()
  await page.getByText('查看更多', { exact: false }).click()
  await page.getByText('查看更多', { exact: false }).click()
  await page.evaluate(() => document.fonts.ready)
  for (const width of [320, 360, 375, 390, 430, 600, 601, 700, 736, 800, 940, 941, 1024, 1061, 1160, 1161, 1280, 1440]) {
    await page.setViewportSize({ width, height: 844 })
    const problems = await page.evaluate(() => {
      const bad = []
      const win = document.documentElement
      if (win.scrollWidth > win.clientWidth + 1) bad.push('doc')
      for (const row of document.querySelectorAll('.entry')) {
        const name = row.querySelector('.game strong')!.getBoundingClientRect()
        const amount = row.querySelector('.amount b')!.getBoundingClientRect()
        const star = row.querySelector('.star')!.getBoundingClientRect()
        if (amount.left < name.right - 1 || amount.right > star.left + 1)
          bad.push(row.getAttribute('data-game'))
      }
      return bad
    })
    expect(problems, String(width)).toEqual([])
  }
})

test('empty day duty and a new leader show no premature badge alongside the joke feed', async ({ page }) => {
  const firstEvent = { id: 'arknights', at: at + 7_000, kind: 'pool', title: '限时寻访', source: 'calendar' }
  const untilNoon = { ...seed, events: [...seed.events.filter(e => e.at < midnight), firstEvent] }
  await page.route(/\/data\.json(\?|$)/, r => r.fulfill({ json: untilNoon }))
  await page.clock.install({ time: at - 5_000 })
  await page.clock.pauseAt(at)
  await page.goto('./')
  await expect(page.locator('.dispatch')).toContainText('轮流值班')
  for (const app of benchmarks)
    await expect(page.locator('[data-game="' + app.id + '"]')).toHaveAttribute('data-rank', String(app.baseRank))
  const leaders = page.locator('[data-rank="2"], [data-rank="3"], [data-rank="5"], [data-rank="6"]')
  const keys = await leaders.evaluateAll(els => els.map(el => el.getAttribute('data-game')))
  expect(keys.sort()).toEqual(['genshin', 'hsr', 'wuwa', 'zzz'])
  await expect(page.locator('.drop-tag')).toHaveCount(0)
  await expect(page.locator('.hero')).not.toContainText('纯属虚构')
  await expect(page.locator('.hero')).toContainText('假面愚者做账，阿哈对账。对不上就对了。')
  await expect(page.locator('.dispatch h2')).toHaveText('酒馆快讯')
  await page.clock.fastForward(9_000)
  await expect(page.locator('.entry').first()).toHaveAttribute('data-game', 'arknights')
  await expect(page.locator('.entry .drop-tag')).toHaveCount(0)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole('button', { name: '展开酒馆快讯' }).click()
  const dialog = page.getByRole('dialog')
  const firstBatch = await dialog.locator('ol').innerText()
  await dialog.getByRole('button', { name: '换一批' }).click()
  expect(await dialog.locator('ol').innerText()).not.toBe(firstBatch)
  await dialog.locator('li p button').first().click()
  await expect(dialog).toHaveAccessibleName('游戏详情')
  await dialog.getByRole('button', { name: '关闭' }).click()
  await page.locator('.entry').first().locator('.game').click()
  await expect(dialog).not.toContainText('即将飞榜')
  await expect(dialog).not.toContainText('置顶')
})

test('the clock first checks Kugou, only publishes a confirmed loss and retires it at midnight', async ({ page }) => {
  const time = at + 6 * DAY
  const events = [
    { id: 'wuwa', at: time + 4_000, kind: 'pool', title: '活动唤取', source: 'calendar' },
    { id: 'wuwa', at: time + 8_000, kind: 'version', title: '4.0', source: 'apple' },
  ]
  await page.route(/\/data\.json(\?|$)/, r => r.fulfill({ json: { ...seed, checkedAt: time, events } }))
  await page.clock.install({ time: time - 5_000 })
  await page.clock.pauseAt(time)
  await page.goto('./')
  const row = page.locator('[data-game=wuwa]')
  const news = page.locator('.dispatch')
  await expect(news).toContainText('轮流值班')
  await expect(news).not.toContainText('kg 拉了')
  await page.clock.fastForward(6_000)
  await expect(row).toHaveAttribute('data-rank', '13')
  await expect(page.locator('[data-game=kugou]')).toHaveAttribute('data-rank', '12')
  await expect(news).toContainText('kg 拉了')
  await expect(news).toContainText('酷狗')
  await page.clock.fastForward(6_000)
  await expect(row.locator('.event-desc')).toContainText('更新 + 换池')
  await expect(row.locator('.over-tag')).toHaveCount(0)
  await expect(page.locator('[data-game=douyin]')).toHaveAttribute('data-rank', '1')
  await row.locator('.game').click()
  await expect(page.getByRole('dialog')).toContainText('本轮未超过酷狗音乐')
  await page.getByRole('button', { name: '关闭' }).click()
  await page.clock.fastForward(16 * HOUR)
  await page.getByText('查看更多', { exact: false }).click()
  await expect(row).toHaveAttribute('data-rank', '23')
  await expect(row.locator('.rank-diff')).toHaveText('▼10')
  await expect(news).not.toContainText('kg 拉了')
})

test('benchmark watchlists persist and the two detail views agree on active leads at phone width', async ({ page }) => {
  await fixture(page)
  await page.setViewportSize({ width: 320, height: 720 })
  const dialog = page.getByRole('dialog')
  const close = page.getByRole('button', { name: '关闭' })
  const search = page.getByRole('searchbox')
  await page.clock.fastForward(10_000)
  await expect(page.locator('.dispatch')).not.toContainText('kg 拉了')
  await page.locator('[data-game=hsr] .game').click()
  await expect(dialog.locator('tbody tr')).toHaveCount(5)
  await expect(dialog).toContainText('不足 1 分钟')
  await expect(dialog.locator('tbody tr').last()).toContainText('酷狗音乐')
  const amount = await dialog.locator('tbody tr').last().locator('td').last().textContent()
  expect(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true)
  await close.click()
  await search.fill('酷狗')
  await expect(page.locator('.entry')).toHaveCount(1)
  await page.getByRole('button', { name: '关注酷狗音乐', exact: true }).click()
  await page.reload()
  await page.getByRole('button', { name: '我的关注' }).click()
  await expect(page.locator('[data-game=kugou]')).toHaveCount(1)
  await page.locator('[data-game=kugou] .game').click()
  await expect(dialog).toHaveAccessibleName('应用详情')
  await expect(dialog).not.toContainText('版本与卡池')
  await expect(dialog).toContainText('崩坏：星穹铁道')
  await expect(dialog).toContainText(amount!)
  await expect(dialog).toContainText('鸣潮')
  await close.click()
  await page.getByRole('button', { name: '统计口径' }).click()
  await expect(dialog.locator('.thresholds tbody tr')).toHaveCount(5)
  await expect(dialog).not.toContainText('kg 拉了')
  await expect(dialog).not.toContainText('鸣潮特别条款')
  expect(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true)
  await close.click()
  await page.getByRole('button', { name: '更新日历', exact: true }).click()
  await search.fill('酷狗')
  await expect(page.getByText('暂无匹配的排期')).toBeVisible()
})
