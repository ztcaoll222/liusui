import type { Row } from './board'
import { money, signed } from './board'

function paint(canvas: HTMLCanvasElement, rows: Row[], date: string, sky: HTMLImageElement) {
  canvas.width = 1200
  canvas.height = 1450
  const c = canvas.getContext('2d')
  if (!c) throw Error()
  c.imageSmoothingEnabled = false
  c.fillStyle = '#f2f1ff'
  c.fillRect(0, 0, canvas.width, canvas.height)
  c.drawImage(sky, 0, 0, 1200, 216)
  const violet = '#6543dc'
  const ink = '#232044'
  const gray = '#666581'
  const text = (value: string, x: number, y: number, size: number, color: string, weight = 600, right = false, max = 1110) => {
    c.fillStyle = color
    c.font = weight + ' ' + size + 'px Saira, "PingFang SC", "Microsoft YaHei", sans-serif'
    c.textAlign = right ? 'right' : 'left'
    c.fillText(value, x, y, max)
  }
  text('水麦数据    /    假面愚者 · 酒馆战报', 53, 62, 28, violet, 700)
  c.font = '900 74px Title, "Microsoft YaHei", sans-serif'
  c.fillStyle = ink
  c.fillText('二游流水榜', 49, 149)
  text(date + '   北京时间', 54, 193, 25, gray, 600)
  c.fillStyle = 'white'
  c.beginPath()
  c.roundRect(25, 238, 1150, 1045, 28)
  c.fill()
  text('排名', 60, 300, 24, gray)
  text('应用', 171, 300, 24, gray)
  text('昨收排名', 604, 300, 24, gray, 600, true)
  text('实时流水（元）', 917, 300, 24, gray, 600, true)
  text('1h 涨跌', 1122, 300, 24, gray, 600, true)
  for (const r of rows) {
    const y = 329 + (r.rank - 1) * 93
    c.fillStyle = '#ffffff'
    c.fillRect(27, y, 1146, 92)
    c.fillStyle = '#eeedf5'
    c.fillRect(53, y, 1090, 2)
    text('#' + r.rank, 58, y + 60, 36, r.rank <= 3 ? violet : gray, 700)
    const tag = r.passes[0]?.app.tag
    text(r.game.name, 170, y + (tag || r.aboutToDrop ? 43 : 58), 34, ink, 700, false, 323)
    if (tag) text(tag, 171, y + 74, 22, '#bb2853', 600)
    if (r.aboutToDrop) text('即将飞榜', tag ? 232 : 171, y + 74, 22, '#ae4f14', 600)
    text('#' + r.closingRank, 596, y + 58, 30, gray, 550, true)
    text('¥' + money(r.amount), 920, y + 60, 40, ink, 700, true)
    text(signed(r.percent), 1122, y + 57, 29, r.percent >= 0 ? '#d93457' : '#068266', 600, true, 161)
  }
  text('假面愚者做账，阿哈对账。对不上就对了。', 47, 1346, 32, ink, 700)
  text('所有流水、走势和涨跌均为虚构，不代表实际收入。', 49, 1400, 24, gray)
  text(location.host + location.pathname, 1149, 1399, 25, violet, 600, true, 480)
}

export async function drawReport(rows: Row[], date: string) {
  const img = new Image()
  img.src = new URL('./tide.png', location.href).href
  await Promise.all([img.decode(), document.fonts.ready])
  const canvas = document.createElement('canvas')
  paint(canvas, rows, date, img)
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(b => b ? resolve(b) : reject(Error('PNG')), 'image/png'))
}
