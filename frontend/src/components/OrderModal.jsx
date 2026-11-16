import React, { useState, useEffect, useCallback } from 'react'
import { api } from '../api'
import Modal from './Modal'
import ReschedulePicker from './ReschedulePicker'

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

const BTN =
  'inline-flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-lg border px-4 font-medium transition duration-150 hover:-translate-y-px active:translate-y-px active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-55 disabled:hover:translate-y-0 disabled:hover:shadow-none'

export default function OrderModal({ id, user, blocked = [], onClose, onChanged }) {
  const [order, setOrder] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(() => {
    return api(`/orders/${id}/`)
      .then((o) => setOrder(o))
      .catch((e) => setError(e.data?.detail || 'Не удалось загрузить заказ'))
  }, [id])

  useEffect(() => { load() }, [load])

  const showErr = (err) => {
    setError(
      err.data?.suggested_date
        ? `Дата заблокирована. Ближайшая свободная: ${err.data.suggested_date}`
        : err.data?.detail || JSON.stringify(err.data)
    )
  }

  const patch = async (body) => {
    setBusy(true)
    try {
      await api(`/orders/${id}/`, { method: 'PATCH', body })
      setError('')
      await load()
      onChanged()
    } catch (err) {
      showErr(err)
    } finally {
      setBusy(false)
    }
  }

  const del = async () => {
    setBusy(true)
    try {
      await api(`/orders/${id}/`, { method: 'DELETE' })
      onChanged()
      onClose()
    } catch (err) {
      setError(err.data?.detail || 'Не удалось удалить заказ')
      setBusy(false)
    }
  }

  // страховка: ничего не рендерим, пока нет заказа и пользователя
  if (!id || !user) return null

  const canEdit = user.role === 'courier' || user.is_staff
  const isOwner = order?.created_by?.id === user.id || order?.created_by === user.id

  return (
    <Modal onClose={onClose} width={520}>
      {!order ? (
        <div className="p-6 text-sm text-muted">{error || 'Загрузка…'}</div>
      ) : (
        <div className="relative p-6 pb-5">
          <button
            type="button"
            className="absolute right-3.5 top-3.5 grid h-[34px] w-[34px] place-items-center rounded-full text-muted transition hover:rotate-90 hover:bg-bad/10 hover:text-bad hover:shadow-none"
            onClick={onClose}
          >
            ✕
          </button>

          <h3 className="text-[19px] font-semibold text-ink">Заказ #{order.id}</h3>
          {error && (
            <p className="mt-3 rounded-lg border border-bad/45 bg-bad/10 px-3.5 py-2.5 text-sm text-bad animate-shake">
              {error}
            </p>
          )}

          <dl className="mb-4 mt-3.5 grid grid-cols-[150px_1fr] gap-x-3.5 gap-y-2 max-sm:grid-cols-1">
            <dt className="pt-0.5 text-sm text-muted">Дата доставки</dt>
            <dd className="font-medium text-ink tabular-nums">{order.delivery_date}</dd>

            <dt className="pt-0.5 text-sm text-muted">Телефон</dt>
            <dd>
              {order.phone ? (
                <a href={`tel:${order.phone}`} className="font-medium text-accent underline-offset-2 hover:underline">
                  {order.phone}
                </a>) : (
                  <span className="text-sm text-muted">скрыт</span>
                )}
            </dd>

            <dt className="pt-0.5 text-sm text-muted">Телефон продавца</dt>
            <dd>
              {order.created_by?.phone ? (
                <a
                  href={`tel:${order.created_by.phone}`}
                  className="font-medium text-accent underline-offset-2 hover:underline"
                >
                  {order.created_by.phone}
                </a>
              ) : (
                <span className="text-muted">—</span>
              )}
            </dd>

            <dt className="pt-0.5 text-sm text-muted">Продавец</dt>
            <dd className="text-ink">{order.created_by?.first_name || order.created_by?.username || '—'}</dd>

            <dt className="pt-0.5 text-sm text-muted">Адрес</dt>
            <dd className="break-words text-ink">{order.address}</dd>

            <dt className="pt-0.5 text-sm text-muted">Комментарий</dt>
            <dd className="break-words text-ink">{order.comment || '—'}</dd>

            <dt className="pt-0.5 text-sm text-muted">Фото</dt>
            <dd>
              {order.photo ? (
                <a href={order.photo} target="_blank" rel="noopener noreferrer">
                  <img
                    src={order.photo}
                    alt="Фото заказа"
                    className="w-full max-h-64 rounded-lg border border-line object-cover"
                    onError={(e) => (e.currentTarget.style.display = 'none')}
                  />
                </a>
              ) : (
                <div className="flex h-40 w-full items-center justify-center rounded-lg bg-muted/15 text-muted">
                  Нет фото
                </div>
              )}
            </dd>

            <dt className="pt-0.5 text-sm text-muted">Статус</dt>
            <dd className="text-ink">
              {order.completed ? (
                <span className="rounded-md bg-emerald-600/10 px-2 py-0.5 text-sm font-medium text-ok">
                  Выполнен{order.completed_at ? ` ${order.completed_at}` : ''}
                </span>
              ) : (
                <span className="rounded-md bg-accent/10 px-2 py-0.5 text-sm font-medium text-accent">
                  Не выполнен
                </span>
              )}
            </dd>

            {order.rescheduled_at && (
              <>
                <dt className="pt-0.5 text-sm text-muted">Перенесён</dt>
                <dd className="text-ink tabular-nums">{order.rescheduled_at}</dd>
              </>
            )}
          </dl>

          <div className="flex flex-col gap-2.5">
            {canEdit && !order.completed && (
              <div className="flex justify-center">
                <ReschedulePicker
                  value={order.delivery_date}
                  blocked={blocked}
                  saving={busy}
                  onPick={(ds) => { if (DATE_RE.test(ds)) patch({ delivery_date: ds }) }}
                />
              </div>
            )}

            {canEdit && !order.completed && (
              <button
                className={`${BTN} border-transparent bg-gradient-to-br from-violet-600 to-indigo-600 font-semibold text-white hover:shadow-[0_6px_18px_-4px_rgb(109_40_217/0.5)]`}
                disabled={busy}
                onClick={() => patch({ completed: true })}
              >
                Отметить выполненным
              </button>
            )}

            {(user.is_staff || isOwner) && !order.completed && (
              <button
                className={`${BTN} border-bad/45 bg-transparent text-bad hover:border-bad hover:bg-bad hover:text-white`}
                disabled={busy}
                onClick={del}
              >
                Удалить
              </button>
            )}
          </div>
        </div>
      )}
    </Modal>
  )
}
