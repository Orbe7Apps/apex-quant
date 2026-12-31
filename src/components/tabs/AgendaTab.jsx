import React from 'react'
import { CalendarClock, ShieldCheck, Globe, CheckCircle2 } from 'lucide-react'

const SCHEDULE = [
  {
    horaVet: '7:30 AM VET',
    utc: '11:30 UTC',
    cron: '30 11 * * *',
    titulo: 'Estudio Inicial y Cartelera Oficial',
    desc: 'Con la calibración lista, descarga calendario oficial, cuotas estabilizadas (Fútbol y NBA temprana) y genera los boletos del día.',
    color: 'border-[#00C8FF]/45 text-[#00C8FF]',
  },
  {
    horaVet: '12:00 – 6:30 PM',
    utc: '16:00–22:30 UTC',
    cron: '0,30 16-22 * * *',
    titulo: 'Vigilante T-60 · NBA de Tarde',
    desc: 'Revisa cada 30 min y solo activa el análisis cuando un juego NBA de tarde está a 10–95 min de empezar (con parte médico oficial).',
    color: 'border-emerald-400/45 text-emerald-400',
  },
  {
    horaVet: '7:30 PM VET',
    utc: '23:30 UTC',
    cron: '30 23 * * *',
    titulo: 'Parte Médico Oficial · NBA (< 10:00 PM)',
    desc: 'Corre 30 min antes de los juegos de las 8:00 PM VET, conserva intactos los boletos de Fútbol y analiza solo los juegos antes de las 10:00 PM VET.',
    color: 'border-[#F59E0B]/45 text-amber-400',
  },
  {
    horaVet: '9:30 PM VET',
    utc: '01:30 UTC',
    cron: '30 1 * * *',
    titulo: 'Parte Médico Tardío · Costa Oeste (≥ 10:00 PM)',
    desc: 'Descarga el parte actualizado de lesiones y emite únicamente los boletos de los juegos tardíos NBA, fusionándolos sin tocar Fútbol ni los picks previos.',
    color: 'border-orange-400/45 text-orange-400',
  },
  {
    horaVet: '10:30 PM VET',
    utc: '02:30 UTC',
    cron: '30 2 * * *',
    titulo: 'Vigilante Inteligente de Bajas · NBA',
    desc: 'Compara ESPN contra la foto de las 9:30 PM (sin gastar IA si no cambia nada). Si una figura clave cambia de estado, re-evalúa ese partido automáticamente.',
    color: 'border-rose-400/45 text-rose-400',
  },
  {
    horaVet: '3:00 AM VET',
    utc: '07:00 UTC',
    cron: '0 7 * * *',
    titulo: 'Auditoría Post-Jornada y Calibración',
    desc: 'Solo audita juegos finalizados (incluidos costa oeste NBA y América), guarda lecciones con fallback de modelos y no emite boletos nuevos.',
    color: 'border-[#7C3AED]/55 text-purple-300',
  },
]

const CHECKLIST = [
  {
    titulo: 'Veto al -1.5 en fútbol',
    desc: 'Prohibido exigir victoria por 2+ goles si el rival defiende en bloque bajo o suele perder por margen mínimo. Usar Gana +1.5 goles, 1X, X2 o córners/remates.',
  },
  {
    titulo: 'Auditoría estricta de localía (1X vs X2)',
    desc: 'Local cubriendo empate = 1X. Visitante cubriendo empate = X2 o DNB (Empate No Acción).',
  },
  {
    titulo: 'Filtro de BTTS (Ambos Anotan)',
    desc: 'No confiar en rachas históricas si alguno de los dos equipos pierde a su goleador o referente ofensivo principal.',
  },
  {
    titulo: 'Veto NBA por traspasos recientes',
    desc: 'Ningún equipo con traspaso importante en su quinteto titular entra en Principal durante sus primeros 2–3 partidos de ajuste.',
  },
  {
    titulo: 'Protección 1H (1ra Mitad en NBA)',
    desc: 'Usar líneas 1H para evitar desplomes en el 4.° cuarto o garbage time en spreads mayores a -9.5.',
  },
  {
    titulo: 'Piso mínimo de valor (1X/X2/DNB ≥ 1.40 · ML ≥ -350)',
    desc: 'Bloquea 1X, X2 o DNB (Sin Empate) puros si su cuota real/derivada baja de 1.40 (-250). Para ML puro, el tope es -350.',
  },
  {
    titulo: 'Tope ±4.5 pts en totales NBA',
    desc: 'Las líneas alternativas Más de / Menos de no pueden alejarse más de 4.5 puntos del O/U oficial de referencia para evitar cuotas sin valor.',
  },
  {
    titulo: 'Anti-Trampa automático y unicidad',
    desc: 'Se bloquean por código paridad engañosa (favorito fuerte con récords iguales), doble B2B y bajas múltiples en ambos lados. No se repite partido en Principal/Conservadora/Agresiva/Múltiple (solo en SGP).',
  },
]

export function AgendaTab() {
  return (
    <div className="space-y-4">
      <section className="space-y-3">
        <div className="gq-stagger-fast grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {SCHEDULE.map((s) => (
            <div key={s.horaVet} className="gq-card rounded-[22px] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className={`font-mono-num text-base font-extrabold ${s.color.split(' ')[1]}`}>
                  {s.horaVet}
                </span>
                <div className="flex items-center gap-1.5 text-[10px] font-mono-num text-zinc-400">
                  <span className="rounded-full bg-white/[0.06] px-2 py-0.5">{s.utc}</span>
                  <span className="rounded-full bg-white/[0.04] px-2 py-0.5">
                    {s.cron}
                  </span>
                </div>
              </div>
              <h3 className="mt-2 text-sm font-bold text-white">{s.titulo}</h3>
              <p className="mt-1 text-xs leading-relaxed text-zinc-300/90">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="gq-card rounded-[22px] p-4 sm:p-5">
        <div className="mb-3 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 shrink-0 text-emerald-400" />
            <div>
              <h3 className="text-base font-extrabold text-white">
                Checklist Obligatorio Anti-Escudo y Anti-Ruido
              </h3>
              <p className="text-xs text-slate-400">
                Filtros previos a cada pronóstico.
              </p>
            </div>
          </div>
          <span className="mx-auto inline-flex items-center gap-1 rounded-full border border-[#F43F5E]/40 bg-[#F43F5E]/15 px-2.5 py-1 text-[10px] font-bold uppercase text-rose-300 sm:mx-0">
            <Globe className="h-3 w-3" /> Europa + Árabe + América
          </span>
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          {CHECKLIST.map((item, idx) => (
            <div
              key={item.titulo}
              className="flex items-start gap-3 rounded-2xl border border-white/8 bg-black/20 p-3.5"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#00C8FF]" />
              <div>
                <h4 className="text-xs font-bold text-white">
                  {idx + 1}. {item.titulo}
                </h4>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-300/85">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
