export default function CountDot({ n }) {
  if (!n) return null
  return (
    <span
      className="absolute right-0 top-0 z-10 inline-flex h-[18px] min-w-[20px] items-center justify-center rounded-bl-[10px] rounded-tr-[10px] bg-emerald-500 px-1 text-[10px] font-bold leading-none tabular-nums text-white"
      title={`Заказов на дату: ${n}`}
    >
      {n > 99 ? '99+' : n}
    </span>
  )
}