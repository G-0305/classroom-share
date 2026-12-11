// 费用模块公共工具：类型字典、金额格式化、按分均摊、月份提取

export const TYPE_LIST = [
  { value: 'electric', label: '电费', tag: 'warning' },
  { value: 'water', label: '水费', tag: 'primary' },
  { value: 'net', label: '网费', tag: 'success' },
  { value: 'gas', label: '燃气费', tag: 'danger' },
  { value: 'other', label: '其他', tag: 'info' },
]

export const typeLabel = (value) => TYPE_LIST.find((t) => t.value === value)?.label || '其他'

export const typeTag = (value) => TYPE_LIST.find((t) => t.value === value)?.tag || 'info'

// 金额统一保留两位小数展示
export const money = (value) => Number(value || 0).toFixed(2)

export const toCents = (value) => Math.round(Number(value || 0) * 100)

/**
 * 按参与成员均摊金额（以"分"为单位计算，规避浮点误差）
 * 除不尽的尾差由最后一位成员承担，保证各份额之和与总额完全相等
 */
export const splitCents = (amount, memberIds) => {
  const ids = [...(memberIds || [])]
  if (ids.length === 0) return []
  const total = toCents(amount)
  const base = Math.floor(total / ids.length)
  const rest = total - base * ids.length
  return ids.map((id, index) => ({
    id,
    cents: base + (index === ids.length - 1 ? rest : 0),
  }))
}

// 从 "2026-12-08" 中取出 "2026-12"
export const monthOf = (date) => String(date || '').slice(0, 7)

export const currentMonth = () => {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}
