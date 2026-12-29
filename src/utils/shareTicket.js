// Generador de tarjeta PNG de boleto lista para WhatsApp / Instagram (0 dependencias)

function roundRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + rad, y)
  ctx.arcTo(x + w, y, x + w, y + h, rad)
  ctx.arcTo(x + w, y + h, x, y + h, rad)
  ctx.arcTo(x, y + h, x, y, rad)
  ctx.arcTo(x, y, x + w, y, rad)
  ctx.closePath()
}

function fitText(ctx, text, maxWidth) {
  const str = String(text || '')
  if (ctx.measureText(str).width <= maxWidth) return str
  let out = str
  while (out.length > 0 && ctx.measureText(`${out}…`).width > maxWidth) {
    out = out.slice(0, -1)
  }
  return `${out}…`
}

const VARIANT_COLORS = {
  doble: '#00C8FF',
  comb1: '#22C55E',
  comb2: '#F59E0B',
}

function drawApexLogo(ctx, cx, cy, size, isLight = false) {
  const s = size / 64
  ctx.save()
  ctx.translate(cx - 32 * s, cy - 32 * s)
  ctx.scale(s, s)

  // Hexágono exterior
  const strokeGrad = ctx.createLinearGradient(6, 4, 58, 60)
  if (isLight) {
    strokeGrad.addColorStop(0, '#0EA5E9')
    strokeGrad.addColorStop(0.5, '#0284C7')
    strokeGrad.addColorStop(1, '#0369A1')
  } else {
    strokeGrad.addColorStop(0, '#7DD3FC')
    strokeGrad.addColorStop(0.5, '#00C8FF')
    strokeGrad.addColorStop(1, 'rgba(0,200,255,0.72)')
  }

  const fillGrad = ctx.createLinearGradient(12, 10, 52, 54)
  if (isLight) {
    fillGrad.addColorStop(0, 'rgba(14,165,233,0.16)')
    fillGrad.addColorStop(1, 'rgba(3,105,161,0.12)')
  } else {
    fillGrad.addColorStop(0, 'rgba(0,200,255,0.22)')
    fillGrad.addColorStop(1, 'rgba(6,20,35,0.95)')
  }

  ctx.beginPath()
  ctx.moveTo(32, 3)
  ctx.lineTo(57, 17.5)
  ctx.lineTo(57, 46.5)
  ctx.lineTo(32, 61)
  ctx.lineTo(7, 46.5)
  ctx.lineTo(7, 17.5)
  ctx.closePath()
  ctx.fillStyle = fillGrad
  ctx.fill()
  ctx.lineWidth = 2.8
  ctx.lineJoin = 'round'
  ctx.strokeStyle = strokeGrad
  ctx.stroke()

  // Facetas internas tipo prisma cristalino
  const facets = [
    [[32, 3], [32, 23]],
    [[32, 3], [16, 25]],
    [[32, 3], [48, 25]],
    [[7, 17.5], [16, 25]],
    [[57, 17.5], [48, 25]],
    [[16, 25], [32, 23], [48, 25]],
    [[16, 25], [19, 44], [32, 61]],
    [[48, 25], [45, 44], [32, 61]],
    [[32, 23], [32, 61]],
    [[7, 46.5], [19, 44]],
    [[57, 46.5], [45, 44]],
    [[16, 25], [32, 41], [48, 25]],
  ]
  ctx.beginPath()
  for (const poly of facets) {
    ctx.moveTo(poly[0][0], poly[0][1])
    for (let i = 1; i < poly.length; i += 1) {
      ctx.lineTo(poly[i][0], poly[i][1])
    }
  }
  ctx.lineWidth = 1.5
  ctx.lineJoin = 'round'
  ctx.strokeStyle = isLight ? 'rgba(2,132,199,0.68)' : 'rgba(125,211,252,0.78)'
  ctx.stroke()

  // Núcleo brillante
  ctx.beginPath()
  ctx.moveTo(32, 16)
  ctx.lineTo(44, 28)
  ctx.lineTo(32, 48)
  ctx.lineTo(20, 28)
  ctx.closePath()
  ctx.fillStyle = isLight ? 'rgba(14,165,233,0.18)' : 'rgba(0,200,255,0.18)'
  ctx.fill()

  ctx.beginPath()
  ctx.arc(32, 23, 2.3, 0, Math.PI * 2)
  ctx.fillStyle = isLight ? '#0284C7' : 'rgba(255,255,255,0.92)'
  ctx.fill()

  ctx.restore()
}

function drawApexBrand(ctx, x, cy, logoSize, isLight = false) {
  drawApexLogo(ctx, x + logoSize / 2, cy, logoSize, isLight)
  ctx.textBaseline = 'middle'
  ctx.textAlign = 'left'
  ctx.font = '800 28px Inter, system-ui, -apple-system, sans-serif'
  const tx = x + logoSize + 14
  ctx.fillStyle = isLight ? '#0F172A' : '#FFFFFF'
  ctx.fillText('Apex ', tx, cy + 1)
  const apexW = ctx.measureText('Apex ').width
  ctx.fillStyle = isLight ? '#0284C7' : '#38BDF8'
  ctx.fillText('Quant', tx + apexW, cy + 1)
}

async function exportCanvasBlob(canvas, fileName, shareTitle) {
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
  if (!blob) return { ok: false, reason: 'blob' }

  const file = new File([blob], fileName, { type: 'image/png' })

  if (typeof navigator !== 'undefined' && navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({
        files: [file],
        title: shareTitle,
      })
      return { ok: true, mode: 'share' }
    } catch (err) {
      if (err?.name === 'AbortError') return { ok: false, reason: 'cancelled' }
    }
  }

  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  document.body.appendChild(a)
  a.click()
  a.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  return { ok: true, mode: 'download' }
}

const DAILY_STATUS_META = {
  win: { label: 'SE DIO', darkText: '#6EE7B7', lightText: '#047857', dot: '#10B981', bgDark: 'rgba(16,185,129,0.16)', bgLight: 'rgba(16,185,129,0.13)', border: 'rgba(16,185,129,0.38)' },
  loss: { label: 'NO SE DIO', darkText: '#FDA4AF', lightText: '#BE123C', dot: '#F43F5E', bgDark: 'rgba(244,63,94,0.16)', bgLight: 'rgba(244,63,94,0.12)', border: 'rgba(244,63,94,0.38)' },
  live: { label: 'EN CURSO', darkText: '#7DD3FC', lightText: '#0369A1', dot: '#38BDF8', bgDark: 'rgba(56,189,248,0.16)', bgLight: 'rgba(14,165,233,0.12)', border: 'rgba(56,189,248,0.38)' },
  manual: { label: 'CONFIRMAR', darkText: '#FCD34D', lightText: '#B45309', dot: '#F59E0B', bgDark: 'rgba(245,158,11,0.16)', bgLight: 'rgba(245,158,11,0.13)', border: 'rgba(245,158,11,0.38)' },
  pending: { label: 'PENDIENTE', darkText: '#CBD5E1', lightText: '#475569', dot: '#64748B', bgDark: 'rgba(148,163,184,0.12)', bgLight: 'rgba(15,23,42,0.06)', border: 'rgba(148,163,184,0.28)' },
}

export async function shareDailyResultsAsImage({
  fecha,
  auditado = false,
  tickets = [],
  theme = 'dark',
  format = 'card',
  streakLabel = null,
}) {
  if (!Array.isArray(tickets) || tickets.length === 0) {
    return { ok: false, reason: 'empty' }
  }

  const isLight = theme === 'light'
  const isStory = format === 'story'
  const fechaLabel = fecha ? String(fecha) : new Date().toISOString().slice(0, 10)

  const wins = tickets.filter((t) => t.status === 'win').length
  const losses = tickets.filter((t) => t.status === 'loss').length
  const activeOrPending = tickets.filter((t) => t.status === 'live' || t.status === 'pending' || t.status === 'manual').length
  const decided = wins + losses
  const hitRate = decided > 0 ? Math.round((wins / decided) * 100) : null
  const unitsNet = tickets.reduce((acc, t) => {
    const u = Number(t.ticket?.unidades) || 0
    if (t.status === 'loss') return acc - u
    return acc
  }, 0)

  const visibleTickets = isStory ? tickets.slice(0, 10) : tickets
  const W = 1080
  const padX = 64
  const innerX = padX + 16
  const innerW = W - innerX * 2

  const headerH = isStory ? 228 : 210
  const kpiH = 128
  const kpiGap = 28
  const rowH = isStory ? 96 : 90
  const rowGap = isStory ? 14 : 12
  const extraMoreH = visibleTickets.length < tickets.length ? 40 : 0
  const footerH = isStory ? 128 : 112
  const cardInnerH = headerH + kpiH + kpiGap + visibleTickets.length * (rowH + rowGap) + extraMoreH + footerH
  const H = isStory ? Math.max(1920, cardInnerH + 260) : cardInnerH + 72
  const cardTop = isStory ? Math.max(140, Math.round((H - cardInnerH) / 2)) : 36
  const cardHeight = cardInnerH

  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')

  // Fondo principal Pizarra/Grafito o Light Frosted
  const bg = ctx.createLinearGradient(0, 0, W, H)
  if (isLight) {
    bg.addColorStop(0, '#F4F7FB')
    bg.addColorStop(0.5, '#EDF2F7')
    bg.addColorStop(1, '#E8EEF5')
  } else {
    bg.addColorStop(0, '#10141C')
    bg.addColorStop(0.5, '#0C1017')
    bg.addColorStop(1, '#0A0D12')
  }
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, W, H)

  // Sutil acento superior de atmósfera (esmeralda si balance positivo, cielo si neutro/en curso, rosa si negativo)
  const accentColor = hitRate !== null
    ? hitRate >= 60 ? '#10B981' : hitRate >= 45 ? '#38BDF8' : '#F43F5E'
    : '#38BDF8'
  const glow = ctx.createRadialGradient(W * 0.8, isStory ? 240 : 80, 20, W * 0.8, isStory ? 240 : 80, isStory ? 540 : 400)
  glow.addColorStop(0, isLight ? 'rgba(14,165,233,0.10)' : `${accentColor}1F`)
  glow.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, W, isStory ? 840 : 480)

  if (isStory) {
    ctx.textBaseline = 'middle'
    ctx.textAlign = 'center'
    ctx.font = '700 22px Inter, system-ui, -apple-system, sans-serif'
    ctx.fillStyle = isLight ? '#0284C7' : '#7DD3FC'
    ctx.fillText('RESUMEN DIARIO · 9:16', W / 2, Math.max(82, cardTop - 54))
    ctx.textAlign = 'left'
  }

  // Tarjeta principal Glass Sutil
  roundRect(ctx, 36, cardTop, W - 72, cardHeight, 40)
  ctx.fillStyle = isLight ? 'rgba(255,255,255,0.88)' : 'rgba(255,255,255,0.04)'
  ctx.fill()
  ctx.lineWidth = 2
  ctx.strokeStyle = isLight ? 'rgba(15,23,42,0.08)' : 'rgba(255,255,255,0.09)'
  ctx.stroke()

  // Marca Apex Quant con prisma real
  const lx = innerX + 4
  const ly = cardTop + 56
  drawApexBrand(ctx, lx, ly, 46, isLight)

  // Fecha + estado auditoría arriba a la derecha
  const badgeText = auditado ? 'AUDITADO' : 'EN CURSO'
  const badgeMeta = auditado ? DAILY_STATUS_META.win : DAILY_STATUS_META.manual
  ctx.font = '700 18px Inter, system-ui, -apple-system, sans-serif'
  const bwBadge = ctx.measureText(badgeText).width + 32
  const bxBadge = W - innerX - bwBadge
  roundRect(ctx, bxBadge, ly - 18, bwBadge, 36, 18)
  ctx.fillStyle = isLight ? badgeMeta.bgLight : badgeMeta.bgDark
  ctx.fill()
  ctx.lineWidth = 1.5
  ctx.strokeStyle = badgeMeta.border
  ctx.stroke()
  ctx.fillStyle = isLight ? badgeMeta.lightText : badgeMeta.darkText
  ctx.textAlign = 'center'
  ctx.fillText(badgeText, bxBadge + bwBadge / 2, ly + 1)
  ctx.textAlign = 'left'

  ctx.font = '600 21px Inter, system-ui, -apple-system, sans-serif'
  ctx.fillStyle = isLight ? '#475569' : '#94A3B8'
  const fw = ctx.measureText(fechaLabel).width
  ctx.fillText(fechaLabel, bxBadge - 18 - fw, ly + 1)

  // Separador
  ctx.fillStyle = isLight ? 'rgba(15,23,42,0.08)' : 'rgba(255,255,255,0.08)'
  ctx.fillRect(innerX, cardTop + 100, innerW, 2)

  // Título y subtítulo
  ctx.font = '800 40px Inter, system-ui, -apple-system, sans-serif'
  ctx.fillStyle = isLight ? '#0F172A' : '#FFFFFF'
  ctx.fillText('Balance del día', innerX + 4, cardTop + 148)

  if (streakLabel) {
    ctx.font = '700 17px Inter, system-ui, -apple-system, sans-serif'
    const sText = fitText(ctx, streakLabel, 390)
    const sw = ctx.measureText(sText).width + 48
    const sx = W - innerX - sw
    const sy = cardTop + 148
    roundRect(ctx, sx, sy - 20, sw, 40, 20)
    ctx.fillStyle = isLight ? 'rgba(16,185,129,0.12)' : 'rgba(16,185,129,0.14)'
    ctx.fill()
    ctx.lineWidth = 1.5
    ctx.strokeStyle = 'rgba(16,185,129,0.38)'
    ctx.stroke()

    ctx.beginPath()
    ctx.arc(sx + 20, sy, 5, 0, Math.PI * 2)
    ctx.fillStyle = '#10B981'
    ctx.fill()

    ctx.fillStyle = isLight ? '#047857' : '#6EE7B7'
    ctx.fillText(sText, sx + 34, sy + 1)
  }

  ctx.font = '500 21px Inter, system-ui, -apple-system, sans-serif'
  ctx.fillStyle = isLight ? '#475569' : '#94A3B8'
  const subParts = [`${tickets.length} ${tickets.length === 1 ? 'boleto' : 'boletos'} publicados`]
  if (decided > 0) subParts.push(`${decided} ${decided === 1 ? 'resuelto' : 'resueltos'}`)
  if (unitsNet < 0 && activeOrPending === 0 && wins === 0) subParts.push('transparencia total')
  ctx.fillText(subParts.join(' · '), innerX + 4, cardTop + 186)

  // KPI strip (4 tarjetas compactas)
  const kpiY = cardTop + headerH
  const kpiCardGap = 14
  const kpiW = (innerW - kpiCardGap * 3) / 4
  const kpis = [
    { label: 'ACERTADOS', value: String(wins), color: isLight ? '#047857' : '#6EE7B7' },
    { label: 'FALLADOS', value: String(losses), color: isLight ? '#BE123C' : '#FDA4AF' },
    { label: 'EN CURSO', value: String(activeOrPending), color: isLight ? '#0369A1' : '#7DD3FC' },
    { label: '% ACIERTO', value: hitRate !== null ? `${hitRate}%` : '—', color: isLight ? '#0F172A' : '#FFFFFF' },
  ]
  kpis.forEach((k, idx) => {
    const kx = innerX + idx * (kpiW + kpiCardGap)
    roundRect(ctx, kx, kpiY, kpiW, kpiH, 24)
    ctx.fillStyle = isLight ? 'rgba(15,23,42,0.035)' : 'rgba(255,255,255,0.045)'
    ctx.fill()
    ctx.lineWidth = 1.5
    ctx.strokeStyle = isLight ? 'rgba(15,23,42,0.07)' : 'rgba(255,255,255,0.08)'
    ctx.stroke()

    ctx.textAlign = 'center'
    ctx.font = '800 42px Inter, system-ui, -apple-system, sans-serif'
    ctx.fillStyle = k.color
    ctx.fillText(k.value, kx + kpiW / 2, kpiY + 52)

    ctx.font = '700 15px Inter, system-ui, -apple-system, sans-serif'
    ctx.fillStyle = isLight ? '#64748B' : '#94A3B8'
    ctx.fillText(k.label, kx + kpiW / 2, kpiY + 96)
  })
  ctx.textAlign = 'left'

  // Lista de boletos
  let curY = kpiY + kpiH + kpiGap
  visibleTickets.forEach((entry) => {
    const meta = DAILY_STATUS_META[entry.status] || DAILY_STATUS_META.pending
    roundRect(ctx, innerX, curY, innerW, rowH, 22)
    ctx.fillStyle = isLight ? 'rgba(15,23,42,0.03)' : 'rgba(255,255,255,0.035)'
    ctx.fill()
    ctx.lineWidth = 1.5
    ctx.strokeStyle = isLight ? 'rgba(15,23,42,0.07)' : 'rgba(255,255,255,0.07)'
    ctx.stroke()

    // Punto sólido de estado (sin halo)
    ctx.beginPath()
    ctx.arc(innerX + 30, curY + rowH / 2, 7.5, 0, Math.PI * 2)
    ctx.fillStyle = meta.dot
    ctx.fill()

    // Pill derecha
    ctx.font = '800 17px Inter, system-ui, -apple-system, sans-serif'
    const pw = Math.max(128, ctx.measureText(meta.label).width + 36)
    const px = innerX + innerW - 22 - pw
    roundRect(ctx, px, curY + (rowH - 42) / 2, pw, 42, 21)
    ctx.fillStyle = isLight ? meta.bgLight : meta.bgDark
    ctx.fill()
    ctx.lineWidth = 1.5
    ctx.strokeStyle = meta.border
    ctx.stroke()
    ctx.textAlign = 'center'
    ctx.fillStyle = isLight ? meta.lightText : meta.darkText
    ctx.fillText(meta.label, px + pw / 2, curY + rowH / 2 + 1)
    ctx.textAlign = 'left'

    const textMaxW = px - (innerX + 54) - 18
    ctx.font = '700 24px Inter, system-ui, -apple-system, sans-serif'
    ctx.fillStyle = isLight ? '#0F172A' : '#FFFFFF'
    ctx.fillText(fitText(ctx, entry.title, textMaxW), innerX + 54, curY + rowH / 2 - 13)

    const units = Number(entry.ticket?.unidades) || 0
    const legTotal = Number(entry.totalLegs) || entry.ticket?.selecciones?.length || 0
    const legWins = Number(entry.winCount) || 0
    const metaLine = entry.hasResolvedLeg
      ? `${units.toFixed(2)} U · ${legWins}/${legTotal} ${legTotal === 1 ? 'pata' : 'patas'}`
      : `${units.toFixed(2)} U · ${legTotal} ${legTotal === 1 ? 'pata' : 'patas'}`
    ctx.font = '500 18px Inter, system-ui, -apple-system, sans-serif'
    ctx.fillStyle = isLight ? '#64748B' : '#94A3B8'
    ctx.fillText(fitText(ctx, metaLine, textMaxW), innerX + 54, curY + rowH / 2 + 16)

    curY += rowH + rowGap
  })

  if (visibleTickets.length < tickets.length) {
    ctx.textAlign = 'center'
    ctx.font = '600 18px Inter, system-ui, -apple-system, sans-serif'
    ctx.fillStyle = isLight ? '#64748B' : '#94A3B8'
    ctx.fillText(`+ ${tickets.length - visibleTickets.length} boletos adicionales en la app`, W / 2, curY + 14)
    ctx.textAlign = 'left'
  }

  // Footer
  const fy = cardTop + cardHeight - 52
  ctx.fillStyle = isLight ? 'rgba(15,23,42,0.08)' : 'rgba(255,255,255,0.08)'
  ctx.fillRect(innerX, fy - 34, innerW, 2)

  ctx.font = '500 19px Inter, system-ui, -apple-system, sans-serif'
  ctx.fillStyle = isLight ? '#64748B' : '#94A3B8'
  ctx.fillText('Transparencia total · Solo con fines informativos', innerX + 4, fy + 2)

  ctx.font = '700 19px Inter, system-ui, -apple-system, sans-serif'
  ctx.fillStyle = isLight ? '#0284C7' : '#7DD3FC'
  const rText = 'Marcadores ESPN'
  const rw = ctx.measureText(rText).width
  ctx.fillText(rText, W - innerX - 4 - rw, fy + 2)

  if (isStory) {
    ctx.textAlign = 'center'
    ctx.font = '600 20px Inter, system-ui, -apple-system, sans-serif'
    ctx.fillStyle = isLight ? '#475569' : '#64748B'
    ctx.fillText('Apex Quant · Inteligencia cuantitativa deportiva', W / 2, H - 72)
    ctx.textAlign = 'left'
  }

  const suffix = isStory ? '-story' : ''
  const fileName = `apex-quant-resumen${suffix}-${fechaLabel}.png`
  return exportCanvasBlob(canvas, fileName, `Apex Quant · Balance ${fechaLabel}`)
}

export async function shareTicketAsImage({
  ticket,
  title,
  fecha,
  variant = 'doble',
  theme = 'dark',
  format = 'card',
  stakeLabel = null,
}) {
  const picks = Array.isArray(ticket?.selecciones) ? ticket.selecciones : []
  if (picks.length === 0) return { ok: false, reason: 'empty' }

  const isLight = theme === 'light'
  const isStory = format === 'story'
  const accent = VARIANT_COLORS[variant] || '#00C8FF'
  const W = 1080
  const padX = 64
  const rowH = isStory ? 148 : 128
  const rowGap = isStory ? 22 : 18
  const headerH = isStory ? 268 : 240
  const footerH = isStory ? 168 : 148
  const cardInnerH = Math.max(760, headerH + picks.length * (rowH + rowGap) + footerH)
  const H = isStory ? 1920 : cardInnerH
  const cardTop = isStory ? Math.max(180, Math.round((H - cardInnerH) / 2)) : 36
  const cardHeight = isStory ? Math.min(cardInnerH, H - cardTop - 160) : H - 72

  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')

  // Fondo principal
  const bg = ctx.createLinearGradient(0, 0, W, H)
  if (isLight) {
    bg.addColorStop(0, '#F8FAFC')
    bg.addColorStop(1, '#E2E8F0')
  } else {
    bg.addColorStop(0, '#050C17')
    bg.addColorStop(0.5, '#091526')
    bg.addColorStop(1, '#040912')
  }
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, W, H)

  // Halos atmosféricos
  const glow = ctx.createRadialGradient(W * 0.82, isStory ? 260 : 90, 20, W * 0.82, isStory ? 260 : 90, isStory ? 560 : 420)
  glow.addColorStop(0, isLight ? 'rgba(14,165,233,0.14)' : 'rgba(56,189,248,0.18)')
  glow.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, W, isStory ? 900 : 520)

  if (isStory) {
    const glowBottom = ctx.createRadialGradient(W * 0.18, H - 240, 20, W * 0.18, H - 240, 520)
    glowBottom.addColorStop(0, isLight ? 'rgba(14,165,233,0.10)' : `${accent}26`)
    glowBottom.addColorStop(1, 'rgba(0,0,0,0)')
    ctx.fillStyle = glowBottom
    ctx.fillRect(0, H - 820, W, 820)

    // Eyebrow superior para Stories
    ctx.textBaseline = 'middle'
    ctx.textAlign = 'center'
    ctx.font = '700 22px Inter, system-ui, -apple-system, sans-serif'
    ctx.fillStyle = isLight ? '#0284C7' : accent
    ctx.fillText('BOLETO DEL DÍA · 9:16', W / 2, Math.max(96, cardTop - 64))
    ctx.textAlign = 'left'
  }

  // Tarjeta exterior
  roundRect(ctx, 36, cardTop, W - 72, cardHeight, 42)
  ctx.fillStyle = isLight ? 'rgba(255,255,255,0.92)' : 'rgba(14,24,43,0.82)'
  ctx.fill()
  ctx.lineWidth = 2
  ctx.strokeStyle = isLight ? 'rgba(15,23,42,0.09)' : 'rgba(255,255,255,0.12)'
  ctx.stroke()

  // Marca Apex Quant con prisma real
  const lx = padX + 16
  const ly = cardTop + 56
  drawApexBrand(ctx, lx, ly, 46, isLight)

  // Fecha arriba a la derecha
  const fechaLabel = fecha ? String(fecha) : new Date().toISOString().slice(0, 10)
  ctx.font = '600 22px Inter, system-ui, -apple-system, sans-serif'
  ctx.fillStyle = isLight ? '#475569' : '#94A3B8'
  const fw = ctx.measureText(fechaLabel).width
  ctx.fillText(fechaLabel, W - padX - 20 - fw, ly + 2)

  // Línea separadora
  ctx.fillStyle = isLight ? 'rgba(15,23,42,0.08)' : 'rgba(255,255,255,0.08)'
  ctx.fillRect(padX + 16, cardTop + 100, W - (padX + 16) * 2, 2)

  // Dot + título del boleto
  const titleY = cardTop + 150
  ctx.beginPath()
  ctx.arc(padX + 26, titleY, 9, 0, Math.PI * 2)
  ctx.fillStyle = accent
  ctx.fill()

  ctx.font = '800 36px Inter, system-ui, -apple-system, sans-serif'
  ctx.fillStyle = isLight ? '#0F172A' : '#FFFFFF'
  const unitsBase = `${(Number(ticket.unidades) || 0).toFixed(2)} U`
  const uText = stakeLabel ? `${unitsBase} · ${stakeLabel}` : unitsBase
  ctx.font = '700 23px Inter, system-ui, -apple-system, sans-serif'
  const uw = ctx.measureText(uText).width + 44
  const ux = W - padX - 18 - uw

  ctx.font = '800 36px Inter, system-ui, -apple-system, sans-serif'
  const cleanTitle = fitText(ctx, title || ticket.titulo || 'Boleto del día', ux - (padX + 70))
  ctx.fillText(cleanTitle, padX + 52, titleY + 1)

  // Pill de unidades (+ monto si banca configurada)
  roundRect(ctx, ux, titleY - 24, uw, 48, 24)
  ctx.fillStyle = isLight ? 'rgba(15,23,42,0.06)' : 'rgba(255,255,255,0.08)'
  ctx.fill()
  ctx.lineWidth = 1.5
  ctx.strokeStyle = isLight ? 'rgba(15,23,42,0.12)' : 'rgba(255,255,255,0.14)'
  ctx.stroke()
  ctx.font = '700 23px Inter, system-ui, -apple-system, sans-serif'
  ctx.fillStyle = isLight ? '#0F172A' : '#E2E8F0'
  ctx.fillText(uText, ux + 22, titleY + 1)

  // Filas de selecciones
  let curY = cardTop + headerH - 36
  picks.forEach((sel) => {
    roundRect(ctx, padX + 16, curY, W - (padX + 16) * 2, rowH, 24)
    ctx.fillStyle = isLight ? 'rgba(15,23,42,0.035)' : 'rgba(255,255,255,0.045)'
    ctx.fill()
    ctx.lineWidth = 1.5
    ctx.strokeStyle = isLight ? 'rgba(15,23,42,0.07)' : 'rgba(255,255,255,0.07)'
    ctx.stroke()

    // Mercado
    ctx.font = '700 30px Inter, system-ui, -apple-system, sans-serif'
    ctx.fillStyle = isLight ? '#0F172A' : '#FFFFFF'
    ctx.fillText(fitText(ctx, sel.mercado, W - 360), padX + 46, curY + (isStory ? 52 : 46))

    // Partido
    const matchStr = `${sel.local?.nombre || ''} vs ${sel.visitante?.nombre || ''}`
    ctx.font = '500 22px Inter, system-ui, -apple-system, sans-serif'
    ctx.fillStyle = isLight ? '#475569' : '#94A3B8'
    ctx.fillText(fitText(ctx, matchStr, W - 360), padX + 46, curY + (isStory ? 96 : 86))

    // Badge probabilidad
    const prob = Math.max(0, Math.min(100, Number(sel.probabilidad) || 0))
    const pText = `${prob}%`
    ctx.font = '800 26px Inter, system-ui, -apple-system, sans-serif'
    const pw = ctx.measureText(pText).width + 42
    const px = W - padX - 42 - pw
    roundRect(ctx, px, curY + (isStory ? 44 : 34), pw, 52, 26)
    ctx.fillStyle = isLight ? 'rgba(15,23,42,0.06)' : 'rgba(255,255,255,0.08)'
    ctx.fill()
    ctx.lineWidth = 2
    ctx.strokeStyle = accent
    ctx.stroke()
    ctx.fillStyle = isLight ? '#0F172A' : '#FFFFFF'
    ctx.fillText(pText, px + 21, curY + (isStory ? 71 : 61))

    // Barra inferior de probabilidad
    const bx = padX + 46
    const bw = W - (padX + 46) * 2
    const by = curY + rowH - 14
    roundRect(ctx, bx, by, bw, 5, 3)
    ctx.fillStyle = isLight ? 'rgba(15,23,42,0.08)' : 'rgba(255,255,255,0.08)'
    ctx.fill()
    roundRect(ctx, bx, by, Math.max(12, (bw * prob) / 100), 5, 3)
    ctx.fillStyle = accent
    ctx.fill()

    curY += rowH + rowGap
  })

  // Footer dentro de la tarjeta
  const fy = cardTop + cardHeight - 66
  ctx.fillStyle = isLight ? 'rgba(15,23,42,0.08)' : 'rgba(255,255,255,0.08)'
  ctx.fillRect(padX + 16, fy - 34, W - (padX + 16) * 2, 2)

  ctx.font = '500 20px Inter, system-ui, -apple-system, sans-serif'
  ctx.fillStyle = '#64748B'
  ctx.fillText('Análisis cuantitativo · Solo con fines informativos', padX + 20, fy + 4)

  const probConj = Number(ticket?.probConjunta)
  if (Number.isFinite(probConj) && probConj > 0) {
    const cText = `Conjunta ${probConj.toFixed(1)}%`
    ctx.font = '800 25px Inter, system-ui, -apple-system, sans-serif'
    ctx.fillStyle = isLight ? '#0F172A' : accent
    const cw = ctx.measureText(cText).width
    ctx.fillText(cText, W - padX - 20 - cw, fy + 4)
  }

  if (isStory) {
    ctx.textAlign = 'center'
    ctx.font = '600 21px Inter, system-ui, -apple-system, sans-serif'
    ctx.fillStyle = isLight ? '#475569' : '#64748B'
    ctx.fillText('Apex Quant · Inteligencia cuantitativa deportiva', W / 2, H - 84)
    ctx.textAlign = 'left'
  }

  const slug = String(title || 'boleto')
    .toLowerCase()
    .replace(/[^a-z0-9]+/gi, '-')
    .replace(/^-|-$/g, '')
  const suffix = isStory ? '-story' : ''
  const fileName = `apex-quant-${slug || 'boleto'}${suffix}-${fechaLabel}.png`
  return exportCanvasBlob(canvas, fileName, `Apex Quant · ${title || 'Boleto'}`)
}
