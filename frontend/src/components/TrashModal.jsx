import { useEffect, useState } from 'react'
import { api } from '../api'
import Modal from './Modal'

const BTN =
  'inline-flex h-9 items-center justify-center whitespace-nowrap rounded-lg border px-3.5 text-sm font-medium transition hover:-translate-y-px disabled:cursor-not-allowed disabled:opacity-55'

export default function TrashModal({ onClose, onRestored }) {
  const [items, setItems] = useState(null)
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState(null)

  const load = () => {
    api('/orders/trash/')
      .then((data) => setItems(Array.isArray(data) ? data : data.results || []))
      .catch((e) => setError(e.data?.detail || 'Не удалось загрузить корзину'))
  }

  useEffect(() => { load() }, [])

  const act = async (id, action, okText) => {
    setBusyId(id)
    setError('')
    try {
      await api(`/orders/${id}/${action}/`, { method: 'POST' })
      if (action === 'restore') onRestored?.()
      load()
    } catch (e) {
      setError(e.data?.detail || okText)
    } finally {
      setBusyId(null)
    }
  }

  return (
    <Modal onClose={onClose} width={560}>
      <div className="p-4">
        <h3 className="mb-3 px-1 text-lg font-bold text-ink">Корзина заказов</h3>

        {error && <p className="mb-2 px-1 text-sm text-bad">{error}</p>}
        {items === null && <p className="px-1 text-sm text-muted">Загрузка…</p>}
        {Array.isArray(items) && items.length === 0 && (
          <p className="px-1 py-4 text-sm text-muted">Корзина пуста</p>
        )}

        {Array.isArray(items) && items.map((o) => (
          <div
            key={o.id}
            className="mb-2 flex items-center gap-3 rounded-xl border border-line px-3.5 py-3"
          >
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-ink">
                #{o.id} — {o.title || o.description || 'Заказ'}
              </p>
              <p className="mt-0.5 text-xs text-muted">
                удалён {o.deleted_at ? new Date(o.deleted_at).toLocaleString('ru-RU') : '—'}
              </p>
            </div>
            <button
              type="button"
              className={`${BTN} border-emerald-200 bg-emerald-50 text-emerald-700 hover:border-emerald-300`}
              disabled={busyId === o.id}
              onClick={() => act(o.id, 'restore', 'Не удалось восстановить')}
            >
              Восстановить
            </button>
            <button
              type="button"
              className={`${BTN} border-bad/40 bg-bad/10 text-bad hover:border-bad hover:bg-bad/20`}
              disabled={busyId === o.id}
              onClick={() => {
                if (window.confirm('Удалить заказ навсегда? Восстановить будет нельзя.')) {
                  act(o.id, 'purge', 'Не удалось удалить')
                }
              }}
            >
              Удалить навсегда
            </button>
          </div>
        ))}
      </div>
    </Modal>
  )
}
