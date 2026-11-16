import React, { useState, useEffect } from 'react'
import { api } from '../api'
import Calendar from './Calendar'
import { formatDate } from '../utils/dates'

export default function CreateOrderModal({ user, onClose, onCreated }) {
  const [form, setForm] = useState({
    address: '',
    phone: '',
    delivery_date: '', // ISO: 2026-11-16
    comment: '',
  })
  const [photo, setPhoto] = useState(null)
  const [photoPreview, setPhotoPreview] = useState('')
  const [blocked, setBlocked] = useState([])
  const [calendarOpen, setCalendarOpen] = useState(false) // календарь поверх всего

  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const isValid = !!form.address && !!form.phone && !!form.delivery_date

  // блокировки для календаря
  useEffect(() => {
    let alive = true
    api('/blocked-dates/')
      .then((d) => { if (alive) setBlocked(d.results || d) })
      .catch(() => {})
    return () => { alive = false }
  }, [])

  // Esc закрывает календарь (когда он открыт), иначе — модалку
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        if (calendarOpen) setCalendarOpen(false)
        else onClose?.()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [calendarOpen, onClose])

  const handleChange = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }))
    setError('')
  }

  const handlePhoto = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setError('Можно приложить только изображение')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Файл больше 5 МБ')
      return
    }
    setError('')
    setPhoto(file)
    setPhotoPreview(URL.createObjectURL(file))
  }

  const clearPhoto = () => {
    if (photoPreview) URL.revokeObjectURL(photoPreview)
    setPhoto(null)
    setPhotoPreview('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!isValid) return

    setLoading(true)
    setError('')
    try {
      let res
      if (photo) {
        const fd = new FormData()
        fd.append('address', form.address)
        fd.append('phone', form.phone)
        fd.append('delivery_date', form.delivery_date)
        if (form.comment) fd.append('comment', form.comment)
        fd.append('photo', photo)
        res = await api('/orders/', { method: 'POST', body: fd, isForm: true })
      } else {
        res = await api('/orders/', { method: 'POST', body: form })
      }
      onCreated?.(res)
      onClose()
    } catch (err) {
      const detail = err.data?.detail
      const nonField = err.data?.non_field_errors?.[0]
      const fieldErrors = Object.entries(err.data || {}).filter(
        ([k, v]) => k !== 'detail' && k !== 'non_field_errors'
      )

      let msg = ''
      if (detail) msg = detail
      else if (nonField) msg = nonField
      else if (fieldErrors.length) {
        msg = fieldErrors.map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`).join('; ')
      } else {
        msg = 'Ошибка при создании заказа'
      }
      setError(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
      <form
        onSubmit={handleSubmit}
        className="max-h-[92vh] w-full max-w-[560px] overflow-y-auto rounded-xl bg-surface p-6 shadow-xl border border-line animate-rise"
      >
        <h3 className="text-[20px] font-bold text-ink mb-5">Новый заказ</h3>

        {error && (
          <div className="mb-4 rounded-lg border border-bad/45 bg-bad/10 px-3.5 py-2.5 text-sm text-bad animate-shake">
            {error}
          </div>
        )}

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-ink mb-1">Адрес доставки</label>
            <input
              type="text"
              required
              value={form.address}
              onChange={(e) => handleChange('address', e.target.value)}
              placeholder="Улица, дом, квартира…"
              className="w-full rounded-lg border border-line bg-page px-3 py-2 text-sm focus:border-accent/50 focus:ring-1 focus:ring-accent transition disabled:opacity-40 disabled:cursor-not-allowed"
              disabled={loading}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-ink mb-1">Телефон клиента</label>
            <input
              type="tel"
              required
              value={form.phone}
              onChange={(e) => handleChange('phone', e.target.value)}
              placeholder="+7 (999) 000-00-00"
              className="w-full rounded-lg border border-line bg-page px-3 py-2 text-sm focus:border-accent/50 focus:ring-1 focus:ring-accent transition disabled:opacity-40 disabled:cursor-not-allowed"
              disabled={loading}
            />
          </div>

          {/* Дата доставки: клик открывает календарь поверх всего */}
          <div>
            <label className="block text-sm font-medium text-ink mb-1">Дата доставки</label>
            <button
              type="button"
              onClick={() => setCalendarOpen(true)}
              className={[
                'flex w-full items-center justify-between rounded-lg border border-line bg-page px-7 py-4 text-sm transition',
                form.delivery_date ? 'text-ink' : 'text-muted',
                'hover:border-accent/50',
              ].join(' ')}
            >
              <span>{form.delivery_date ? formatDate(form.delivery_date) : 'Выберите дату'}</span>
              <span className="text-muted">▾</span>
            </button>
          </div>

          <div>
            <label className="block text-sm font-medium text-ink mb-1">Фото (опционально)</label>
            {photoPreview ? (
              <div className="flex items-center gap-3 rounded-lg border border-line bg-page p-2">
                <img src={photoPreview} alt="Вложение" className="h-16 w-16 rounded-md object-cover" />
                <span className="flex-1 truncate text-sm text-ink">{photo?.name}</span>
                <button
                  type="button"
                  onClick={clearPhoto}
                  className="rounded-md px-2 py-1 text-xs font-medium text-bad transition hover:bg-bad/10"
                >
                  Убрать
                </button>
              </div>
            ) : (
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-line bg-page px-3 py-3 text-sm text-muted transition hover:border-accent/50 hover:text-accent">
                <input type="file" accept="image/*" className="hidden" onChange={handlePhoto} disabled={loading} />
                + Прикрепить фото
              </label>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-ink mb-1">Комментарий (опционально)</label>
            <textarea
              rows={3}
              value={form.comment}
              onChange={(e) => handleChange('comment', e.target.value)}
              placeholder="Подъезд, этаж, код домофона…"
              className="w-full rounded-lg border border-line bg-page px-3 py-2 text-sm resize-none focus:border-accent/50 focus:ring-1 focus:ring-accent transition disabled:opacity-40 disabled:cursor-not-allowed"
              disabled={loading}
            />
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="flex-1 rounded-lg px-4 py-2.5 text-sm font-medium text-muted border border-line hover:bg-page transition disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Отмена
          </button>

          <button
            type="submit"
            disabled={!isValid || loading}
            className={[
              'flex-1 rounded-lg px-4 py-2.5 text-sm font-semibold transition disabled:opacity-40 disabled:cursor-not-allowed',
              !isValid
                ? 'bg-ink/10 text-muted'
                : 'bg-ink text-white hover:bg-accent hover:-translate-y-0.5 active:translate-y-px active:scale-[0.98]',
            ].join(' ')}
          >
            {loading ? 'Создание…' : 'Создать заказ'}
          </button>
        </div>
      </form>

      {/* Календарь: отдельный слой поверх всего, по центру */}
      {calendarOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 backdrop-blur-sm"
          onClick={() => setCalendarOpen(false)} // клик мимо календаря закрывает
        >
          <div
            className="w-[min(92vw,760px)] animate-rise"
            onClick={(e) => e.stopPropagation()} // клики внутри не закрывают
          >
            <Calendar
              value={form.delivery_date}
              blocked={blocked}
              user={user}
              onChange={(d) => {
                handleChange('delivery_date', d)
                setCalendarOpen(false) // выбрали — календарь закрылся
              }}
            />
          </div>
        </div>
      )}
    </div>
  )
}
