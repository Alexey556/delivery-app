import { useEffect } from 'react'
import { createPortal } from 'react-dom'

// стек открытых модалок — Escape закрывает только верхнюю
const stack = []

export default function Modal({ onClose, width = 520, children }) {
  useEffect(() => {
    const modal = { close: onClose }
    stack.push(modal)

    const onKey = (e) => {
      if (e.key === 'Escape' && stack[stack.length - 1] === modal) onClose()
    }
    window.addEventListener('keydown', onKey)

    return () => {
      const i = stack.indexOf(modal)
      if (i !== -1) stack.splice(i, 1)
      window.removeEventListener('keydown', onKey)
    }
  }, [onClose])

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-6 backdrop-blur-sm animate-fade"
      onClick={onClose}
    >
      <div
        className="max-h-[calc(100svh-48px)] overflow-auto rounded-xl border border-line bg-surface text-left shadow-2xl animate-modal-rise"
        style={{ width: `min(${width}px, 100%)` }}
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>,
    document.body
  )
}
