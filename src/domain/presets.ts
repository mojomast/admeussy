import { SupplementDefinition, SupplementId } from './types';

export const SUPPLEMENTS: Record<SupplementId, SupplementDefinition> = {
  caffeine: {
    id: 'caffeine',
    name: 'Caffeine',
    category: 'stimulant',
    unit: 'mg',
    bioavailability: 0.99,
    halfLifeHours: 5.5,
    absorptionRatePerHour: 2.2,
    volumeDistributionL: 42,
    onsetHours: 0.25,
    peakHours: 1,
    sleepDisruptionThreshold: 25,
    workoutAlignment: 'pre',
    notes: 'Fast oral absorption; half-life varies widely by genetics, pregnancy, liver status, and medications.'
  },
  creatine: {
    id: 'creatine',
    name: 'Creatine monohydrate',
    category: 'ergogenic',
    unit: 'g',
    bioavailability: 0.95,
    halfLifeHours: 3,
    absorptionRatePerHour: 0.8,
    volumeDistributionL: 35,
    onsetHours: 1,
    peakHours: 2.5,
    workoutAlignment: 'daily',
    notes: 'Benefits are associated with muscle saturation over days/weeks more than acute spikes.'
  },
  protein: {
    id: 'protein',
    name: 'Protein / amino acids',
    category: 'recovery',
    unit: 'g',
    bioavailability: 0.9,
    halfLifeHours: 2.5,
    absorptionRatePerHour: 1.1,
    volumeDistributionL: 18,
    onsetHours: 0.4,
    peakHours: 1.5,
    workoutAlignment: 'post',
    notes: 'Represents amino-acid appearance after a generic protein serving; not a dosage recommendation.'
  },
  melatonin: {
    id: 'melatonin',
    name: 'Melatonin',
    category: 'sleep',
    unit: 'mg',
    bioavailability: 0.15,
    halfLifeHours: 0.75,
    absorptionRatePerHour: 2.8,
    volumeDistributionL: 35,
    onsetHours: 0.3,
    peakHours: 0.8,
    workoutAlignment: 'evening',
    notes: 'Timing-sensitive sleep signal; discuss use with a clinician, especially with medications.'
  },
  magnesium: {
    id: 'magnesium',
    name: 'Magnesium',
    category: 'mineral',
    unit: 'mg',
    bioavailability: 0.35,
    halfLifeHours: 10,
    absorptionRatePerHour: 0.45,
    volumeDistributionL: 25,
    onsetHours: 1,
    peakHours: 4,
    workoutAlignment: 'evening',
    notes: 'Absorption depends on salt form and gut tolerance; model uses conservative generic kinetics.'
  },
  electrolytes: {
    id: 'electrolytes',
    name: 'Electrolytes',
    category: 'hydration',
    unit: 'serving',
    bioavailability: 0.85,
    halfLifeHours: 4,
    absorptionRatePerHour: 1.5,
    volumeDistributionL: 20,
    onsetHours: 0.2,
    peakHours: 1,
    workoutAlignment: 'hydration',
    notes: 'Represents hydration support signal; individual sodium/potassium needs vary with sweat rate.'
  },
  bcaa: {
    id: 'bcaa',
    name: 'BCAA / EAA blend',
    category: 'recovery',
    unit: 'g',
    bioavailability: 0.9,
    halfLifeHours: 2,
    absorptionRatePerHour: 1.4,
    volumeDistributionL: 18,
    onsetHours: 0.25,
    peakHours: 1,
    workoutAlignment: 'post',
    notes: 'Optional amino-acid curve; whole-diet protein adequacy matters more than isolated timing.'
  }
};

export function getSupplement(id: SupplementId): SupplementDefinition {
  return SUPPLEMENTS[id];
}

export function listSupplements(): SupplementDefinition[] {
  return Object.values(SUPPLEMENTS);
}
