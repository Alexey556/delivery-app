import { useState } from 'react'
import Modal from './Modal'
import Calendar from './Calendar'

const BTN =
  'inline-flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-lg border px-4 font-medium transition duration-150 hover:-translate-y-px active:translate-y-px active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-55 disabled:hover:translate-y-0 disabled:hover:shadow-none'

export default function ReschedulePicker({ value, blocked = [], label = 'Перенести', onPick, saving }) {
  const [open, setOpen] = useState(false)

  const handlePick = (iso) => {
    const picked = new Date(iso)
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    if (picked < today) return

    setOpen(false)
    onPick(iso)
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        disabled={saving}
        className={`${BTN} border-line bg-surface shadow-sm hover:border-accent/45 hover:shadow-md`}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="M12 8v8m0-8l-4 4m4-4l4 4" />
        </svg>
        {saving ? 'Сохраняю…' : label}
      </button>

      {open && (
        <Modal onClose={() => setOpen(false)} width={640}>
          <Calendar value={value} blocked={blocked} onChange={handlePick} />
        </Modal>
      )}
    </>
  )
}
