import * as assert from 'assert';
import { analyzeSchedule, createSampleSchedule } from '../../domain/analyzer';
import { SUPPLEMENTS, listSupplements } from '../../domain/presets';
import { auc, clockToMinutes, concentrationAtHours, eliminationRate, generateCurve, minutesToClock, peak, residualAmount } from '../../domain/pk';
import { PlannerSchedule } from '../../domain/types';

suite('ADME pure pharmacokinetic engine', () => {
  test('preset database includes required supplement definitions', () => {
    const ids = listSupplements().map((s) => s.id).sort();
    for (const id of ['caffeine', 'creatine', 'protein', 'melatonin', 'magnesium', 'electrolytes']) {
      assert.ok(ids.includes(id as any), `missing ${id}`);
    }
    assert.ok(SUPPLEMENTS.caffeine.halfLifeHours > SUPPLEMENTS.melatonin.halfLifeHours);
  });

  test('elimination rate is ln(2) divided by half-life', () => {
    const ke = eliminationRate(5.5);
    assert.ok(Math.abs(ke - Math.log(2) / 5.5) < 1e-12);
  });

  test('half-life residual halves the dose after one half-life', () => {
    const residual = residualAmount(SUPPLEMENTS.caffeine, 100, SUPPLEMENTS.caffeine.halfLifeHours);
    assert.ok(Math.abs(residual - 50) < 1e-9);
  });

  test('one-compartment absorption curve rises then decays', () => {
    const def = SUPPLEMENTS.caffeine;
    const early = concentrationAtHours(def, 100, 0.25);
    const nearPeak = concentrationAtHours(def, 100, 1.25);
    const late = concentrationAtHours(def, 100, 12);
    assert.ok(early > 0, 'early concentration should be positive');
    assert.ok(nearPeak > early, 'near peak should exceed onset concentration');
    assert.ok(late < nearPeak, 'late concentration should decay');
  });

  test('curve generation superposes multiple same-substance events', () => {
    const single = generateCurve([{ id: 'a', supplementId: 'caffeine', amount: 100, timeMinutes: 8 * 60 }], { horizonHours: 12, stepMinutes: 60 });
    const stacked = generateCurve([
      { id: 'a', supplementId: 'caffeine', amount: 100, timeMinutes: 8 * 60 },
      { id: 'b', supplementId: 'caffeine', amount: 100, timeMinutes: 8 * 60 }
    ], { horizonHours: 12, stepMinutes: 60 });
    const at10Single = single.find((p) => p.minute === 10 * 60)?.concentrations.caffeine ?? 0;
    const at10Stacked = stacked.find((p) => p.minute === 10 * 60)?.concentrations.caffeine ?? 0;
    assert.ok(Math.abs(at10Stacked - at10Single * 2) < 1e-9);
  });

  test('AUC and peak are computed from generated curve points', () => {
    const points = generateCurve([{ id: 'a', supplementId: 'protein', amount: 30, timeMinutes: 9 * 60 }], { horizonHours: 24, stepMinutes: 30 });
    const area = auc(points, 'protein');
    const p = peak(points, 'protein');
    assert.ok(area > 0);
    assert.ok(p.value > 0);
    assert.ok(p.minute >= 9 * 60);
  });

  test('analysis flags late caffeine carryover at bedtime', () => {
    const schedule: PlannerSchedule = {
      sleep: { bedtimeMinutes: 22 * 60, wakeMinutes: 6 * 60 },
      workouts: [],
      doses: [{ id: 'late', supplementId: 'caffeine', amount: 160, timeMinutes: 16 * 60 }]
    };
    const result = analyzeSchedule(schedule);
    assert.ok(result.sleepCompatibilityScore < 100);
    assert.ok(result.warnings.some((w) => w.title.includes('Caffeine')));
  });

  test('recovery score improves with protein and electrolytes around a workout', () => {
    const base: PlannerSchedule = {
      sleep: { bedtimeMinutes: 22 * 60, wakeMinutes: 6 * 60 },
      workouts: [{ id: 'w', type: 'run', intensity: 'moderate', startMinutes: 18 * 60, durationMinutes: 60 }],
      doses: []
    };
    const improved: PlannerSchedule = {
      ...base,
      doses: [
        { id: 'e', supplementId: 'electrolytes', amount: 1, timeMinutes: 17 * 60 + 30 },
        { id: 'p', supplementId: 'protein', amount: 25, timeMinutes: 19 * 60 + 15 }
      ]
    };
    assert.ok(analyzeSchedule(improved).recoveryScore > analyzeSchedule(base).recoveryScore);
  });

  test('sample schedule produces warnings, recommendations, and PK summaries', () => {
    const result = analyzeSchedule(createSampleSchedule());
    assert.ok(result.curve.length >= 90);
    assert.ok(result.recommendations.length >= 3);
    assert.ok(Object.keys(result.aucBySupplement).length >= 5);
  });

  test('clock conversion round-trips valid 24-hour times', () => {
    assert.strictEqual(clockToMinutes('21:30'), 1290);
    assert.strictEqual(minutesToClock(1290), '21:30');
    assert.strictEqual(minutesToClock(24 * 60 + 15), '00:15');
  });
});
