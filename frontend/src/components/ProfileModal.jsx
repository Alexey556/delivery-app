import { useState } from 'react'
import { api } from '../api'
import Avatar from './Avatar'
import Modal from './Modal'

const INPUT = 'w-full rounded-lg border border-line bg-page px-3.5 py-2.5 text-ink outline-none transition placeholder:text-muted focus:border-accent/45 focus:bg-surface focus:ring-4 focus:ring-accent/10'
const BTN = 'inline-flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-lg border px-4 font-medium transition duration-150 hover:-translate-y-px active:translate-y-px active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-55'

export default function ProfileModal({ me, onClose, onSaved }) {
  const [form, setForm] = useState({
    first_name: me.first_name || '',
    phone: me.phone || '',
  })
  const [avatar, setAvatar] = useState(null)
  const [avatarUrl, setAvatarUrl] = useState(null)
  const [removeAvatar, setRemoveAvatar] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const pickAvatar = (e) => {
    const f = e.target.files[0]
    if (avatarUrl) URL.revokeObjectURL(avatarUrl)
    if (f) {
      setAvatar(f)
      setAvatarUrl(URL.createObjectURL(f))
      setRemoveAvatar(false)
    }
  }

  const removePhoto = () => {
    if (avatarUrl) URL.revokeObjectURL(avatarUrl)
    setAvatar(null)
    setAvatarUrl(null)
    setRemoveAvatar(true)
  }

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    const fd = new FormData()
    fd.append('first_name', form.first_name)
    fd.append('phone', form.phone)
    if (avatar) fd.append('avatar', avatar)
    if (removeAvatar) fd.append('avatar', '')
    try {
      const updated = await api('/users/me/', { method: 'PATCH', body: fd, isForm: true })
      onSaved(updated)
      onClose()
    } catch (err) {
      setError(JSON.stringify(err.data))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal onClose={onClose} width={520}>
      <form className="relative p-6" onSubmit={submit}>
        <button
          type="button"
          className="absolute right-3.5 top-3.5 grid h-[34px] w-[34px] place-items-center rounded-full text-muted transition hover:rotate-90 hover:bg-bad/10 hover:text-bad hover:shadow-none"
          onClick={onClose}
        >
          ✕
        </button>

        <h3 className="text-[19px] font-semibold text-ink">Мой профиль</h3>
        {error && (
          <p className="mt-3 rounded-lg border border-bad/45 bg-bad/10 px-3.5 py-2.5 text-sm text-bad animate-shake">
            {error}
          </p>
        )}

        <div className="my-4 flex flex-wrap items-center gap-3">
          <Avatar user={{ ...me, avatar: removeAvatar ? null : (avatarUrl || me.avatar) }} size={64} />
          <label className={`${BTN} cursor-pointer justify-start border-line bg-page text-sm text-accent`}>
            {avatar ? avatar.name : '📎 Выбрать фото'}
            <input type="file" accept="image/*" className="sr-only" onChange={pickAvatar} />
          </label>
          {me.avatar && (
            <button
              type="button"
              className={`${BTN} px-3 text-sm text-bad hover:border-bad/45 hover:bg-bad/10`}
              onClick={removePhoto}
            >
              Убрать
            </button>
          )}
        </div>

        <div className="flex flex-col gap-3">
          <input placeholder="Имя" className={INPUT} value={form.first_name} onChange={set('first_name')} />
          <input placeholder="Телефон" className={INPUT} value={form.phone} onChange={set('phone')} />
          <button
            type="submit"
            className={`${BTN} border-transparent bg-gradient-to-br from-violet-600 to-indigo-600 font-semibold text-white hover:shadow-[0_6px_18px_-4px_rgb(109_40_217/0.5)]`}
            disabled={busy}
          >
            {busy ? 'Сохраняю…' : 'Сохранить'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
