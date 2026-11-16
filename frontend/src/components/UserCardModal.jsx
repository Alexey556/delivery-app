import { useEffect, useState } from 'react'
import { api } from '../api'
import Avatar from './Avatar'
import Modal from './Modal'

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

const BTN =
  'inline-flex h-10 w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg border px-4 font-medium transition duration-150 hover:-translate-y-px active:translate-y-px active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-55'

export default function UserCardModal({ userId, me, onClose, isSelfCard = false, onEdit, onLogout }) {
  const [u, setU] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    api(`/users/${userId}/`).then(setU).catch((e) => setError(e.data?.detail || 'Не удалось загрузить'))
  }, [userId])

  if (error || !u) {
    return (
      <Modal onClose={onClose} width={440}>
        <div className="p-6 text-sm text-muted">{error || 'Загрузка…'}</div>
      </Modal>
    )
  }

  const kicked = u.kicked_at || u.is_active === false
  const pending = u.is_validated === false
  const meKicked = me && (me.kicked_at || me.is_active === false)
  const isMe = u.id === me.id
  const canBlock = me?.is_staff && !isMe

  const toggleBlock = async () => {
    setBusy(true)
    setError('')
    try {
      await api(`/users/${u.id}/${kicked ? 'unblock' : 'kick'}/`, { method: 'POST' })
      const fresh = await api(`/users/${u.id}/`)
      setU(fresh)
    } catch (e) {
      setError(e.data?.detail || 'Не удалось изменить доступ')
    } finally {
      setBusy(false)
    }
  }

  const confirmUser = async () => {
    setBusy(true)
    setError('')
    try {
      await api(`/users/${u.id}/validate/`, { method: 'POST' })
      const fresh = await api(`/users/${u.id}/`)
      setU(fresh)
    } catch (e) {
      setError(e.data?.detail || 'Не удалось подтвердить пользователя')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal onClose={onClose} width={440}>
      <div className="relative p-6">
        <button
          type="button"
          className="absolute right-3.5 top-3.5 grid h-[34px] w-[34px] place-items-center rounded-full text-muted transition hover:rotate-90 hover:bg-bad/10 hover:text-bad hover:shadow-none"
          onClick={onClose}
        >
          ✕
        </button>

        <div className="mb-4 flex items-center gap-3.5">
          <Avatar user={u} size={56} />
          <div>
            <h3 className="text-[19px] font-semibold text-ink">
              {u.first_name || u.username}
              {isMe && <span className="ml-1.5 text-xs font-medium text-accent">это вы</span>}
            </h3>
            <span className="text-sm text-muted">
              {getRoleLabel(u)}
              {kicked && (
                <span className="ml-1.5 rounded-md border border-bad/40 bg-bad/10 px-1.5 py-0.5 text-xs font-semibold text-bad">
                  кикнут
                </span>
              )}
              {!kicked && pending && (
                <span className="ml-1.5 rounded-md border border-amber-300 bg-amber-50 px-1.5 py-0.5 text-xs font-semibold text-amber-700">
                  валидация
                </span>
              )}
            </span>
          </div>
        </div>

        <dl className="grid grid-cols-[110px_1fr] gap-x-3.5 gap-y-2">
          <dt className="pt-0.5 text-sm text-muted">Телефон</dt>
          <dd>
            {meKicked ? (
              <span className="text-sm text-muted">недоступен</span>
            ) : u.phone ? (
              <a
                className="inline-flex h-9 items-center rounded-lg px-3 font-medium text-accent underline-offset-2 transition hover:underline"
                href={`tel:${u.phone}`}
              >
                {u.phone}
              </a>
            ) : (
              <span className="text-sm text-muted">не указан</span>
            )}
          </dd>
          <dt className="pt-0.5 text-sm text-muted">Логин</dt>
          <dd className="font-medium text-ink">{u.username}</dd>
        </dl>

        {canBlock && !kicked && pending && (
          <button
            type="button"
            className={`${BTN} mt-5 border-amber-300 bg-amber-50 text-amber-700 hover:border-amber-400`}
            disabled={busy}
            onClick={confirmUser}
          >
            {busy ? 'Применяю…' : 'Подтвердить'}
          </button>
        )}

        {canBlock && (
          <button
            type="button"
            className={`${BTN} ${pending ? 'mt-2.5' : 'mt-5'} ${
              kicked
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:border-emerald-300'
                : 'border-bad/40 bg-bad/10 text-bad hover:border-bad hover:bg-bad/20'
            }`}
            disabled={busy}
            onClick={toggleBlock}
          >
            {busy ? 'Применяю…' : kicked ? 'Разблокировать' : 'Заблокировать'}
          </button>
        )}

        {/* Кнопки «Редактировать» и «Выйти» — только на своей карточке */}
        {isSelfCard && (
          <div className="mt-5 flex gap-2.5">
            <button
              type="button"
              className={`${BTN} border-transparent bg-accent text-white hover:bg-accent/85`}
              onClick={onEdit}
            >
              Редактировать
            </button>
            <button
              type="button"
              className={`${BTN} border-bad/40 bg-bad/10 text-bad hover:border-bad hover:bg-bad/20`}
              onClick={onLogout}
            >
              Выйти
            </button>
          </div>
        )}
      </div>
    </Modal>
  )
}
