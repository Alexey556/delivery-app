// components/LogsView.jsx
import React, { useState, useEffect } from 'react'
import { api } from '../api'

const ACTION_LABEL = { create: 'Создание', update: 'Изменение', delete: 'Удаление' }
const ACTION_CLASS = {
  create: 'border-emerald-600/40 bg-emerald-600/10 text-ok',
  update: 'border-accent/40 bg-accent/10 text-accent',
  delete: 'border-bad/40 bg-bad/10 text-bad',
}

export default function LogsView() {
  const [logs, setLogs] = useState([])

  useEffect(() => {
    api('/logs/').then((d) => setLogs(d.results || d)).catch(() => {})
  }, [])

  return (
    <main className="flex w-full flex-col items-center gap-5 p-7 max-md:p-4 max-md:gap-4 animate-rise">
      <h2 className="text-[22px] font-semibold text-ink">Логи действий</h2>

      <ul className="w-full max-w-[720px] rounded-xl border border-line bg-surface p-2.5 shadow-sm">
        {logs.length === 0 && (
          <li className="px-2 py-4 text-center italic text-muted">Записей пока нет</li>
        )}
        {logs.map((l, i) => (
          <li
            key={l.id ?? i}
            className="mb-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg border border-transparent bg-page px-3 py-2.5 transition last:mb-0 hover:border-accent/45 hover:bg-accent/10"
          >
            <span className="font-medium text-ink">{l.user || '—'}</span>
            <span className={`rounded-md border px-2 py-0.5 text-xs font-semibold ${ACTION_CLASS[l.action] || 'border-line bg-surface text-muted'}`}>
              {ACTION_LABEL[l.action] || l.action}
            </span>
            <span className="text-body">{l.model || l.object}</span>
            {l.object_id != null && <span className="text-muted tabular-nums">#{l.object_id}</span>}
            <small className="ml-auto text-xs text-muted">
              {l.timestamp || l.created_at ? new Date(l.timestamp || l.created_at).toLocaleString('ru-RU') : ''}
            </small>
          </li>
        ))}
      </ul>
    </main>
  )
}
