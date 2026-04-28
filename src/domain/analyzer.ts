import { SUPPLEMENTS } from './presets';
import { auc, generateCurve, minutesToClock, peak, residualAmount } from './pk';
import { AnalysisResult, DoseEvent, PlannerSchedule, Recommendation, Warning } from './types';

function isWithinWindow(minute: number, start: number, end: number): boolean {
  return minute >= start && minute <= end;
}

export function analyzeSchedule(schedule: PlannerSchedule): AnalysisResult {
  const curve = generateCurve(schedule.doses, { horizonHours: 24, stepMinutes: 15 });
  const warnings: Warning[] = [];
  const recommendations: Recommendation[] = [];
  const supplementIds = Array.from(new Set(schedule.doses.map((d) => d.supplementId)));

  const bedtime = schedule.sleep.bedtimeMinutes;
  for (const dose of schedule.doses.filter((d) => d.supplementId === 'caffeine')) {
    const def = SUPPLEMENTS.caffeine;
    const elapsedAtBed = (bedtime - dose.timeMinutes + 1440) % 1440 / 60;
    const residual = residualAmount(def, dose.amount, elapsedAtBed);
    if (residual >= (def.sleepDisruptionThreshold ?? 25)) {
      warnings.push({
        severity: 'risk',
        title: 'Caffeine may still be active at bedtime',
        detail: `${Math.round(residual)} ${def.unit} equivalent remains near ${minutesToClock(bedtime)} from the ${minutesToClock(dose.timeMinutes)} dose. Consider moving stimulant intake earlier or lowering late-day exposure with clinician guidance.`,
        relatedIds: [dose.id]
      });
    }
    if (dose.timeMinutes > 14 * 60) {
      recommendations.push({
        title: 'Move caffeine earlier for sleep compatibility',
        detail: `Your ${minutesToClock(dose.timeMinutes)} caffeine event is late relative to a ${minutesToClock(bedtime)} bedtime.`,
        rationale: 'Caffeine half-life is modeled at 5.5 hours; afternoon servings can persist into sleep time.'
      });
    }
  }

  for (const workout of schedule.workouts) {
    const proteinHit = schedule.doses.some((dose) => {
      if (dose.supplementId !== 'protein' && dose.supplementId !== 'bcaa') {
        return false;
      }
      return isWithinWindow(dose.timeMinutes, workout.startMinutes, workout.startMinutes + workout.durationMinutes + 120);
    });
    if (!proteinHit) {
      warnings.push({
        severity: 'caution',
        title: 'Recovery nutrition window appears empty',
        detail: `No protein/BCAA event was modeled from workout start (${minutesToClock(workout.startMinutes)}) through two hours post-workout.`,
        relatedIds: [workout.id]
      });
      recommendations.push({
        title: 'Add recovery nutrition near training',
        detail: 'Model a protein-containing meal or shake within the post-workout window if it fits your diet plan.',
        rationale: 'The planner scores amino-acid availability during the first two hours after exercise.'
      });
    }

    const preCaffeine = schedule.doses.some((dose) => dose.supplementId === 'caffeine' && isWithinWindow(dose.timeMinutes, workout.startMinutes - 75, workout.startMinutes + 10));
    if (!preCaffeine) {
      recommendations.push({
        title: 'Check pre-workout alignment',
        detail: `No caffeine/pre-workout event peaks around the ${minutesToClock(workout.startMinutes)} workout.`,
        rationale: 'The sample caffeine curve peaks around one hour after intake. This is visualization only, not a recommendation to use stimulants.'
      });
    }
  }

  const creatineDoses = schedule.doses.filter((d) => d.supplementId === 'creatine');
  if (creatineDoses.length > 0) {
    recommendations.push({
      title: 'Creatine is modeled as consistency-first',
      detail: `Detected ${creatineDoses.length} creatine event(s). Interpret the acute curve as gut/blood appearance, not the primary benefit signal.`,
      rationale: 'Creatine effects depend mostly on repeated use and muscle saturation rather than exact same-day peak.'
    });
  }

  const eveningMelatonin = schedule.doses.filter((d) => d.supplementId === 'melatonin');
  for (const dose of eveningMelatonin) {
    const diff = bedtime - dose.timeMinutes;
    if (diff < 15 || diff > 180) {
      warnings.push({
        severity: 'info',
        title: 'Melatonin timing is outside the sample bedtime window',
        detail: `The melatonin event at ${minutesToClock(dose.timeMinutes)} is ${Math.abs(diff)} minutes from bedtime. Timing can be more important than amount; consult a clinician.`,
        relatedIds: [dose.id]
      });
    }
  }

  const stimulantNearSleep = schedule.doses
    .filter((d) => d.supplementId === 'caffeine')
    .reduce((sum, dose) => sum + residualAmount(SUPPLEMENTS.caffeine, dose.amount, ((bedtime - dose.timeMinutes + 1440) % 1440) / 60), 0);
  const sleepCompatibilityScore = Math.max(0, Math.round(100 - stimulantNearSleep * 1.2));

  const recoveryScore = computeRecoveryScore(schedule);
  const aucBySupplement: Record<string, number> = {};
  const peakBySupplement: Record<string, { value: number; minute: number }> = {};
  for (const id of supplementIds) {
    aucBySupplement[id] = auc(curve, id);
    peakBySupplement[id] = peak(curve, id);
  }

  return { curve, warnings, recommendations, sleepCompatibilityScore, recoveryScore, aucBySupplement, peakBySupplement };
}

function computeRecoveryScore(schedule: PlannerSchedule): number {
  if (schedule.workouts.length === 0) {
    return 100;
  }
  let score = 0;
  for (const workout of schedule.workouts) {
    let workoutScore = 40;
    const end = workout.startMinutes + workout.durationMinutes;
    const hasProtein = schedule.doses.some((dose) => (dose.supplementId === 'protein' || dose.supplementId === 'bcaa') && isWithinWindow(dose.timeMinutes, end - 30, end + 120));
    const hasHydration = schedule.doses.some((dose) => dose.supplementId === 'electrolytes' && isWithinWindow(dose.timeMinutes, workout.startMinutes - 60, end + 60));
    const hasMagnesiumEvening = schedule.doses.some((dose) => dose.supplementId === 'magnesium' && dose.timeMinutes >= 17 * 60);
    if (hasProtein) workoutScore += 35;
    if (hasHydration) workoutScore += 15;
    if (hasMagnesiumEvening) workoutScore += 10;
    score += Math.min(100, workoutScore);
  }
  return Math.round(score / schedule.workouts.length);
}

export function createSampleSchedule(): PlannerSchedule {
  return {
    weightKg: 75,
    sleep: { bedtimeMinutes: 22 * 60, wakeMinutes: 6 * 60 + 30 },
    workouts: [{ id: 'w1', type: 'strength training', intensity: 'high', startMinutes: 17 * 60 + 30, durationMinutes: 75 }],
    doses: [
      { id: 'd1', supplementId: 'caffeine', amount: 120, timeMinutes: 8 * 60, form: 'coffee', fedState: 'fed' },
      { id: 'd2', supplementId: 'creatine', amount: 5, timeMinutes: 8 * 60 + 30, form: 'powder', fedState: 'fed' },
      { id: 'd3', supplementId: 'caffeine', amount: 80, timeMinutes: 15 * 60, form: 'coffee', fedState: 'fed' },
      { id: 'd4', supplementId: 'electrolytes', amount: 1, timeMinutes: 17 * 60, form: 'drink' },
      { id: 'd5', supplementId: 'protein', amount: 30, timeMinutes: 19 * 60, form: 'shake', fedState: 'fed' },
      { id: 'd6', supplementId: 'magnesium', amount: 200, timeMinutes: 21 * 60, form: 'capsule' },
      { id: 'd7', supplementId: 'melatonin', amount: 1, timeMinutes: 21 * 60 + 30, form: 'tablet' }
    ]
  };
}
