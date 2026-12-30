// Fuente única de verdad para normalización de texto, alias de equipos y detección de lado/totales
// Usada tanto por src/components/tabs/ResultadosTab.jsx como por scripts/auditar_jornada.mjs

export function normPickText(s) {
  return String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

export const TEAM_ALIAS_GROUPS = [
  ['man utd', 'manchester united', 'manchester utd'],
  ['man city', 'manchester city'],
  ['nottm forest', 'nottingham forest', 'nottm', 'nottingham'],
  ['wolves', 'wolverhampton', 'wolverhampton wanderers'],
  ['spurs', 'tottenham', 'tottenham hotspur'],
  ['c palace', 'crystal palace'],
  ['west ham', 'west ham united'],
  ['brighton', 'brighton & hove albion', 'brighton and hove'],
  ['newcastle', 'newcastle united'],
  ['leeds', 'leeds united'],
  ['aston villa', 'a villa'],
  ['atletico', 'atletico madrid', 'atl madrid'],
  ['ath bilbao', 'athletic club', 'athletic bilbao'],
  ['betis', 'real betis'],
  ['real sociedad', 'r sociedad'],
  ['celta', 'celta vigo'],
  ['psg', 'paris saint-germain', 'paris saint germain', 'paris sg'],
  ['barca', 'barcelona', 'fc barcelona'],
  ['inter', 'inter milan', 'internazionale'],
  ['ac milan', 'milan'],
  ['bayern', 'bayern munich', 'bayern munchen'],
  ['dortmund', 'borussia dortmund', 'bvb'],
  ['leverkusen', 'bayer leverkusen'],
  ['rb leipzig', 'leipzig'],
  ['sporting', 'sporting cp', 'sporting lisbon', 'sporting lisboa'],
  ['famalicao', 'fc famalicao'],
  ['casa pia', 'casa pia ac'],
  // NBA (ciudad ↔ apodo)
  ['boston', 'celtics'],
  ['brooklyn', 'nets'],
  ['new york', 'knicks'],
  ['philadelphia', '76ers', 'sixers', 'phila'],
  ['toronto', 'raptors'],
  ['chicago', 'bulls'],
  ['cleveland', 'cavaliers', 'cavs'],
  ['detroit', 'pistons'],
  ['indiana', 'pacers'],
  ['milwaukee', 'bucks'],
  ['atlanta', 'hawks'],
  ['charlotte', 'hornets'],
  ['miami', 'heat'],
  ['orlando', 'magic'],
  ['washington', 'wizards'],
  ['denver', 'nuggets'],
  ['minnesota', 'timberwolves', 'wolves'],
  ['oklahoma', 'oklahoma city', 'thunder'],
  ['portland', 'trail blazers', 'blazers'],
  ['utah', 'jazz'],
  ['golden state', 'warriors'],
  ['clippers', 'la clippers'],
  ['lakers', 'la lakers'],
  ['phoenix', 'suns'],
  ['sacramento', 'kings'],
  ['dallas', 'mavericks', 'mavs'],
  ['houston', 'rockets'],
  ['memphis', 'grizzlies'],
  ['new orleans', 'pelicans'],
  ['san antonio', 'spurs'],
]

export function expandTeamAliases(name) {
  const n = normPickText(name)
  const out = n ? [n] : []
  if (!n) return out
  for (const grp of TEAM_ALIAS_GROUPS) {
    if (grp.some((a) => n.includes(a) || a.includes(n))) {
      for (const a of grp) {
        if (!out.includes(a)) out.push(a)
      }
    }
  }
  return out
}

function matchesTeamIn(haystack, rawName, rawShort) {
  if (!haystack) return false
  const name = normPickText(rawName)
  const corto = normPickText(rawShort)
  const aliases = expandTeamAliases(name)
  if (aliases.some((a) => a.length >= 3 && haystack.includes(a))) return true
  if (name) {
    const tokens = name.split(/\s+/).filter((t) => t.length >= 4)
    if (tokens.some((t) => haystack.includes(t))) return true
  }
  if (corto && corto.length >= 2) {
    const esc = corto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    if (new RegExp(`\\b${esc}\\b`, 'i').test(haystack)) return true
    // Alias cortos comunes (ej. SA vs SAS, GS vs GSW, NY vs NYK, NO vs NOP)
    if (
      corto.length === 3 &&
      (corto.endsWith('s') || corto.endsWith('w') || corto.endsWith('k') || corto.endsWith('p'))
    ) {
      const two = corto.slice(0, 2)
      if (new RegExp(`\\b${two}\\b`, 'i').test(haystack)) return true
    }
  }
  return false
}

function firstTeamPos(haystack, rawName, rawShort) {
  let best = Infinity
  const name = normPickText(rawName)
  const corto = normPickText(rawShort)
  for (const alias of expandTeamAliases(name)) {
    if (alias.length >= 3) {
      const i = haystack.indexOf(alias)
      if (i !== -1 && i < best) best = i
    }
  }
  if (name) {
    for (const t of name.split(/\s+/).filter((x) => x.length >= 4)) {
      const i = haystack.indexOf(t)
      if (i !== -1 && i < best) best = i
    }
  }
  if (corto && corto.length >= 2) {
    const esc = corto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const m = haystack.match(new RegExp(`\\b${esc}\\b`, 'i'))
    if (m && m.index < best) best = m.index
  }
  return best
}

export function isPureTotalMarket(textN) {
  const m = normPickText(textN)
  const hasOverUnder = /(?:mas de|menos de|over|under)\s*\d/.test(m)
  if (!hasOverUnder) return false
  const hasSideFlag =
    /\b(1x|x2|dnb|ml|moneyline|gana|a ganar|victoria|corner|tarjeta|o empate|empate o)\b/.test(m) ||
    m.includes('empate no acci')
  return !hasSideFlag
}

export function checkTotalCondition(textN, totalPoints) {
  const m = normPickText(textN).match(/(?:mas\s+de|menos\s+de|over|under)\s*(\d+(?:\.\d+)?)/i)
  if (!m) return null
  const line = Number(m[1])
  if (!Number.isFinite(line)) return null
  const isOver = /mas\s+de|over/.test(m[0])
  if (totalPoints === line) return 'push'
  return isOver ? (totalPoints > line ? 'win' : 'loss') : (totalPoints < line ? 'win' : 'loss')
}

export function detectPickedSide(rawText, sel, { allowNoteFallback = true } = {}) {
  const textN = normPickText(rawText)
  const localName = sel?.local?.nombre || ''
  const visName = sel?.visitante?.nombre || ''
  const localShort = sel?.local?.corto || ''
  const visShort = sel?.visitante?.corto || ''

  const hasL = matchesTeamIn(textN, localName, localShort)
  const hasV = matchesTeamIn(textN, visName, visShort)
  if (hasL && !hasV) return 'local'
  if (hasV && !hasL) return 'visitante'
  if (/\b1x\b/.test(textN)) return 'local'
  if (/\bx2\b/.test(textN)) return 'visitante'

  // Respaldo: solo cuando el mercado omite el equipo (ej. "1H Spread -5.5"), nunca en totales puros
  if (allowNoteFallback && !isPureTotalMarket(textN)) {
    const extraN = normPickText(`${sel?.nota || ''} ${sel?.edge || ''}`)
    if (extraN.trim()) {
      const pL = firstTeamPos(extraN, localName, localShort)
      const pV = firstTeamPos(extraN, visName, visShort)
      if (pL < Infinity && pV === Infinity) return 'local'
      if (pV < Infinity && pL === Infinity) return 'visitante'
      if (pL < Infinity && pV < Infinity && pL !== pV) return pL < pV ? 'local' : 'visitante'
    }
  }
  return null
}
