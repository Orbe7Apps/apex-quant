import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { evaluateSelection } from './auditar_jornada.mjs'
import { detectPickedSide, isPureTotalMarket } from '../src/utils/evaluatePick.js'

const cases = [
  {
    name: 'Man Utd vs Sunderland 2-0 · Manchester United Gana (nota menciona Sunderland primero)',
    sel: {
      mercado: 'Manchester United Gana',
      local: { nombre: 'Man Utd', corto: 'MAN' },
      visitante: { nombre: 'Sunderland', corto: 'SUN' },
      nota: 'Sunderland sufre de visita ante el ritmo de Old Trafford.',
    },
    score: { state: 'post', deporte: 'futbol', scoreLocal: 2, scoreVisitante: 0, maxLeadLocal: 2, maxLeadVisita: 0 },
    expect: 'win',
  },
  {
    name: 'Aston Villa vs Liverpool 2-5 · Más de 2.5 goles (nota menciona ambos equipos)',
    sel: {
      mercado: 'Más de 2.5 goles',
      local: { nombre: 'Aston Villa', corto: 'AVL' },
      visitante: { nombre: 'Liverpool', corto: 'LIV' },
      nota: 'Aston Villa y Liverpool promedian partidos abiertos.',
    },
    score: { state: 'post', deporte: 'futbol', scoreLocal: 2, scoreVisitante: 5, maxLeadLocal: 0, maxLeadVisita: 3 },
    expect: 'win',
  },
  {
    name: 'Benfica vs Sporting 3-1 · Doble oportunidad en prosa + Over 1.5',
    sel: {
      mercado: 'Benfica o Empate y Más de 1.5 goles',
      local: { nombre: 'Benfica', corto: 'SLB' },
      visitante: { nombre: 'Sporting', corto: 'SCP' },
    },
    score: { state: 'post', deporte: 'futbol', scoreLocal: 3, scoreVisitante: 1, maxLeadLocal: 2, maxLeadVisita: 0 },
    expect: 'win',
  },
  {
    name: 'Ipswich vs Chelsea 0-4 · X2 en prosa + Over 1.5',
    sel: {
      mercado: 'Chelsea Gana o Empata y Más de 1.5 goles',
      local: { nombre: 'Ipswich', corto: 'IPS' },
      visitante: { nombre: 'Chelsea', corto: 'CHE' },
    },
    score: { state: 'post', deporte: 'futbol', scoreLocal: 0, scoreVisitante: 4, maxLeadLocal: 0, maxLeadVisita: 4 },
    expect: 'win',
  },
  {
    name: 'Man City vs Spurs 1-2 · Alias Tottenham Gana',
    sel: {
      mercado: 'Tottenham Hotspur Gana',
      local: { nombre: 'Man City', corto: 'MCI' },
      visitante: { nombre: 'Spurs', corto: 'TOT' },
    },
    score: { state: 'post', deporte: 'futbol', scoreLocal: 1, scoreVisitante: 2, maxLeadLocal: 0, maxLeadVisita: 1 },
    expect: 'win',
  },
  {
    name: 'C Palace vs Nottm Forest 1-1 · Nottingham Forest X2',
    sel: {
      mercado: 'Nottingham Forest X2',
      local: { nombre: 'C Palace', corto: 'CRY' },
      visitante: { nombre: 'Nottm Forest', corto: 'NFO' },
    },
    score: { state: 'post', deporte: 'futbol', scoreLocal: 1, scoreVisitante: 1, maxLeadLocal: 1, maxLeadVisita: 0 },
    expect: 'win',
  },
  {
    name: 'NBA · 1H Spread -5.5 sin nombre (respaldo por nota)',
    sel: {
      mercado: '1H Spread -5.5',
      local: { nombre: 'Celtics', corto: 'BOS' },
      visitante: { nombre: 'Cavaliers', corto: 'CLE' },
      nota: 'Boston domina primeros cuartos en casa.',
    },
    score: {
      state: 'post',
      deporte: 'nba',
      scoreLocal: 118,
      scoreVisitante: 105,
      firstHalfLocal: 62,
      firstHalfVisitante: 51,
      maxLeadLocal: 15,
      maxLeadVisita: 2,
    },
    expect: 'win',
  },
  {
    name: 'NBA · Thunder vs Bucks · Under 226.5 pts',
    sel: {
      mercado: 'Under 226.5 pts (-112)',
      local: { nombre: 'Thunder', corto: 'OKC' },
      visitante: { nombre: 'Bucks', corto: 'MIL' },
    },
    score: { state: 'post', deporte: 'nba', scoreLocal: 110, scoreVisitante: 102, maxLeadLocal: 12, maxLeadVisita: 3 },
    expect: 'win',
  },
  {
    name: 'NBA · SA alias corto · San Antonio Spurs ML',
    sel: {
      mercado: 'SA Spurs ML (-135)',
      local: { nombre: 'Spurs', corto: 'SAS' },
      visitante: { nombre: 'Bulls', corto: 'CHI' },
    },
    score: { state: 'post', deporte: 'nba', scoreLocal: 116, scoreVisitante: 109, maxLeadLocal: 10, maxLeadVisita: 4 },
    expect: 'win',
  },
]

for (const tc of cases) {
  const res = evaluateSelection(tc.sel, tc.score)
  assert.equal(res.status, tc.expect, `FALLÓ "${tc.name}": esperado=${tc.expect}, obtenido=${res.status}`)
}

// Verificar que totales puros nunca se contaminan con nota/edge
assert.equal(isPureTotalMarket('Más de 2.5 goles'), true)
assert.equal(isPureTotalMarket('Under 226.5 pts (-112)'), true)
assert.equal(isPureTotalMarket('Benfica o Empate y Más de 1.5 goles'), false)
assert.equal(
  detectPickedSide(
    'Más de 2.5 goles',
    {
      local: { nombre: 'Aston Villa', corto: 'AVL' },
      visitante: { nombre: 'Liverpool', corto: 'LIV' },
      nota: 'Liverpool anota mucho',
    },
    { allowNoteFallback: true },
  ),
  null,
)

// Barrido completo sobre TODO el historial real guardado
const histPath = path.resolve(process.cwd(), 'public/data/historial_boletos.json')
if (fs.existsSync(histPath)) {
  const historial = JSON.parse(fs.readFileSync(histPath, 'utf8'))
  let totalLegs = 0
  const unknowns = []
  for (const day of historial) {
    const check = (ticket, label) => {
      for (const sel of ticket?.selecciones || []) {
        totalLegs += 1
        const isNba = sel.deporte === 'NBA' || String(sel.partidoId || '').startsWith('nba-')
        const fakeScore = isNba
          ? { state: 'post', deporte: 'nba', scoreLocal: 112, scoreVisitante: 104, firstHalfLocal: 58, firstHalfVisitante: 51, maxLeadLocal: 10, maxLeadVisita: 4 }
          : { state: 'post', deporte: 'futbol', scoreLocal: 2, scoreVisitante: 1, firstHalfLocal: 1, firstHalfVisitante: 0, maxLeadLocal: 2, maxLeadVisita: 0 }
        const res = evaluateSelection(sel, fakeScore)
        if (res.status === 'unknown') {
          unknowns.push(`${day.fecha} ${label}: ${sel.mercado} (${sel.local?.nombre} vs ${sel.visitante?.nombre})`)
        }
      }
    }
    check(day.futbol?.dobleSegura, 'F.Doble')
    check(day.futbol?.combinada1, 'F.C1')
    check(day.futbol?.combinada2, 'F.C2')
    check(day.nba?.dobleSegura, 'N.Doble')
    check(day.nba?.combinada1, 'N.C1')
    check(day.nba?.combinada2, 'N.C2')
    check(day.parleySonador, 'Sonador')
    check(day.parleySonadorCombinado, 'SGP')
  }
  assert.equal(unknowns.length, 0, `Patas sin evaluar en historial:\n- ${unknowns.join('\n- ')}`)
  console.log(`✅ Evaluador OK: ${cases.length} casos críticos + ${totalLegs} patas históricas (0 sin evaluar).`)
} else {
  console.log(`✅ Evaluador OK: ${cases.length} casos críticos.`)
}
