import React, { useState, useEffect, useCallback } from 'react'
import { api, toIsoDate } from './api'
import TopBar from './components/TopBar'
import Calendar from './components/Calendar'
import OrderList from './components/OrderList'
import BlockDatesModal from './components/BlockedDatesView' // экспорт в этом файле должен называться BlockDatesModal (или default)
import CreateOrderModal from './components/CreateOrderModal'
import ProfileModal from './components/ProfileModal'
import LoginView from './components/LoginView'
import './index.css'

// «Сегодня» по локальному времени: компоненты даты вместо UTC-сдвига toISOString
export const getLocalToday = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export default function App() {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [blocked, setBlocked] = useState([])   // массив объектов { id, date }
  const [selectedDate, setSelectedDate] = useState(getLocalToday())
  const [showAll, setShowAll] = useState(false)
  const [createOpen, setCreateOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [blockOpen, setBlockOpen] = useState(false)   // модалка блокировки дат
  const [focusOrderId, setFocusOrderId] = useState(null)
  const [orderCounts, setOrderCounts] = useState({})    // число заказов на каждую дату
  const [userDoneCounts, setUserDoneCounts] = useState({}) // выполненные заказы по пользователям
  const [dataVersion, setDataVersion] = useState(0)     // сигнал «данные менялись» — перечитать счётчики
  const [ordersVersion, setOrdersVersion] = useState(0)

  const refresh = useCallback(async () => {
    try {
      const b = await api('/blocked-dates/')
      setBlocked((b.results || b).map((item) => ({ ...item, date: toIsoDate(item.date) })))
    } catch (e) {
      console.error('Ошибка загрузки блокировок:', e)
    }
    setDataVersion((v) => v + 1)
  }, [])

  // Стартовая загрузка: кто я
  useEffect(() => {
    api('/users/me/')
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setLoading(false))
  }, [])

  // Данные — после того, как знаем, что залогинены
  useEffect(() => {
    if (user) refresh()
  }, [user, refresh])

  // Счётчики: по датам — для плиток календаря, по пользователям — выполненные для списка в шапке
  useEffect(() => {
    if (!user) return
    let alive = true
    api('/orders/')
      .then((d) => {
        if (!alive) return
        const list = d.results || d
        const m = {}
        const byUser = {}

        // id курьера: сначала completed_by, запасные варианты — под реальное имя поля на бэкенде
        const courierIdOf = (o) =>
          o.completed_by?.id ?? o.completed_by ?? o.courier?.id ?? o.courier ?? null

        for (const o of list) {
          const day = toIsoDate(o.delivery_date)
          if (day) m[day] = (m[day] || 0) + 1

          if (!o.completed) continue // невыполненные не считаем вовсе

          // создателю — выполненный его заказ
          const creatorId = o.created_by?.id
          if (creatorId != null) byUser[creatorId] = (byUser[creatorId] || 0) + 1

          // курьеру — выполненный им заказ (если это не тот же человек, чтобы не задвоить)
          const courierId = courierIdOf(o)
          if (courierId != null && courierId !== creatorId) {
            byUser[courierId] = (byUser[courierId] || 0) + 1
          }
        }
        setOrderCounts(m)
        setUserDoneCounts(byUser)
      })
      .catch((e) => console.error('Ошибка счётчиков заказов:', e))
    return () => { alive = false }
  }, [user, dataVersion])

  const logout = () => {
    localStorage.removeItem('token')
    setUser(null)
  }

  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center text-muted animate-fade">
        Загрузка…
      </div>
    )
  }
  if (!user) return <LoginView onLogin={setUser} />

  const isAdmin = !!user.is_staff

  const canCreateOrder = user.is_staff || user.role === 'seller'

  return (
    <>
      <TopBar
        user={user}
        onView={() => setShowAll(false)}
        onProfile={() => setProfileOpen(true)}
        onLogout={logout}
        onOpenOrder={(id) => { setFocusOrderId(id); setShowAll(true) }}
        onOpenBlockDates={() => setBlockOpen(true)}
        userDoneCounts={userDoneCounts}
      />

      <main className="flex w-full flex-col items-center gap-5 p-7 max-md:p-4 max-md:gap-4 animate-rise">
        {/* в режиме «все заказы» календарь прячем, панель занимает страницу */}
        {!showAll && (
          <Calendar
            value={selectedDate}
            blocked={blocked}
            user={user}
            orderCounts={orderCounts}
            onChange={(d) => { setSelectedDate(d); setShowAll(false) }}
          />
        )}

        <OrderList
          date={selectedDate}
          user={user}
          showAll={showAll}
          onShowAll={setShowAll}
          refresh={refresh}
          onRefresh={refresh}
          focusOrderId={focusOrderId}
          onClearFocus={() => setFocusOrderId(null)}
          ordersVersion={ordersVersion}
        />
      </main>

      {blockOpen && (
        <BlockDatesModal
          blocked={blocked}
          user={user}
          onClose={() => setBlockOpen(false)}
          onRefresh={refresh}
        />
      )}

      {canCreateOrder && (
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          aria-label="Создать заказ"
          className="fixed bottom-5 left-1/2 z-40 flex h-16 w-16 -translate-x-1/2 items-center justify-center rounded-full bg-emerald-600 text-white shadow-lg shadow-emerald-600/40 transition hover:bg-emerald-700 active:scale-95"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 640 512"
            fill="currentColor"
            className="h-7 w-auto"
          >
            <path d="M112 0C85.49 0 64 21.49 64 48V96H16C7.163 96 0 103.2 0 112C0 120.8 7.163 128 16 128H272C280.8 128 288 135.2 288 144C288 152.8 280.8 160 272 160H48C39.16 160 32 167.2 32 176C32 184.8 39.16 192 48 192H240C248.8 192 256 199.2 256 208C256 216.8 248.8 224 240 224H16C7.163 224 0 231.2 0 240C0 248.8 7.163 256 16 256H208C216.8 256 224 263.2 224 272C224 280.8 216.8 288 208 288H64V416C64 469 106.1 512 160 512C213 512 256 469 256 416H384C384 469 426.1 512 480 512C533 512 576 469 576 416H608C625.7 416 640 401.7 640 384C640 366.3 625.7 352 608 352V237.3C608 220.3 601.3 204 589.3 192L512 114.7C499.1 102.7 483.7 96 466.7 96H416V48C416 21.49 394.5 0 368 0H112zM544 237.3V256H416V160H466.7L544 237.3zM160 464C133.5 464 112 442.5 112 416C112 389.5 133.5 368 160 368C186.5 368 208 389.5 208 416C208 442.5 186.5 464 160 464zM528 416C528 442.5 506.5 464 480 464C453.5 464 432 442.5 432 416C432 389.5 453.5 368 480 368C506.5 368 528 389.5 528 416z" />
          </svg>
        </button>
      )}

      {createOpen && (
        <CreateOrderModal
          user={user}
          onClose={() => setCreateOpen(false)}
          onCreated={() => {
            setCreateOpen(false)
            setOrdersVersion((v) => v + 1)  // ← перечитать список заказов
            refresh()                       // ← обновить счётчики/календарь
          }}
        />
      )}

      {profileOpen && (
        <ProfileModal
          me={user}
          onClose={() => setProfileOpen(false)}
          onSaved={(u) => { setUser(u); refresh() }}
        />
      )}
    </>
  )
}
