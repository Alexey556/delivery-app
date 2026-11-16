import React, { useState, useEffect, useRef, useLayoutEffect } from 'react'
import { api } from '../api'
import OrderModal from './OrderModal'
import { formatDate, formatDateLong } from '../utils/dates'


const getLocalToday = () => {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export default function OrderList({ date: initialDate, user, refresh, onRefresh, showAll, onShowAll, focusOrderId = null, onClearFocus, ordersVersion = 0 }) {
  const date = initialDate || getLocalToday()

  const [orders, setOrders] = useState([])
  const [openId, setOpenId] = useState(null)
  const [loadingList, setLoadingList] = useState(true)
  const [error, setError] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const focusRef = useRef(null)

  // FLIP: позиции строк + id последнего отмеченного заказа для вспышки
  const listRef = useRef(null)
  const positionsRef = useRef(new Map())
  const lastToggledRef = useRef(null)

  const isAdmin = !!user.is_staff

  useEffect(() => {
    let alive = true
    setLoadingList(true)
    const qs = showAll ? '' : `?delivery_date=${date}`
    api(`/orders/${qs}`)
      .then((d) => { if (alive) setOrders(d.results || d) })
      .catch(() => { if (alive) setError('Не удалось загрузить заказы') })
      .finally(() => { if (alive) setLoadingList(false) })
    return () => { alive = false }
  }, [date, refresh, showAll, ordersVersion])   // ← перечитывать список после создания заказа

  useEffect(() => {
    if (focusOrderId && !showAll) onShowAll(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusOrderId])

  useEffect(() => {
    if (focusOrderId && focusRef.current) {
      const t = setTimeout(() => {
        focusRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' })
      }, 150)
      return () => clearTimeout(t)
    }
  }, [focusOrderId, orders, showAll])

  // оптимистичное обновление: цвет и позиция меняются сразу, запрос — в фоне
  const toggleDone = async (order) => {
    if (user.role !== 'courier' && !user.is_staff) return

    lastToggledRef.current = order.id // эта строка вспыхнет при сползании

    setOrders((prev) =>
      prev.map((o) => (o.id === order.id ? { ...o, completed: !order.completed } : o))
    )

    try {
      await api(`/orders/${order.id}/`, {
        method: 'PATCH',
        body: { completed: !order.completed },
      })
      onRefresh?.()
    } catch (err) {
      setOrders((prev) =>
        prev.map((o) => (o.id === order.id ? { ...o, completed: order.completed } : o))
      )
      setError(err.data?.detail || 'Не удалось обновить статус')
    }
  }

  const visible = isAdmin
    ? orders.filter((o) =>
        statusFilter === 'all' ? true :
        statusFilter === 'done' ? o.completed : !o.completed
      )
    : orders

  const sorted = [...visible].sort((a, b) =>
    (a.completed ? 1 : 0) - (b.completed ? 1 : 0) ||
    String(b.delivery_date || '').localeCompare(String(a.delivery_date || ''))
  )


  // FLIP: строки плавно сползают со старых позиций на новые
  useLayoutEffect(() => {
    const list = listRef.current
    if (!list) return

    // если в системе включено «уменьшить движение» — анимации нет по уважительной причине
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const newPositions = new Map()
    for (const el of list.children) {
      newPositions.set(String(el.dataset.id), el.getBoundingClientRect().top)
    }

    if (!reduced) {
      for (const [id, oldTop] of positionsRef.current) {
        const newTop = newPositions.get(id)
        if (newTop == null) continue
        const distance = Math.abs(oldTop - newTop)
        if (distance < 1) continue

        const el = list.querySelector(`[data-id="${id}"]`)
        if (!el) continue

        // длинные перегоны — дольше, короткие — быстрее
        const duration = Math.min(260 + distance * 1.8, 700)

        el.animate(
          [
            { transform: `translateY(${oldTop - newTop}px) scale(1)`, opacity: 1 },
            { transform: 'translateY(0) scale(1)', opacity: 1 },
          ],
          { duration, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
        )

        // вспышка только у строки, которую только что отметили
        if (String(id) === String(lastToggledRef.current)) {
          el.animate(
            [
              { boxShadow: '0 0 0 0 rgb(63 63 70 / 0)', backgroundColor: 'rgb(63 63 70 / 0.14)' },
              { boxShadow: '0 0 0 4px rgb(63 63 70 / 0.08)', backgroundColor: 'rgb(63 63 70 / 0.06)', offset: 0.6 },
              { boxShadow: '0 0 0 0 rgb(63 63 70 / 0)', backgroundColor: 'rgb(0 0 0 / 0)' },
            ],
            { duration: 900, easing: 'ease-out' }
          )
        }
      }
    }

    positionsRef.current = newPositions
    lastToggledRef.current = null
  }, [sorted])

  return (
    <section
      className={[
        'flex w-full max-w-[720px] flex-col rounded-xl border border-line bg-surface px-[22px] py-5 shadow-sm',
        showAll ? 'min-h-[calc(100vh-120px)]' : '',
      ].join(' ')}
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-[22px] font-semibold text-ink">
          {showAll ? 'Все заказы' : `Заказы на ${formatDateLong(date)}`}
        </h2>

        {isAdmin && (
          <div className="flex gap-1 rounded-lg bg-page p-1">
            {[['all', 'Все'], ['pending', 'Не выполненные'], ['done', 'Выполненные']].map(([key, label]) => (
              <button
                key={key}
                onClick={() => setStatusFilter(key)}
                className={`rounded-md px-2.5 py-1 text-[13px] font-medium transition ${
                  statusFilter === key
                    ? 'bg-accent text-white shadow-sm'
                    : 'text-muted hover:text-accent'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        )}

        <button
          className="rounded-lg px-3 py-1.5 font-medium text-accent transition hover:bg-accent/10"
          onClick={() => {
            if (focusOrderId) onClearFocus?.()
            onShowAll(!showAll)
          }}
        >
          {showAll ? 'Показать сегодня' : 'Показать все'}
        </button>
      </div>

      <div className={showAll ? 'flex flex-1 flex-col overflow-y-auto pr-1 pb-24' : ''}>
        {error && (
          <p className="mb-2 rounded-lg border border-bad/45 bg-bad/10 px-3.5 py-2.5 text-sm text-bad">{error}</p>
        )}
        {loadingList && <p className="py-7 text-center italic text-muted">Загрузка…</p>}
        {sorted.length === 0 && !loadingList && (
          <p className="py-7 text-center italic text-muted">
            {statusFilter !== 'all' && isAdmin ? 'Нет заказов с таким статусом' : 'Заказов нет'}
          </p>
        )}

        <ul ref={listRef}>
          {sorted.map((o) => {
            const isFocused = focusOrderId === o.id
            return (
              <li
                key={o.id}
                data-id={o.id}
                ref={isFocused ? focusRef : undefined}
                className={[
                  'mb-1.5 flex cursor-pointer items-center gap-3.5 rounded-lg border px-3 py-3 transition-colors duration-300',
                  o.completed
                    ? 'border-transparent bg-page/60 text-muted'
                    : 'border-transparent bg-page hover:border-accent/45 hover:bg-accent/10',
                  isFocused && 'ring-1 ring-accent bg-accent/10',
                ].filter(Boolean).join(' ')}
                onClick={() => {
                  if (isFocused) onClearFocus?.()
                  setOpenId(o.id)
                }}
              >
                <label onClick={(e) => e.stopPropagation()}>
                  <input
                    type="checkbox"
                    checked={!!o.completed}
                    disabled={user.role !== 'courier' && !user.is_staff}
                    onChange={() => toggleDone(o)}
                    className="h-[18px] w-[18px] cursor-pointer accent-[#3f3f46] transition disabled:cursor-default disabled:opacity-40"
                  />
                </label>
                <span className="min-w-[92px] font-mono text-[13.5px] font-semibold tabular-nums text-accent">{formatDate(o.delivery_date)}</span>
                {o.phone ? (
                  <a
                    className="whitespace-nowrap font-medium text-accent underline-offset-2 hover:underline"
                    href={`tel:${o.phone}`}
                    onClick={(e) => e.stopPropagation()}
                  >
                    {o.phone}
                  </a>
                ) : (
                  <span className="whitespace-nowrap text-sm text-muted">скрыт</span>
                )}
                <span className={`flex-1 truncate ${o.completed ? 'line-through decoration-muted/60' : ''}`}>
                  {o.address}
                </span>
              </li>
            )
          })}
        </ul>
      </div>

      {openId !== null && (
        <OrderModal
          id={openId}
          user={user}
          onClose={() => setOpenId(null)}
          onChanged={onRefresh}
        />
      )}
    </section>
  )
}
