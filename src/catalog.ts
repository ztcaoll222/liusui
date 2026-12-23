// Keys shared with gacha-calendar-core select the mainland server only.
export interface Game {
  id: string
  name: string
  appId: number
  aliases: string
}

function game(id: string, name: string, appId: number, aliases = ''): Game {
  return { id, name, appId, aliases }
}

export const games: Game[] = [
  game('genshin', '原神', 1467190251, 'ys genshin impact'),
  game('hsr', '崩坏：星穹铁道', 1523037824, '星铁 崩铁 铁道 xqtd sr bhtd'),
  game('zzz', '绝区零', 1606359076, '绝区0 绝绝零 jql'),
  game('bh3', '崩坏3', 1143402987, '崩三 崩坏三'),
  game('bh2', '崩坏学园2', 737651307, '崩二'),
  game('wd', '未定事件簿', 1507310279, '未定 wdsjb'),
  game('planet', '星布谷地', 6776623426, 'xbgd'),
  game('wuwa', '鸣潮', 6450693428, 'mc wuthering waves'),
  game('zspms', '战双帕弥什', 1461695441, '战双 pgr'),
  game('uma-cn', '闪耀！优俊少女', 1544031895, '赛马娘 优俊少女'),
  game('bandori', '少女乐团派对', 1300107673, '梦想协奏曲 bang dream 邦邦'),
  game('yslz', '以闪亮之名', 1552333447, '以闪'),
  game('wxnn', '无限暖暖', 6502622479, '无限暖暖 nikki'),
  game('nikki3', '奇迹暖暖', 958022253, '奇暖 qjnn'),
  game('nikki4', '闪耀暖暖', 1455833480, '闪暖 synn'),
  game('p5x', '女神异闻录：夜幕魅影', 6466264792, 'persona'),
  game('nte', '异环', 6514281568, 'yh'),
  game('tof', '幻塔', 1522617722, 'ht'),
  game('hlr', '时空中的绘旅人', 1467163363, '绘旅人'),
  game('yys', '阴阳师', 895670960, '痒痒鼠'),
  game('pjsk', '初音未来：缤纷舞台', 1554443522, '世界计划 啤酒烧烤'),
  game('ba-cn', '蔚蓝档案', 6447541184, '碧蓝档案 蓝档 blue archive'),
  game('arknights', '明日方舟', 1454663939, '方舟 舟游 mrfz ak'),
  game('endfield', '明日方舟：终末地', 6753859465, '终末地 zmd'),
  game('fgo', '命运-冠位指定', 1108397779, '命运冠位指定 fate grand order'),
  game('promilia', '蓝色星原：旅谣', 6754017631, '蓝原 lsxy'),
  game('hl', '碧蓝航线', 1170457573, 'blhx 舰b'),
  game('czn', '卡厄思梦境', 6751272153, '卡厄斯梦境'),
  game('wuhuamixin', '物华弥新', 6451475797, 'whmx'),
  game('kedr', '雪松', 6739989311),
  game('bjhl', '白荆回廊', 1639079058, '白荆'),
  game('wqmt', '无期迷途', 1562260653, '无期'),
  game('pengpeng', '夜幕之下', 6756337465, 'ymzx'),
  game('cytq', '炽焰天穹', 1640001048, '绯染天空 hbr'),
  game('reso', '雷索纳斯', 6466783172, 'lsns'),
  game('stellasora', '星塔旅人', 6738384520, 'xtlr'),
  game('gf2', '少女前线2：追放', 1590274853, '少前2 少前二 追放'),
  game('r1999', '重返未来：1999', 1611712418, '重返未来 1999 反向 reverse'),
  game('gachaparty', '盲盒派对', 6471235599),
  game('ddlezj', '嘟嘟脸恶作剧', 6683304222, '嘟嘟脸'),
  game('love', '恋与深空', 1618911882, '恋深 lysk'),
  game('light', '光与夜之恋', 1439754823, '光夜 gyyzl'),
  game('beyond', '世界之外', 6474127167, '世外 sjzw'),
  game('producer', '恋与制作人', 1258524226, '恋制 lyzzr'),
  game('yuan', '如鸢', 6526484451, '代号鸢'),
  game('nikke', '胜利女神：新的希望', 6467825646, '妮姬'),
  game('snowbreak', '尘白禁区', 1606311056, '尘白 cbjq'),
  game('aether', '深空之眼', 1507863649, 'skzy'),
  game('silver', '白银之城', 6758292180, 'byzc'),
  game('duet', '二重螺旋', 6470771372, 'eclx'),
  game('cross', '交错战线', 6443983362, 'jczx'),
  game('princess', '公主连结', 1423525213, 'pcr 公主连接 redive'),
  game('ensemble', '偶像梦幻祭2', 1495166402, 'es2'),
  game('epic7', '第七史诗', 1630904325, 'e7'),
  game('silver-blood', '银与绯', 6738990868),
]

export const byId = new Map(games.map(game => [game.id, game]))

// Benchmarks have quotes and watchlist entries, but never enter the game feeds.
export interface Benchmark extends Game {
  baseRank: number
  tag: string
  millions: number
  singleHours: number
  comboHours: number
}

export const DOUYIN_HOURS = [3, 6, 12, 24] as const
export const benchmarks: Benchmark[] = [
  { ...game('douyin', '抖音', 1142110895, 'dy 抖 抖音短视频 守门员'),
    baseRank: 1, tag: '超抖', millions: 38, singleHours: DOUYIN_HOURS[0], comboHours: DOUYIN_HOURS[0] },
  { ...game('tencent-video', '腾讯视频', 458318329, '腾讯视屏 腾讯 txsp txvideo qqvideo 鹅'),
    baseRank: 4, tag: '超腾', millions: 27, singleHours: 2, comboHours: 4 },
  { ...game('netease-music', '网易云音乐', 590338362, '网易云 网易 wyy wyyyy netease music 网抑云'),
    baseRank: 9, tag: '超云', millions: 17, singleHours: 4, comboHours: 8 },
  { ...game('iqiyi', '爱奇艺', 393765873, 'aqy 奇艺 桃'),
    baseRank: 11, tag: '超爱', millions: 13, singleHours: 6, comboHours: 12 },
  { ...game('kugou', '酷狗音乐', 472208016, '酷狗 kg kgyy'),
    baseRank: 12, tag: '超狗', millions: 10, singleHours: 24, comboHours: 24 },
]

export const benchmarkById = new Map(benchmarks.map(app => [app.id, app]))
export const douyin = benchmarkById.get('douyin')!
export const kugou = benchmarkById.get('kugou')!
export const boardEntries = [...benchmarks, ...games]
export const entryById = new Map(boardEntries.map(entry => [entry.id, entry]))
