// components/LoginView.jsx
import React, { useState } from 'react'
import { api, setToken } from '../api'

const INPUT = 'w-full rounded-lg border border-line bg-page px-3.5 py-2.5 text-ink outline-none transition placeholder:text-muted focus:border-accent/45 focus:bg-surface focus:ring-4 focus:ring-accent/10'
const BTN = 'inline-flex h-11 w-full items-center justify-center whitespace-nowrap rounded-lg border border-transparent bg-gradient-to-br from-violet-600 to-indigo-600 font-semibold text-white transition duration-150 hover:-translate-y-px hover:shadow-[0_6px_18px_-4px_rgb(109_40_217/0.5)] active:translate-y-px active:scale-[0.98]'
const LINK = 'mt-1 cursor-pointer text-center text-sm font-medium text-accent transition hover:text-accent-h hover:underline underline-offset-2'

export default function LoginView({ onLogin }) {
  const [mode, setMode] = useState('login')
  const [error, setError] = useState('')
  const [form, setForm] = useState({
    username: '', password: '', name: '', phone: '+7', role: 'seller', branch: '', works_today: false,
  })
  const set = (k) => (e) =>
    setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })

  const login = async (e) => {
    e.preventDefault()
    try {
      const data = await api('/auth/token/', { method: 'POST', body: { username: form.username, password: form.password } })
      setToken(data.access)
      onLogin(await api('/users/me/'))
    } catch { setError('Неверный логин/пароль или аккаунт не одобрен') }
  }

  const register = async (e) => {
    e.preventDefault()
    try {
      // бэк ждёт first_name, а не name
      const payload = { ...form, first_name: form.name }
      delete payload.name
      await api('/auth/register/', { method: 'POST', body: payload })
      setError('Заявка отправлена — ждите одобрения администратора')
      setMode('login')
    } catch (err) { setError(JSON.stringify(err.data)) }
  }

  return (
    <main className="flex min-h-[100svh] flex-col items-center justify-center px-6 py-8">
      <div className="w-full max-w-[400px] rounded-2xl border border-line bg-surface p-7 shadow-md animate-rise">
        <div className="mb-6 flex flex-col items-center gap-3">
          <div className="grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 text-2xl shadow-md">
            📦
          </div>
          <h1 className="text-2xl font-semibold text-ink">
            {mode === 'login' ? 'Вход' : 'Регистрация'}
          </h1>
        </div>

        {error && (
          <p className="mb-4 rounded-lg border border-bad/45 bg-bad/10 px-3.5 py-2.5 text-sm text-bad animate-shake">
            {error}
          </p>
        )}

        {mode === 'login' ? (
          <form onSubmit={login} className="flex flex-col gap-3">
            <input placeholder="Логин" autoFocus className={INPUT} value={form.username} onChange={set('username')} />
            <input type="password" placeholder="Пароль" className={INPUT} value={form.password} onChange={set('password')} />
            <button type="submit" className={BTN}>Войти</button>
            <a className={LINK} onClick={() => { setError(''); setMode('register') }}>Создать аккаунт</a>
          </form>
        ) : (
          <form onSubmit={register} className="flex flex-col gap-3">
            <input placeholder="ФИО" required autoFocus className={INPUT} value={form.name} onChange={set('name')} />
            <input placeholder="Логин" required className={INPUT} value={form.username} onChange={set('username')} />
            <input type="password" placeholder="Пароль" required className={INPUT} value={form.password} onChange={set('password')} />
            <input placeholder="+79991234567" className={INPUT} value={form.phone} onChange={set('phone')} />
            <select className={INPUT} value={form.role} onChange={set('role')}>
              <option value="seller">Продавец</option>
              <option value="courier">Курьер</option>
            </select>
            {form.role === 'seller'
              ? <input placeholder="Филиал" className={INPUT} value={form.branch} onChange={set('branch')} />
              : (
                <label className="flex cursor-pointer items-center gap-2.5 text-sm text-body">
                  <input
                    type="checkbox"
                    checked={form.works_today}
                    onChange={set('works_today')}
                    className="h-[18px] w-[18px] accent-[#6d28d9]"
                  />
                  Работаю сегодня
                </label>
              )}
            <button type="submit" className={BTN}>Отправить заявку</button>
            <a className={LINK} onClick={() => { setError(''); setMode('login') }}>У меня есть аккаунт</a>
          </form>
        )}
      </div>
    </main>
  )
}
