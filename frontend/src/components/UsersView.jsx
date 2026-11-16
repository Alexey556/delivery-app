// components/UsersView.jsx
import React, { useState, useEffect } from 'react'
import { api, roleLabel } from '../api'

const BTN = 'inline-flex h-9 items-center justify-center whitespace-nowrap rounded-lg border px-3.5 text-sm font-medium transition duration-150 hover:-translate-y-px active:translate-y-px active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-55'

export default function UsersView({ onRefresh }) {
  const [users, setUsers] = useState([])
  const [error, setError] = useState('')

  const load = () => api('/users/').then((d) => setUsers(d.results || d)).catch(() => setError('Ошибка загрузки'))
  useEffect(() => { load() }, [])

  const approve = async (u) => {
    try { await api(`/users/${u.id}/`, { method: 'PATCH', body: { is_active: true } }); load(); onRefresh() }
    catch (err) { setError(JSON.stringify(err.data)) }
  }
  const kick = async (u) => {
    try { await api(`/users/${u.id}/kick/`, { method: 'POST' }); load(); onRefresh() }
    catch (err) { setError(JSON.stringify(err.data)) }
  }

  return (
    <main className="flex w-full flex-col items-center gap-5 p-7 max-md:p-4 max-md:gap-4 animate-rise">
      <h2 className="text-[22px] font-semibold text-ink">Пользователи</h2>

      {error && (
        <p className="w-full max-w-[720px] rounded-lg border border-bad/45 bg-bad/10 px-3.5 py-2.5 text-sm text-bad animate-shake">
          {error}
        </p>
      )}

      <ul className="w-full max-w-[720px] rounded-xl border border-line bg-surface p-2.5 shadow-sm">
        {users.length === 0 && (
          <li className="px-2 py-4 text-center italic text-muted">Пользователей нет</li>
        )}
        {users.map((u) => (
          <li
            key={u.id}
            className={[
              'mb-1.5 flex items-center gap-3 rounded-lg border px-3 py-2.5 transition last:mb-0',
              u.is_active
                ? 'border-transparent bg-page hover:border-accent/45 hover:bg-accent/10'
                : 'border-amber-400/45 bg-amber-400/10',
            ].join(' ')}
          >
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <b className="font-semibold text-ink">{u.first_name || u.username}</b>
                <span className="text-sm text-body">· {roleLabel(u)}</span>
                {!u.is_active && (
                  <span className="rounded-md border border-amber-400/45 bg-amber-400/15 px-1.5 py-0.5 text-xs font-semibold text-amber-600">
                    ждёт одобрения
                  </span>
                )}
                {u.is_active && u.kicked_at != null && (
                  <span className="rounded-md border border-bad/40 bg-bad/10 px-1.5 py-0.5 text-xs font-semibold text-bad">
                    кикнут
                  </span>
                )}
                {u.is_staff && (
                  <span className="rounded-md border border-line bg-surface px-1.5 py-0.5 text-xs font-semibold text-muted">
                    админ
                  </span>
                )}
              </div>
              <small className="text-xs text-muted">
                {u.phone}
                {u.branch && ` · ${u.branch}`}
                {!u.branch && u.works_today && ' · работает сегодня'}
              </small>
            </div>

            {!u.is_active && (
              <button
                className={`${BTN} border-transparent bg-emerald-600 font-semibold text-white hover:shadow-[0_6px_18px_-4px_rgb(5_150_105/0.5)]`}
                onClick={() => approve(u)}
              >
                Одобрить
              </button>
            )}
            {u.is_active && !u.is_staff && u.kicked_at == null && (
              <button
                className={`${BTN} border-bad/45 bg-transparent text-bad hover:border-bad hover:bg-bad hover:text-white`}
                onClick={() => kick(u)}
              >
                Кик
              </button>
            )}
          </li>
        ))}
      </ul>
    </main>
  )
}
