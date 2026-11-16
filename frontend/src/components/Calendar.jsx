import React, { useState, useEffect, useRef } from 'react'
import CountDot from './CountDot'

const MONTH_NAMES = [
  'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
  'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь',
]
const WEEKDAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']

const pad = (n) => String(n).padStart(2, '0')
const iso = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`

// безопасный разбор ISO-даты: пустое или кривое значение не даёт NaN
const parseIso = (value, now) => {
  const [y, m] = String(value || '').split('-').map(Number)
  const okY = Number.isInteger(y) && y > 1900 && y < 2200
  const okM = Number.isInteger(m) && m >= 1 && m <= 12
  return okY && okM ? { y, m } : { y: now.getFullYear(), m: now.getMonth() + 1 }
}

export default function Calendar({ value, blocked = [], user, orderCounts = {}, onChange }) {
  const now = new Date()
  const todayIso = iso(now.getFullYear(), now.getMonth() + 1, now.getDate())
  const isAdmin = !!user?.is_staff

  const [cursor, setCursor] = useState(() => parseIso(value, now))

  // синхронизация: если снаружи выбрали дату из другого месяца — перемотать
  useEffect(() => {
    const next = parseIso(value, now)
    setCursor((cur) => (cur.y === next.y && cur.m === next.m ? cur : next))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value])

  const canGoBack = isAdmin
  const shiftMonth = (delta) => {
    if (delta < 0 && !canGoBack) return
    setCursor(({ y, m }) => {
      if (!Number.isInteger(y) || !Number.isInteger(m)) {
        return { y: now.getFullYear(), m: now.getMonth() + 1 }
      }
      const d = new Date(y, m - 1 + delta, 1)
      return { y: d.getFullYear(), m: d.getMonth() + 1 }
    })
  }

  // --- смахивание для перелистывания месяцев ---
  const touchStartRef = useRef(null)
  const SWIPE_THRESHOLD = 50 // минимальная длина жеста, px

  const handleTouchStart = (e) => {
    const t = e.touches[0]
    touchStartRef.current = { x: t.clientX, y: t.clientY }
  }

  const handleTouchEnd = (e) => {
    const start = touchStartRef.current
    touchStartRef.current = null
    if (!start) return
    const t = e.changedTouches[0]
    const dx = t.clientX - start.x
    const dy = t.clientY - start.y
    // жест должен быть горизонтальным: |dx| заметно больше |dy|, иначе это скролл страницы
    if (Math.abs(dx) < SWIPE_THRESHOLD || Math.abs(dx) < Math.abs(dy) * 1.5) return
    shiftMonth(dx < 0 ? 1 : -1) // влево — следующий месяц, вправо — предыдущий
  }
  // ---------------------------------------------

  const blockedSet = new Set(blocked.map((b) => b.date))

  // сетка месяца: начало — понедельник
  const firstDow = (new Date(cursor.y, cursor.m - 1, 1).getDay() + 6) % 7
  const daysInMonth = new Date(cursor.y, cursor.m, 0).getDate()
  const cells = []
  for (let i = 0; i < firstDow; i++) cells.push(null)
  for (let d = 1; d <= daysInMonth; d++) cells.push(d)
  while (cells.length % 7 !== 0) cells.push(null)

  return (
    <div
      className="w-full max-w-[720px] touch-pan-y rounded-xl border border-line bg-surface px-6 py-6 shadow-sm select-none"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* шапка месяца */}
      <div className="mb-4 flex items-center justify-between">
        <button
          type="button"
          onClick={() => shiftMonth(-1)}
          disabled={!canGoBack}
          title={canGoBack ? 'Прошлый месяц' : 'Прошлые месяцы — только для админа'}
          className={`h-10 w-10 rounded-lg text-2xl leading-none transition ${
            canGoBack
              ? 'text-ink hover:bg-accent/10 hover:text-accent active:scale-95'
              : 'cursor-not-allowed text-muted/40'
          }`}
        >
          ‹
        </button>

        <span className="text-lg font-semibold text-ink">
          {MONTH_NAMES[cursor.m - 1] || '—'} {cursor.y || ''}
        </span>

        <button
          type="button"
          onClick={() => shiftMonth(1)}
          className="h-10 w-10 rounded-lg text-2xl leading-none text-ink transition hover:bg-accent/10 hover:text-accent active:scale-95"
        >
          ›
        </button>
      </div>

      {/* дни недели */}
      <div className="mb-1.5 grid grid-cols-7 gap-1.5">
        {WEEKDAYS.map((w) => (
          <div key={w} className="py-1 text-center text-sm font-medium text-muted">
            {w}
          </div>
        ))}
      </div>

      {/* сетка дней */}
      <div className="grid grid-cols-7 gap-1.5">
        {cells.map((d, i) => {
          if (d === null) return <div key={`empty-${i}`} />

          const dayIso = iso(cursor.y, cursor.m, d)
          const isPast =
            new Date(cursor.y, cursor.m - 1, d) <
            new Date(now.getFullYear(), now.getMonth(), now.getDate())
          const isSelected = dayIso === value
          const isToday = dayIso === todayIso
          const isBlocked = blockedSet.has(dayIso)
          const disabled = isPast && !isAdmin

          let cls = 'h-12 relative overflow-hidden rounded-lg text-[15px] font-semibold transition '
          if (isSelected) {
            cls += 'bg-accent text-white shadow-[0_4px_12px_-4px_rgb(24_24_27/0.35)] '
          } else if (isBlocked) {
            cls += 'border border-bad/45 bg-bad/10 text-bad '
          } else if (isToday) {
            cls += 'border border-accent/60 text-accent '
          } else {
            cls += 'bg-page text-ink '
          }
          if (!isSelected && !disabled) cls += 'hover:border-accent/45 hover:bg-accent/10 '
          if (disabled) cls += 'cursor-not-allowed opacity-40 '
          if (!disabled) cls += 'active:scale-95 '

          return (
            <button
              key={dayIso}
              type="button"
              disabled={disabled}
              onClick={() => !disabled && onChange(dayIso)}
              title={
                isBlocked
                  ? 'Дата заблокирована'
                  : disabled
                  ? 'Прошедшие дни — только для админа'
                  : undefined
              }
              className={cls}
            >
              <CountDot n={orderCounts[dayIso] || 0} />
              {d}
            </button>
          )
        })}
      </div>

      {!isAdmin && (
        <p className="mt-4 text-center text-xs text-muted">
          Прошлые дни доступны для просмотра только администратору
        </p>
      )}
    </div>
  )
}
