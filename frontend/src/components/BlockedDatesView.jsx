import React, { useState, useEffect } from 'react'
import { api, toIsoDate } from '../api'
import Calendar from './Calendar'

const normDate = (v) => String(v || '').slice(0, 10)

export default function BlockDatesModal({ blocked = [], onClose, onRefresh }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!onClose) return
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const toggleBlock = async (dayIso) => {
    if (busy) return
    setError('')
    setBusy(true)

    try {
      const fresh = await api('/blocked-dates/')
      const list = fresh.results || fresh
      const existing = list.find((b) => toIsoDate(b.date) === dayIso)

      if (existing) {
        await api(`/blocked-dates/${existing.id}/`, { method: 'DELETE' })
      } else {
        try {
          await api('/blocked-dates/', { method: 'POST', body: { date: dayIso } })
        } catch (postErr) {
          const msg = JSON.stringify(postErr.data || {})
          if (msg.includes('уже существует')) {
            const again = await api('/blocked-dates/')
            const rec = (again.results || again).find((b) => toIsoDate(b.date) === dayIso)
            if (rec) await api(`/blocked-dates/${rec.id}/`, { method: 'DELETE' })
          } else {
            throw postErr
          }
        }
      }

      onRefresh?.()
    } catch (err) {
      setError(err.data?.detail || `Ошибка ${err.status || 'сети'}`)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={() => onClose?.()}
    >
      <main
        onClick={(e) => e.stopPropagation()}
        className="max-h-[92vh] w-full max-w-[760px] overflow-y-auto rounded-xl border border-line bg-surface p-7 shadow-xl animate-rise max-md:p-4"
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-[22px] font-semibold text-ink">Заблокированные даты</h2>
          <button
            type="button"
            aria-label="Закрыть"
            onClick={() => onClose?.()}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-2xl leading-none text-muted transition hover:bg-accent/10 hover:text-accent"
          >
            ×
          </button>
        </div>

        {error && (
          <p className="mb-3 rounded-lg border border-bad/45 bg-bad/10 px-3.5 py-2.5 text-sm text-bad">{error}</p>
        )}

        <p className="mb-3 text-sm text-muted">
          Нажми на дату — она заблокируется и покраснеет. Повторное нажатие снимает блокировку.
        </p>

        <Calendar
          value={null}
          blocked={blocked}
          user={{ is_staff: true }}
          onChange={toggleBlock}
        />
      </main>
    </div>
  )
}
