import Modal from './Modal'

const ITEM = 'h-[46px] w-full justify-start px-3.5 text-left rounded-lg font-medium text-ink transition hover:bg-accent/10 hover:shadow-none hover:translate-y-0'

export default function MenuDrawer({ open, items, active, onSelect, onClose }) {
  if (!open) return null
  return (
    <Modal onClose={onClose} width={300}>
      <nav className="flex flex-col gap-0.5 p-2">
        <h3 className="mb-2 px-2 pt-1 text-sm font-semibold uppercase tracking-wide text-muted">
          Меню
        </h3>
        {items.map((it) => (
          <button
            key={it.key}
            className={`${ITEM} ${it.key === active ? 'bg-accent/10 font-semibold text-accent' : ''}`}
            onClick={() => onSelect(it.key)}
          >
            {it.label}
          </button>
        ))}
      </nav>
    </Modal>
  )
}
