import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { PageHeader } from '../components/ui';
import { useHotel } from '../lib/context';
import { money, monthName, monthShort, percent, plural } from '../lib/format';
import { monthOf, monthStats, nextMonth, previousMonth } from '../lib/hotel';

export function ReportesScreen() {
  const { data } = useHotel();
  const thisMonth = monthOf(data.today);
  const [month, setMonth] = useState(thisMonth);

  const months = [thisMonth];
  while (months.length < 12) months.unshift(previousMonth(months[0]));
  const year = months.map((m) => monthStats(m, data));
  const stats = monthStats(month, data);
  const end = nextMonth(month);

  const localMonth = new Intl.DateTimeFormat('en-CA', { timeZone: data.timeZone, year: 'numeric', month: '2-digit' });
  const extras = data.charges
    .filter((c) => !c.voided && localMonth.format(new Date(c.created_at)) === month.slice(0, 7))
    .reduce((s, c) => s + c.subtotal, 0);

  const arrivals = data.reservations.filter((r) => r.status !== 'cancelada' && r.check_in >= month && r.check_in < end);
  const origins = [...new Set(arrivals.map((r) => r.origin))]
    .map((origin) => ({ origin, count: arrivals.filter((r) => r.origin === origin).length }))
    .sort((a, b) => b.count - a.count);
  const title = monthName(month);

  return (
    <>
      <PageHeader title="Reportes" subtitle="Según las reservas confirmadas y los consumos, sin impuestos">
        <button className="btn btn-plain px-3" aria-label="Mes anterior" disabled={month <= months[0]} onClick={() => setMonth(previousMonth(month))}><ChevronLeft size={20} aria-hidden /></button>
        <span className="min-w-40 text-center font-display text-lg font-bold">{title[0].toUpperCase() + title.slice(1)}</span>
        <button className="btn btn-plain px-3" aria-label="Mes siguiente" disabled={month >= thisMonth} onClick={() => setMonth(nextMonth(month))}><ChevronRight size={20} aria-hidden /></button>
      </PageHeader>

      <dl className="mb-8 grid grid-cols-2 gap-x-6 gap-y-6 lg:grid-cols-4">
        <Stat label="Ocupación" value={percent(stats.occupancy)} note={`${stats.nights} de ${stats.available} noches`} />
        <Stat label="Ingresos" value={money(stats.lodging + extras)} note={`${money(stats.lodging)} de alojamiento y ${money(extras)} de consumos`} />
        <Stat label="Tarifa media (ADR)" value={money(stats.adr)} note="Por noche vendida" />
        <Stat label="RevPAR" value={money(stats.revpar)} note="Alojamiento por noche disponible" />
      </dl>

      <div className="grid items-start gap-6 lg:grid-cols-[2fr_1fr]">
        <section className="panel p-5">
          <h2 className="text-lg">Ocupación por mes</h2>
          <p className="mb-5 text-muted">Toca un mes para ver su detalle.</p>
          <div className="relative">
            <div aria-hidden className="absolute inset-x-0 top-0 h-52">
              {[0, 0.5].map((t) => <div key={t} className="absolute inset-x-0 border-t border-line" style={{ top: `${t * 100}%` }}><span className="text-xs text-muted">{t ? '50 %' : '100 %'}</span></div>)}
            </div>
            <div className="relative flex gap-1 pl-10 sm:gap-2">
              {year.map((m) => (
                <button
                  key={m.month} onClick={() => setMonth(m.month)} aria-pressed={m.month === month}
                  aria-label={`${monthName(m.month)}: ${percent(m.occupancy)} de ocupación`}
                  className="group relative flex-1 text-center text-xs text-muted sm:text-sm"
                >
                  <span className="flex h-52 items-end justify-center border-b border-muted">
                    <span
                      className={`w-full max-w-6 rounded-t-[4px] ${m.month === month ? 'bg-pine' : 'bg-[#4fae8f] group-hover:bg-emerald'}`}
                      style={{ height: `${m.occupancy * 100}%` }}
                    />
                  </span>
                  <span className={`mt-1.5 block ${m.month === month ? 'font-bold text-ink' : ''}`}>{monthShort(m.month)}</span>
                  <span className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 rounded bg-ink px-2 py-1 whitespace-nowrap text-white group-hover:block group-focus-visible:block">
                    {percent(m.occupancy)}, {money(m.lodging)}
                  </span>
                </button>
              ))}
            </div>
          </div>
          <details className="mt-4">
            <summary className="py-2 font-semibold text-emerald">Ver en tabla</summary>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead><tr>{['Mes', 'Ocupación', 'Alojamiento', 'ADR', 'RevPAR'].map((h) => <th key={h} className="th">{h}</th>)}</tr></thead>
                <tbody className="divide-y divide-line">
                  {[...year].reverse().map((m) => (
                    <tr key={m.month}>
                      <td className="td">{monthName(m.month)}</td><td className="td">{percent(m.occupancy)}</td>
                      <td className="td">{money(m.lodging)}</td><td className="td">{money(m.adr)}</td><td className="td">{money(m.revpar)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </section>

        <section className="panel p-5">
          <h2 className="text-lg">De dónde llegan</h2>
          <p className="mb-5 text-muted">{plural(arrivals.length, 'reserva', 'reservas')} con llegada en el mes</p>
          <ul className="space-y-4">
            {origins.map((o) => (
              <li key={o.origin}>
                <p className="mb-1 flex justify-between"><span>{o.origin}</span><span className="font-semibold tabular-nums">{o.count}</span></p>
                <div className="h-2.5"><div className="h-full rounded-r-[4px] bg-emerald" style={{ width: `${(o.count / origins[0].count) * 100}%` }} /></div>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}

const Stat = ({ label, value, note }: { label: string; value: string; note: string }) => (
  <div>
    <dt className="font-semibold">{label}</dt>
    <dd className="font-display text-3xl font-extrabold sm:text-4xl tracking-tight tabular-nums">{value}</dd>
    <dd className="text-sm text-muted">{note}</dd>
  </div>
);
