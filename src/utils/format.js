export function formatBs(amount) {
  const num = Number.isFinite(amount) ? amount : 0
  return (
    num.toLocaleString('es-VE', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }) + ' Bs'
  )
}

export function formatUnits(u) {
  const num = Number.isFinite(u) ? u : 0
  return `${num.toFixed(2).replace(/\.00$/, '.0')} U`
}

export function formatStakeAmount(units, bankroll, currency = 'USD', unitPct = 1) {
  const br = Number(bankroll)
  const u = Number(units)
  const pct = Number.isFinite(Number(unitPct)) && Number(unitPct) > 0 ? Number(unitPct) : 1
  if (!Number.isFinite(br) || br <= 0 || !Number.isFinite(u) || u <= 0) return null
  const amount = br * (pct / 100) * u
  if (currency === 'Bs') {
    return `${amount.toLocaleString('es-VE', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })} Bs`
  }
  return `$${amount.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

export function formatMoney(amount, currency = 'USD') {
  const num = Number.isFinite(Number(amount)) ? Number(amount) : 0
  if (currency === 'Bs') {
    return `${num.toLocaleString('es-VE', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })} Bs`
  }
  return `$${num.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

export function formatPct(p, decimals = 1) {
  const num = Number.isFinite(p) ? p : 0
  return `${num.toFixed(decimals)}%`
}

export function americanToImplied(odds) {
  const num = Number(odds)
  if (!Number.isFinite(num) || num === 0) return null
  if (num < 0) {
    const abs = Math.abs(num)
    return abs / (abs + 100)
  }
  return 100 / (num + 100)
}

export function impliedToDecimal(prob) {
  if (!Number.isFinite(prob) || prob <= 0) return null
  return 1 / prob
}

export function americanToDecimal(odds) {
  const num = Number(odds)
  if (!Number.isFinite(num) || num === 0) return null
  if (num < 0) return 1 + 100 / Math.abs(num)
  return 1 + num / 100
}

export function decimalToAmerican(dec) {
  const d = Number(dec)
  if (!Number.isFinite(d) || d <= 1.01) return null
  if (d >= 2) return `+${Math.round((d - 1) * 100)}`
  return `${Math.round(-100 / (d - 1))}`
}

export function getMinEvOdds(probPct) {
  const p = Number(probPct)
  if (!Number.isFinite(p) || p <= 1 || p >= 99) return null
  const dec = Math.ceil((100 / p) * 100) / 100
  const am = decimalToAmerican(dec)
  if (!am) return null
  return {
    decimal: dec,
    decLabel: dec.toFixed(2),
    american: am,
    label: `≥ ${dec.toFixed(2)} (${am})`,
  }
}

export function getTrafficLight(probPct) {
  if (probPct >= 70) {
    return {
      key: 'verde',
      label: 'Alta',
      range: '70%+',
      color: '#16A34A',
      bg: 'bg-[#16A34A]/15',
      border: 'border-[#16A34A]/40',
      text: 'text-emerald-400',
      dot: 'bg-emerald-400',
    }
  }
  if (probPct >= 55) {
    return {
      key: 'amarillo',
      label: 'Media',
      range: '55–69%',
      color: '#F59E0B',
      bg: 'bg-[#F59E0B]/15',
      border: 'border-[#F59E0B]/40',
      text: 'text-amber-400',
      dot: 'bg-amber-400',
    }
  }
  return {
    key: 'naranja',
    label: 'Valor',
    range: '45–54%',
    color: '#F97316',
    bg: 'bg-orange-500/15',
    border: 'border-orange-500/40',
    text: 'text-orange-400',
    dot: 'bg-orange-400',
  }
}

export function formatUpdatedAt(isoString) {
  if (!isoString) return 'Sin fecha'
  try {
    const date = new Date(isoString)
    return date.toLocaleString('es-VE', {
      timeZone: 'America/Caracas',
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    })
  } catch {
    return isoString
  }
}

export function computeActiveStreaks(auditorias) {
  if (!Array.isArray(auditorias) || auditorias.length === 0) return []
  const sorted = [...auditorias].sort((a, b) =>
    String(b?.fecha || '').localeCompare(String(a?.fecha || '')),
  )
  const defs = [
    { key: 'dobleSegura', label: 'Principal' },
    { key: 'combinada1', label: 'Conservadora' },
    { key: 'combinada2', label: 'Agresiva' },
    { key: 'sonador', label: 'Múltiple' },
    { key: 'sgp', label: 'SGP' },
  ]
  const out = []
  for (const d of defs) {
    let count = 0
    for (const row of sorted) {
      const val = String(row?.[d.key] || '').trim().toLowerCase()
      if (!val || val.includes('sin jugada') || val.includes('pendiente')) continue
      if (val.startsWith('acertada')) count += 1
      else break
    }
    if (count >= 2) {
      out.push({ key: d.key, label: d.label, count })
    }
  }
  return out.sort((a, b) => b.count - a.count)
}
