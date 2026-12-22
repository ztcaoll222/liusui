export const MINUTE = 60_000
export const HOUR = 60 * MINUTE
export const DAY = 24 * HOUR
const OFFSET = 8 * HOUR

// All decisions use Beijing time, including in browsers outside mainland China.
export function dayStart(time: number) {
  return Math.floor((time + OFFSET) / DAY) * DAY - OFFSET
}

export function chinaTime(time: number) {
  return new Date(time + OFFSET).toISOString()
}

export function shortDate(time: number) {
  return chinaTime(time).slice(5, 10).replace('-', '/')
}

export function hm(time: number) {
  return chinaTime(time).slice(11, 16)
}

export function dateTime(time: number) {
  return shortDate(time) + ' ' + hm(time)
}

export function fullDate(time: number) {
  return chinaTime(time).slice(0, 10).replaceAll('-', '.')
}
