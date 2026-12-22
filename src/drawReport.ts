import type { Row } from './board'
import { money, reason, signed } from './board'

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
  text('水麦数据    /    ' + date + '   北京时间', 53, 65, 26, violet, 700)
  c.font = '900 74px Title, "Microsoft YaHei", sans-serif'
  c.fillStyle = ink
  c.fillText('二游流水榜', 49, 158)
  c.save()
  c.translate(458, 109)
  c.rotate(-0.09)
  c.strokeStyle = '#d93961'
  c.lineWidth = 4
  c.strokeRect(0, 0, 155, 54)
  text('纯属虚构', 13, 39, 32, '#d93961', 900)
  c.restore()
  c.fillStyle = 'white'
  c.beginPath()
  c.roundRect(25, 238, 1150, 1045, 28)
  c.fill()
  text('排名', 60, 300, 24, gray)
  text('游戏', 171, 300, 24, gray)
  text('模拟流水（元）', 917, 300, 24, gray, 600, true)
  text('1h 涨跌', 1122, 300, 24, gray, 600, true)
  for (const r of rows) {
    const y = 329 + (r.rank - 1) * 93
    c.fillStyle = r.pinned ? '#f5f2ff' : '#ffffff'
    c.fillRect(27, y, 1146, 92)
    c.fillStyle = '#eeedf5'
    c.fillRect(53, y, 1090, 2)
    text('#' + r.rank, 58, y + 60, 36, r.rank <= 3 ? violet : gray, 700)
    text(r.game.name, 170, y + 58, 34, ink, 700, false, r.pinned ? 310 : 454)
    if (r.pinned) text(reason(r) + '置顶', 620, y + 55, 22, violet, 600, true, 134)
    text('¥' + money(r.amount), 920, y + 60, 40, ink, 700, true)
    text(signed(r.percent), 1122, y + 57, 29, r.percent >= 0 ? '#d93457' : '#068266', 600, true, 161)
  }
  text('本榜只统计流水，不核实有没有人付钱。', 47, 1346, 32, ink, 700)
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
