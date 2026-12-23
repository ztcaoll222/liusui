// Package only the built site and the mirror runtime. Never traverse the workspace.
import { cp, mkdir, readFile, writeFile } from 'node:fs/promises'
import { resolve, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const dir = fileURLToPath(new URL('../', import.meta.url))
const target = process.argv[2]
if (!target || !/^[a-zA-Z0-9-]{1,64}$/.test(target)) throw Error('Usage: node deploy/package.mjs RELEASE_ID')
const root = resolve(dir, '.cache', 'releases')
const folder = join(root, target)
await mkdir(root, { recursive: true })
await mkdir(folder)
const files = [
  'compose.yaml', 'package.json', 'deploy/Caddyfile', 'deploy/liusui.caddyfile',
  'deploy/mirror.ts', 'deploy/replica.ts', 'scripts/sources.ts', 'src/types.ts', 'src/time.ts', 'src/catalog.ts',
  'scripts/refresh.ts', 'scripts/calendar.ts', 'scripts/announcements.ts', 'scripts/stella.ts',
  'node_modules/gacha-calendar-core/core.mjs', 'node_modules/gacha-calendar-core/package.json',
  'dist/index.html', 'dist/assets', 'dist/data.json', 'dist/whale.png', 'dist/tide.png',
  'dist/social.png', 'dist/third-party.txt',
]
for (const name of files) await cp(join(dir, name), join(folder, name), { recursive: true, dereference: true })
const index = join(folder, 'dist/index.html')
const html = await readFile(index, 'utf8')
await writeFile(index, html.replace('https://ztcaoll222.github.io/liusui/social.png',
  'https://liusui.ztcaoll222.cn/social.png'))
console.log(folder)
