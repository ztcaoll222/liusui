// Run with pnpm dev listening on localhost. No game images are included in link previews.
import { chromium } from '@playwright/test'
import { writeFile } from 'node:fs/promises'

const browser = await chromium.launch()
try {
  const page = await browser.newPage()
  await page.route(/^https:/, route => route.abort())
  await page.goto(process.argv[2] || 'http://localhost:5173/')
  await page.waitForSelector('h1')
  const png = await page.evaluate(async () => {
    const load = async path => {
      const image = new Image()
      image.src = path
      await image.decode()
      return image
    }
    const [sky, logo] = await Promise.all([load('./tide.png'), load('./whale.png'), document.fonts.ready])
    const canvas = document.createElement('canvas')
    canvas.width = 1200
    canvas.height = 630
    const c = canvas.getContext('2d')
    c.imageSmoothingEnabled = false
    const bg = c.createLinearGradient(0, 0, 0, 630)
    bg.addColorStop(0, '#efedff')
    bg.addColorStop(1, '#e6e5ff')
    c.fillStyle = bg
    c.fillRect(0,0,1200,630)
    c.drawImage(sky, -395, 180, 1800, 450)
    const v = c.createLinearGradient(0,180,0,275)
    v.addColorStop(0, '#edebff')
    v.addColorStop(1, '#edebff00')
    c.fillStyle = v
    c.fillRect(0,180,1200,95)
    const h = c.createLinearGradient(0,0,700,0)
    h.addColorStop(0, '#eceaff')
    h.addColorStop(0.44, '#eceaff')
    h.addColorStop(1, '#eceaff00')
    c.fillStyle = h
    c.fillRect(0,0,700,630)
    c.drawImage(logo,68,67,69,60)
    c.font = '900 38px Title'
    c.fillStyle = '#292451'
    c.fillText('水麦数据',152,111)
    c.save()
    c.transform(1,0,-.07,1,0,0)
    c.font = '900 112px Title'
    c.fillText('二游流水榜',79,314)
    c.restore()
    c.fillStyle = '#42357b'
    c.font = '600 39px "Microsoft YaHei", "PingFang SC", sans-serif'
    c.fillText('本榜只统计流水，',70,414)
    c.fillText('不核实有没有人付钱。',70,478)
    c.translate(765,85)
    c.rotate(-.11)
    c.lineWidth = 6
    c.strokeStyle = c.fillStyle = '#da345e'
    c.strokeRect(0,0,278,98)
    c.lineWidth = 2
    c.strokeRect(8,8,262,82)
    c.font = '900 55px Title'
    c.fillText('纯属虚构',28,69)
    return canvas.toDataURL('image/png').split(',')[1]
  })
  await writeFile(new URL('../public/social.png', import.meta.url), Buffer.from(png, 'base64'))
} finally {
  await browser.close()
}
