import Decimal, { type DecimalSource } from 'break_eternity.js';

export type { DecimalSource };
export { Decimal };

const EPSILON = 1e-9;

export function D(value: DecimalSource): Decimal {
  if (value instanceof Decimal) {
    return Decimal.isFinite(value) && !Number.isNaN(value.mag) ? value : Decimal.dZero;
  }
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return Decimal.dZero;
    return new Decimal(value);
  }
  try {
    const parsed = new Decimal(value);
    if (Number.isNaN(parsed.mag)) return Decimal.dZero;
    return parsed;
  } catch {
    return Decimal.dZero;
  }
}

export function softcap(
  value: Decimal,
  start: DecimalSource,
  power: number,
): Decimal {
  const startDec = D(start);
  if (value.lte(startDec)) return value;
  return startDec.mul(value.div(startDec).pow(power));
}

export function singleCost(
  baseCost: number,
  growth: number,
  boughtCount: number,
  discountMult = 1,
): Decimal {
  const safeCount = Math.max(0, Math.floor(boughtCount));
  return D(baseCost).mul(discountMult).mul(D(growth).pow(safeCount));
}

export function bulkCost(
  baseCost: number,
  growth: number,
  boughtCount: number,
  count: number,
  discountMult = 1,
): Decimal {
  const n = Math.floor(count);
  if (n <= 0) return Decimal.dZero;
  if (n === 1) return singleCost(baseCost, growth, boughtCount, discountMult);

  const first = singleCost(baseCost, growth, boughtCount, discountMult);
  const r = D(growth);
  if (Math.abs(growth - 1) < 1e-12) {
    return first.mul(n);
  }
  return first.mul(r.pow(n).sub(1)).div(r.sub(1));
}

export function maxBuy(
  baseCost: number,
  growth: number,
  boughtCount: number,
  currency: Decimal,
  discountMult = 1,
): number {
  if (currency.lte(0)) return 0;

  const first = singleCost(baseCost, growth, boughtCount, discountMult);
  if (currency.lt(first)) return 0;

  const r = D(growth);
  const rMinusOne = r.sub(1);

  if (rMinusOne.abs().lt(1e-12)) {
    let n = Math.floor(currency.div(first).toNumber() + EPSILON);
    if (!Number.isFinite(n) || n < 0) n = 0;
    while (n > 0 && bulkCost(baseCost, growth, boughtCount, n, discountMult).gt(currency)) {
      n -= 1;
    }
    while (bulkCost(baseCost, growth, boughtCount, n + 1, discountMult).lte(currency)) {
      n += 1;
    }
    return n;
  }

  // n = floor( ln(1 + currency * (r - 1) / first) / ln(r) + EPSILON )
  const ratio = currency.mul(rMinusOne).div(first).add(1);
  if (ratio.lte(1)) return 0;

  const lnRatio = ratio.ln().toNumber();
  const lnGrowth = r.ln().toNumber();

  let n = Math.floor(lnRatio / lnGrowth + EPSILON);
  if (!Number.isFinite(n) || n < 0) n = 0;

  // Guard against floating-point edge rounding across huge exponents
  let safety = 0;
  while (
    n > 0 &&
    safety < 16 &&
    bulkCost(baseCost, growth, boughtCount, n, discountMult).gt(currency)
  ) {
    n -= 1;
    safety += 1;
  }
  safety = 0;
  while (
    safety < 16 &&
    bulkCost(baseCost, growth, boughtCount, n + 1, discountMult).lte(currency)
  ) {
    n += 1;
    safety += 1;
  }

  return n;
}

const BYTE_UNITS: readonly { unit: string; threshold: number }[] = [
  { unit: 'YB', threshold: 1e24 },
  { unit: 'ZB', threshold: 1e21 },
  { unit: 'EB', threshold: 1e18 },
  { unit: 'PB', threshold: 1e15 },
  { unit: 'TB', threshold: 1e12 },
  { unit: 'GB', threshold: 1e9 },
  { unit: 'MB', threshold: 1e6 },
  { unit: 'KB', threshold: 1e3 },
];

export function formatBytes(value: Decimal, decimals = 2): string {
  const d = D(value);
  if (d.lte(0)) return '0 B';

  const exp = d.log10().toNumber();
  if (exp >= 27 || !Number.isFinite(exp)) {
    return `${formatScientific(d, decimals)} B`;
  }

  const num = d.toNumber();
  if (num < 1000) {
    if (num < 10 && Math.abs(num - Math.round(num)) > 0.05) {
      return `${num.toFixed(1)} B`;
    }
    return `${Math.floor(num + EPSILON)} B`;
  }

  for (const { unit, threshold } of BYTE_UNITS) {
    if (num >= threshold) {
      const scaled = num / threshold;
      const digits = scaled >= 100 ? 1 : scaled >= 10 ? 2 : decimals;
      return `${scaled.toFixed(digits)} ${unit}`;
    }
  }

  return `${Math.floor(num + EPSILON)} B`;
}

export function formatRate(bps: Decimal): string {
  const d = D(bps);
  if (d.lte(0)) return '0 B/s';
  if (d.lt(1000)) {
    const n = d.toNumber();
    if (n < 100 && Math.abs(n - Math.round(n)) > 0.01) {
      return `${n.toFixed(1)} B/s`;
    }
    return `${Math.round(n)} B/s`;
  }
  return `${formatBytes(d)}/s`;
}

export function formatScientific(value: Decimal, decimals = 2): string {
  const d = D(value);
  if (d.eq(0)) return '0';
  const sign = d.sign < 0 ? '-' : '';
  const abs = d.abs();
  const expDecimal = abs.log10();
  if (expDecimal.gte(1e6)) {
    return `${sign}1e${Math.floor(expDecimal.toNumber()).toLocaleString('en-US')}`;
  }
  const exp = Math.floor(expDecimal.toNumber() + EPSILON);
  const mantissa = abs.div(Decimal.pow10(exp)).toNumber();
  if (mantissa >= 9.995) {
    return `${sign}${(1).toFixed(decimals)}e${exp + 1}`;
  }
  return `${sign}${mantissa.toFixed(decimals)}e${exp}`;
}

export function formatNumber(value: Decimal | number): string {
  const d = value instanceof Decimal ? value : D(value);
  if (d.eq(0)) return '0';
  const abs = d.abs();
  if (abs.lt(1e6)) {
    const n = d.toNumber();
    if (Number.isInteger(n)) return n.toLocaleString('en-US');
    return n.toLocaleString('en-US', { maximumFractionDigits: 2 });
  }
  if (abs.lt(1e12)) {
    const n = d.toNumber();
    if (abs.gte(1e9)) return `${(n / 1e9).toFixed(2)}B`;
    return `${(n / 1e6).toFixed(2)}M`;
  }
  return formatScientific(d, 2);
}

export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  const remS = s % 60;
  if (m < 60) return remS > 0 ? `${m}m ${remS}s` : `${m}m`;
  const h = Math.floor(m / 60);
  const remM = m % 60;
  if (h < 24) return remM > 0 ? `${h}h ${remM}m` : `${h}h`;
  const d = Math.floor(h / 24);
  const remH = h % 24;
  return remH > 0 ? `${d}d ${remH}h` : `${d}d`;
}
