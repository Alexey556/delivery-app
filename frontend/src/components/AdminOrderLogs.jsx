// src/components/AdminOrderLogs.jsx
import { useEffect, useRef, useState } from 'react'
import { api } from '../api'

const ACTION_META = {
  create: { label: 'Создал',  color: 'bg-ok/10 text-ok',       icon: '＋' },
  update: { label: 'Изменил', color: 'bg-accent/10 text-accent', icon: '✎' },
  delete: { label: 'Удалил',  color: 'bg-bad/10 text-bad',       icon: '✕' },
}

export default function AdminOrderLogs({ autoScrollToFresh = false, onOpenOrder }) {
  const [logs, setLogs] = useState(null)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState('')
  const freshRef = useRef(null)
  const freshIdRef = useRef(null)

  const load = () => {
    setError('')
    const url = filter
      ? `/admin-panel/order-logs/?action=${filter}`
      : '/admin-panel/order-logs/'

    api(url)
      .then((data) => {
        const list = Array.isArray(data) ? data : data.results || []
        setLogs(list)
        freshIdRef.current = list[0]?.id ?? null
      })
      .catch(() => setError('Не удалось загрузить журнал'))
  }

  useEffect(load, [filter])

  // прокрутка к свежей записи после загрузки
  useEffect(() => {
    if (autoScrollToFresh && logs?.length) {
      const t = setTimeout(() => {
        freshRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }, 150)
      return () => clearTimeout(t)
    }
  }, [logs, autoScrollToFresh])

  if (error) return <p className="px-2 text-sm text-bad">{error}</p>
  if (!logs) return <p className="px-2 text-sm text-muted">Загружаю…</p>
  if (!logs.length) return <p className="px-2 text-sm text-muted">Действий с заказами ещё не было.</p>

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {[
          { value: '', label: 'Все' },
          { value: 'create', label: 'Создания' },
          { value: 'update', label: 'Изменения' },
          { value: 'delete', label: 'Удаления' },
        ].map((f) => (
          <button
            key={f.value}
            type="button"
            onClick={() => setFilter(f.value)}
            className={`rounded-lg border px-3 py-1.5 text-sm font-medium transition ${
              filter === f.value
                ? 'border-accent bg-accent text-white'
                : 'border-line bg-surface text-ink hover:border-accent/45'
            }`}
          >
            {f.label}
          </button>
        ))}
        <button
          type="button"
          onClick={load}
          className="ml-auto rounded-lg border border-line px-3 py-1.5 text-sm text-muted transition hover:border-accent/45 hover:text-ink"
        >
          ⟳ Обновить
        </button>
      </div>

      <ul className="divide-y divide-line rounded-xl border border-line bg-surface">
        {logs.map((log) => {
          const meta = ACTION_META[log.action] || { label: log.action, color: 'bg-ink/5 text-muted', icon: '•' }
          const isFresh = log.id === freshIdRef.current
          return (
            <li
              key={log.id}
              ref={isFresh ? freshRef : undefined}
              className={`flex items-start gap-3 px-4 py-3 ${
                isFresh ? 'rounded-lg bg-accent/5 ring-1 ring-accent/40' : ''
              }`}
            >
              <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg text-sm ${meta.color}`}>
                {meta.icon}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm text-ink">
                  <span className="font-semibold">{log.user_name}</span>{' '}
                  <span className="text-muted">{log.action_display}</span>{' '}
                  {onOpenOrder && (
                    <button
                      type="button"
                      onClick={() => onOpenOrder(log.order_id)}
                      className="font-medium text-accent underline-offset-2 hover:underline"
                    >
                      заказ #{log.order_id}
                    </button>
                  )}
                  {log.detail && <span className="text-muted"> — {log.detail}</span>}
                </p>
                <p className="mt-0.5 text-xs text-muted">
                  {log.created_at_local}
                  {isFresh && <span className="ml-2 font-medium text-accent">свежая</span>}
                </p>
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
