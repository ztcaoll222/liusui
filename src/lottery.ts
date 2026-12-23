import { DOUYIN_HOURS } from './catalog.ts'
import { HOUR } from './time.ts'

export const SINGLE_CHANCE = 0.25
export const WUWA_MISS_CHANCE = 0.20
export const FIRST_RENEWAL = 0.80

// Every visitor sees the same result for the same event, including on reload.
export function fraction(key: string) {
  let x = 2166136261
  for (let i = 0; i < key.length; i++) x = Math.imul(x ^ key.charCodeAt(i), 16777619)
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d)
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b)
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296
}

// The first three hours are already won. Only resolve a renewal when the
// current tier expires. Reducing the odds and rolling against them are independent.
export function douyinEnd(id: string, since: number, now: number) {
  let until = since + DOUYIN_HOURS[0] * HOUR
  let chance = FIRST_RENEWAL
  for (let i = 1; i < DOUYIN_HOURS.length && now >= until; i++) {
    const key = 'renew/' + id + '/' + since + '/' + DOUYIN_HOURS[i]
    if (i > 1) chance -= chance * fraction(key + '/reduction')
    if (fraction(key + '/roll') >= chance) break
    until = since + DOUYIN_HOURS[i] * HOUR
  }
  return until
}
