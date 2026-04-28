export type SupplementId = 'caffeine' | 'creatine' | 'protein' | 'melatonin' | 'magnesium' | 'electrolytes' | 'bcaa';

export interface SupplementDefinition {
  id: SupplementId;
  name: string;
  category: string;
  unit: string;
  bioavailability: number;
  halfLifeHours: number;
  absorptionRatePerHour: number;
  volumeDistributionL: number;
  onsetHours: number;
  peakHours: number;
  sleepDisruptionThreshold?: number;
  workoutAlignment?: 'pre' | 'post' | 'daily' | 'evening' | 'hydration';
  notes: string;
}

export interface DoseEvent {
  id: string;
  supplementId: SupplementId;
  amount: number;
  timeMinutes: number;
  form?: string;
  fedState?: 'fasted' | 'fed';
}

export interface WorkoutEvent {
  id: string;
  type: string;
  intensity: 'low' | 'moderate' | 'high';
  startMinutes: number;
  durationMinutes: number;
}

export interface SleepSchedule {
  bedtimeMinutes: number;
  wakeMinutes: number;
}

export interface PlannerSchedule {
  doses: DoseEvent[];
  workouts: WorkoutEvent[];
  sleep: SleepSchedule;
  weightKg?: number;
}

export interface CurvePoint {
  minute: number;
  hour: number;
  concentrations: Record<string, number>;
  totalSignal: number;
}

export interface PkOptions {
  horizonHours?: number;
  stepMinutes?: number;
}

export interface Warning {
  severity: 'info' | 'caution' | 'risk';
  title: string;
  detail: string;
  relatedIds: string[];
}

export interface Recommendation {
  title: string;
  detail: string;
  rationale: string;
}

export interface AnalysisResult {
  curve: CurvePoint[];
  warnings: Warning[];
  recommendations: Recommendation[];
  sleepCompatibilityScore: number;
  recoveryScore: number;
  aucBySupplement: Record<string, number>;
  peakBySupplement: Record<string, { value: number; minute: number }>;
}
