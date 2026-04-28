import { SUPPLEMENTS } from './presets';
import { CurvePoint, DoseEvent, PkOptions, SupplementDefinition } from './types';

export function eliminationRate(halfLifeHours: number): number {
  if (halfLifeHours <= 0) {
    throw new Error('halfLifeHours must be positive');
  }
  return Math.log(2) / halfLifeHours;
}

export function concentrationAtHours(def: SupplementDefinition, amount: number, elapsedHours: number): number {
  if (elapsedHours <= 0 || amount <= 0) {
    return 0;
  }
  const ka = def.absorptionRatePerHour;
  const ke = eliminationRate(def.halfLifeHours);
  const f = def.bioavailability;
  const vd = def.volumeDistributionL;
  if (Math.abs(ka - ke) < 1e-9) {
    return (amount * f / vd) * ka * elapsedHours * Math.exp(-ke * elapsedHours);
  }
  const value = (amount * f * ka) / (vd * (ka - ke)) * (Math.exp(-ke * elapsedHours) - Math.exp(-ka * elapsedHours));
  return Math.max(0, value);
}

export function residualAmount(def: SupplementDefinition, amount: number, elapsedHours: number): number {
  if (elapsedHours <= 0 || amount <= 0) {
    return elapsedHours === 0 ? amount : 0;
  }
  return amount * Math.pow(0.5, elapsedHours / def.halfLifeHours);
}

export function minutesToClock(minutes: number): string {
  const normalized = ((Math.round(minutes) % 1440) + 1440) % 1440;
  const h = Math.floor(normalized / 60);
  const m = normalized % 60;
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
}

export function clockToMinutes(clock: string): number {
  const match = /^(\d{1,2}):(\d{2})$/.exec(clock.trim());
  if (!match) {
    throw new Error(`Invalid clock time: ${clock}`);
  }
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) {
    throw new Error(`Clock time out of range: ${clock}`);
  }
  return hours * 60 + minutes;
}

export function generateCurve(doses: DoseEvent[], options: PkOptions = {}): CurvePoint[] {
  const horizonHours = options.horizonHours ?? 24;
  const stepMinutes = options.stepMinutes ?? 30;
  if (horizonHours <= 0 || stepMinutes <= 0) {
    throw new Error('horizonHours and stepMinutes must be positive');
  }
  const points: CurvePoint[] = [];
  for (let minute = 0; minute <= horizonHours * 60; minute += stepMinutes) {
    const concentrations: Record<string, number> = {};
    let totalSignal = 0;
    for (const dose of doses) {
      const def = SUPPLEMENTS[dose.supplementId];
      const elapsed = (minute - dose.timeMinutes) / 60;
      const c = concentrationAtHours(def, dose.amount, elapsed);
      concentrations[dose.supplementId] = (concentrations[dose.supplementId] ?? 0) + c;
    }
    for (const value of Object.values(concentrations)) {
      totalSignal += value;
    }
    points.push({ minute, hour: minute / 60, concentrations, totalSignal });
  }
  return points;
}

export function auc(points: CurvePoint[], supplementId: string): number {
  if (points.length < 2) {
    return 0;
  }
  let area = 0;
  for (let i = 1; i < points.length; i += 1) {
    const prev = points[i - 1];
    const curr = points[i];
    const dt = (curr.minute - prev.minute) / 60;
    const a = prev.concentrations[supplementId] ?? 0;
    const b = curr.concentrations[supplementId] ?? 0;
    area += ((a + b) / 2) * dt;
  }
  return area;
}

export function peak(points: CurvePoint[], supplementId: string): { value: number; minute: number } {
  return points.reduce((best, point) => {
    const value = point.concentrations[supplementId] ?? 0;
    return value > best.value ? { value, minute: point.minute } : best;
  }, { value: 0, minute: 0 });
}
