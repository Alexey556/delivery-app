import { API_URL } from '../api'

export default function Avatar({ user, size = 36, light = false }) {
  const letter = (user?.first_name || user?.username || '?').trim().charAt(0).toUpperCase()
  const src = user?.avatar
    ? (user.avatar.startsWith('http') ? user.avatar : `${API_URL}${user.avatar}`)
    : null
  return (
    <span
      className={[
        'inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border font-semibold',
        light
          ? 'border-white/35 bg-white/25 text-white'
          : 'border-line bg-accent/10 text-accent dark:bg-white/10',
      ].join(' ')}
      style={{ width: size, height: size, fontSize: size * 0.42 }}
    >
      {src
        ? <img src={src} alt={user?.username || 'аватар'} className="h-full w-full object-cover" />
        : letter}
    </span>
  )
}
