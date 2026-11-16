// src/utils/dates.js
const MONTHS_GEN = [
  'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
  'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря',
]
const WEEKDAYS = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб']

// '2026-11-14' -> '14.11.2026'
export const formatDate = (iso) => {
  if (!iso) return ''
  const [y, m, d] = iso.split('-')
  return `${d}.${m}.${y}`
}

// '2026-11-14' -> '14 ноября 2026'
export const formatDateLong = (iso) => {
  if (!iso) return ''
  const [y, m, d] = iso.split('-')
  return `${Number(d)} ${MONTHS_GEN[Number(m) - 1]} ${y}`
}

// '2026-11-14' -> 'сб, 14 ноя'
export const formatDateShort = (iso) => {
  if (!iso) return ''
  const [y, m, d] = iso.split('-')
  const wd = WEEKDAYS[new Date(+y, m - 1, +d).getDay()]
  return `${wd}, ${Number(d)} ${MONTHS_GEN[Number(m) - 1].slice(0, 3)}`
}
