import React, { useState, useEffect, useCallback } from 'react'
import { api } from '../api'
import Avatar from './Avatar'
import Modal from './Modal'
import UserCardModal from './UserCardModal'
import AdminOrderLogs from './AdminOrderLogs'
import TrashModal from './TrashModal'

const getRoleLabel = (u) => {
  if (u.is_staff) return 'Админ'
  switch (u.role) {
    case 'courier': return 'Курьер'
    case 'seller': return 'Продавец'
    case 'admin': return 'Админ'
    default: return 'Пользователь'
  }
}

const getRoleBadgeClass = (u) => {
  const label = getRoleLabel(u)
  if (label === 'Админ') return 'bg-indigo-50 text-indigo-700 border-indigo-100'
  if (label === 'Продавец') return 'bg-violet-50 text-violet-700 border-violet-100'
  if (label === 'Курьер') return 'bg-emerald-50 text-emerald-700 border-emerald-100'
  return 'bg-slate-50 text-slate-700 border-slate-100'
}

// выполненные: курьер — 🚗, остальные (продавец, админ) — ✓
const getDoneIcon = (u) => (u.role === 'courier' && !u.is_staff ? '🚗' : '✓')

// метки пользователя: кикнут приоритетнее валидации; админам «валидация» не показывается
const getUserStatus = (u) => {
  if (u.kicked_at || u.is_active === false) {
    return { label: 'кикнут', className: 'bg-red-50 text-red-700 border-red-100' }
  }
  if (!u.is_staff && u.is_validated === false) {
    return { label: 'валидация', className: 'bg-amber-50 text-amber-700 border-amber-100' }
  }
  return null
}

export default function TopBar({ user, view, onView, onProfile, onLogout, onOpenOrder, onOpenBlockDates, userDoneCounts = {} }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [users, setUsers] = useState([])
  const [usersErr, setUsersErr] = useState('')
  const [pickedUserId, setPickedUserId] = useState(null)
  const [logsOpen, setLogsOpen] = useState(false)
  const [trashOpen, setTrashOpen] = useState(false)

  // открыть карточку себя — та же модалка, что у всех пользователей
  const openMyCard = () => setPickedUserId(user.id)

  const loadUsers = useCallback(() => {
    setUsersErr('')
    return api('/users/')
      .then((data) => setUsers(Array.isArray(data) ? data : data.results || []))
      .catch((e) => setUsersErr(e.data?.detail || 'Не удалось загрузить список'))
  }, [])

  useEffect(() => {
    if (menuOpen) loadUsers()
  }, [menuOpen, loadUsers])

  const pick = (fn) => () => { setMenuOpen(false); fn() }

  const item = 'h-[46px] w-full justify-start px-3.5 text-left rounded-lg text-ink hover:bg-accent/10 hover:shadow-none hover:translate-y-0'

  return (
    <header className="flex items-center gap-3 bg-gradient-to-br from-violet-600 to-indigo-600 px-7 py-3.5 shadow-md animate-rise">
      <h2 className="text-[22px] font-semibold text-white">Доставка</h2>

      <button
        type="button"
        className="flex h-10 w-10 flex-col items-center justify-center gap-[5px] rounded-lg bg-white/15 transition hover:bg-white/25"
        onClick={() => setMenuOpen(!menuOpen)}
        aria-label="Меню"
        aria-expanded={menuOpen}
      >
        <span className={`block h-0.5 w-[18px] rounded bg-white transition-all duration-150 ${menuOpen ? 'translate-y-[7px] rotate-45' : ''}`} />
        <span className={`block h-0.5 w-[18px] rounded bg-white transition-all duration-150 ${menuOpen ? 'opacity-0' : ''}`} />
        <span className={`block h-0.5 w-[18px] rounded bg-white transition-all duration-150 ${menuOpen ? '-translate-y-[7px] -rotate-45' : ''}`} />
      </button>

      {menuOpen && (
        <Modal onClose={() => setMenuOpen(false)} width={700}>
          <nav className="flex flex-col gap-1 p-3">

            <button type="button" className={`${item} bg-accent/10 font-semibold text-accent`} onClick={pick(() => onView?.())}>
              📦 Заказы
            </button>
            {user.is_staff && (
              <button type="button" className={item} onClick={pick(() => onOpenBlockDates?.())}>
                🚫 Блокировки дат
              </button>
            )}
            {user.is_staff && (
              <button
                type="button"
                className={`${item} ${logsOpen ? 'bg-accent/10 font-semibold text-accent' : ''}`}
                onClick={pick(() => setLogsOpen(true))}
              >
                📋 Журнал действий
              </button>
            )}
            {user.is_staff && (
              <button type="button" className={item} onClick={pick(() => setTrashOpen(true))}>
                🗑 Корзина
              </button>
            )}

            <div className="mx-1 my-2 h-px bg-line" />

            <h4 className="px-3 pb-1.5 pt-1 text-[11px] font-semibold uppercase tracking-wide text-muted">
              Пользователи
            </h4>

            <div className="max-h-72 overflow-y-auto -mx-1 px-1">
              {usersErr && <p className="px-3 pb-2 text-sm text-bad">{usersErr}</p>}
              {!usersErr && users.length === 0 && (
                <p className="px-3 pb-2 text-sm text-muted">Загрузка…</p>
              )}

              {users.map((u) => {
                const isMe = u.id === user.id
                const label = getRoleLabel(u)
                const badgeClass = getRoleBadgeClass(u)
                const doneCount = userDoneCounts[u.id] || 0
                const doneIcon = getDoneIcon(u)
                const status = getUserStatus(u)
                return (
                  <button
                    key={u.id}
                    type="button"
                    className="flex h-[56px] w-full items-center gap-3 justify-start rounded-xl px-3 text-left transition hover:bg-accent/10"
                    onClick={() => setPickedUserId(u.id)}
                  >
                    <Avatar user={u} size={38} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15px] font-medium text-ink">
                        {u.first_name || u.username}
                        {isMe && <span className="ml-1.5 text-xs text-accent">это вы</span>}
                      </span>
                      <div className="mt-1 flex items-center gap-1.5">
                        <span className={`inline-flex px-1.5 py-0.5 rounded text-[10px] font-medium border ${badgeClass}`}>
                          {label}
                        </span>
                        {status && (
                          <span className={`inline-flex px-1.5 py-0.5 rounded text-[10px] font-bold border ${status.className}`}>
                            {status.label}
                          </span>
                        )}
                      </div>
                    </span>
                    {/* выполненные заказы: курьер — 🚗 (выполнил), остальные — ✓ (создал) */}
                    {doneCount > 0 && (
                      <span
                        className="shrink-0 rounded-full border border-emerald-100 bg-emerald-50 px-2 py-1 text-[11px] font-bold tabular-nums text-emerald-700"
                        title={doneIcon === '🚗' ? 'Выполнил заказов' : 'Выполненных заказов'}
                      >
                        {doneIcon} {doneCount}
                      </span>
                    )}
                  </button>
                )
              })}
            </div>

            <div className="mx-1 my-2 h-px bg-line" />

            {/* Мой профиль — та же модалка UserCardModal, что и у остальных */}
            <button type="button" className={item} onClick={pick(openMyCard)}>
              👤 Мой профиль
            </button>
            <button type="button" className={`${item} text-bad hover:bg-bad/10`} onClick={pick(onLogout)}>
              ⏻ Выйти
            </button>
          </nav>
        </Modal>
      )}

      {/* Одна модалка на всё: своя карточка — с кнопками «Редактировать» и «Выйти», чужая — без */}
      {pickedUserId != null && (
        <UserCardModal
          userId={pickedUserId}
          me={user}
          isSelfCard={pickedUserId === user.id}
          onEdit={() => { setPickedUserId(null); onProfile?.() }}
          onLogout={() => { setPickedUserId(null); onLogout?.() }}
          onClose={() => {
            setPickedUserId(null)
            loadUsers()
          }}
        />
      )}

      {/* Корзина заказов — только для админа */}
      {trashOpen && (
        <TrashModal
          onClose={() => setTrashOpen(false)}
          onRestored={() => onView?.()}
        />
      )}

      {/* Журнал действий — только для админа */}
      {logsOpen && (
        <Modal onClose={() => setLogsOpen(false)} width={640}>
          <div className="max-h-[75vh] overflow-y-auto p-2">
            <h3 className="mb-3 px-2 text-lg font-bold text-ink">Журнал действий с заказами</h3>
            <AdminOrderLogs
              autoScrollToFresh
              onOpenOrder={(orderId) => {
                setLogsOpen(false)
                onOpenOrder?.(orderId)
              }}
            />
          </div>
        </Modal>
      )}

      {/* Аватар в шапке тоже открывает свою карточку */}
      <button
        type="button"
        className="ml-auto inline-flex h-auto items-center gap-2.5 rounded-full px-2.5 py-1 transition hover:bg-white/15 hover:shadow-none hover:translate-y-0"
        onClick={openMyCard}
        title="Мой профиль"
      >
        <Avatar user={user} size={34} />
        <div className="flex flex-col items-start">
          <span className="font-medium text-white truncate max-w-[140px]">
            {user.first_name || user.username}
          </span>
          <span className={`text-[11px] truncate max-w-[140px] ${getRoleBadgeClass(user)} inline-block px-1 py-0.5 rounded`}>
            {getRoleLabel(user)}
          </span>
        </div>
      </button>
    </header>
  )
}
