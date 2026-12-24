const taxRate = Number(process.env.TAX_RATE ?? '0.10');
if (!Number.isFinite(taxRate) || taxRate < 0 || taxRate > 1) {
  throw new Error('[Hotel Gema] TAX_RATE debe ser un número entre 0 y 1, por ejemplo 0.19.');
}

export const config = {
  taxRate,
  timeZone: process.env.HOTEL_TIMEZONE || 'America/Bogota',
};
