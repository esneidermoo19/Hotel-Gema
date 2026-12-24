const whole = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 0 });
const cents = new Intl.NumberFormat('es-CO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function money(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  const text = (Number.isInteger(rounded) ? whole : cents).format(Math.abs(rounded));
  return `${rounded < 0 ? '-' : ''}$${text}`;
}

export const percent = (ratio: number) => `${Math.round(ratio * 100)} %`;

// Las fechas AAAA-MM-DD se tratan en UTC: así nunca se corren un día según el equipo.
const utc = (date: string) => new Date(`${date}T00:00:00Z`);
const dateFormat = (options: Intl.DateTimeFormatOptions) => {
  const format = new Intl.DateTimeFormat('es', { ...options, timeZone: 'UTC' });
  return (date: string) => format.format(utc(date));
};

export const shortDate = dateFormat({ day: 'numeric', month: 'short' });
export const longDate = dateFormat({ weekday: 'long', day: 'numeric', month: 'long' });
export const weekday = dateFormat({ weekday: 'short' });
export const monthName = dateFormat({ month: 'long', year: 'numeric' });
export const monthShort = dateFormat({ month: 'short' });

export function addDays(date: string, days: number): string {
  const d = utc(date);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export const nightsBetween = (from: string, to: string) =>
  Math.round((utc(to).getTime() - utc(from).getTime()) / 86_400_000);

export function dateTime(iso: string, timeZone: string): string {
  return new Intl.DateTimeFormat('es', {
    day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone,
  }).format(new Date(iso));
}

export const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Para buscar sin que importen mayúsculas ni tildes. */
export const normalize = (text: string) =>
  text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

/** Lee un importe escrito a mano; NaN si está vacío o no es un número. */
export const parseAmount = (text: string) => (text.trim() === '' ? NaN : Number(text.replace(',', '.')));
