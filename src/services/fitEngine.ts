export type MeasurementUnit = 'cm' | 'in';
export type FitPreferenceType = 'Slim' | 'Regular' | 'Relaxed' | 'Oversized';
export type PreferredClothingSize = 'XS' | 'S' | 'M' | 'L' | 'XL' | 'XXL';

export interface PersonalFitProfile {
  unit: MeasurementUnit;
  heightCm: number;
  weightKg: number;
  chestCm: number;
  waistCm: number;
  hipCm: number;
  shoulderCm: number;
  sleeveCm: number;
  inseamCm: number;
  neckCm: number;
  footLengthCm: number;
  preferredSize: PreferredClothingSize;
  fitPreference: FitPreferenceType;
  photoConsentGranted: boolean;
  aiSilhouetteNotes?: string;
  updatedAt?: string;
}

export const DEFAULT_FIT_PROFILE: PersonalFitProfile = {
  unit: 'cm',
  heightCm: 175,
  weightKg: 70,
  chestCm: 98,
  waistCm: 81,
  hipCm: 96,
  shoulderCm: 45,
  sleeveCm: 63,
  inseamCm: 79,
  neckCm: 39,
  footLengthCm: 26.5,
  preferredSize: 'M',
  fitPreference: 'Regular',
  photoConsentGranted: false,
};

export function cmToInches(cm: number): number {
  return Math.round((cm / 2.54) * 10) / 10;
}

export function inchesToCm(inches: number): number {
  return Math.round(inches * 2.54 * 10) / 10;
}

export function formatMeasurement(cm: number, unit: MeasurementUnit): string {
  if (unit === 'in') {
    return `${cmToInches(cm)} in`;
  }
  return `${Math.round(cm * 10) / 10} cm`;
}

export interface RegionalSizeMatrix {
  topIN: string;
  topUS: string;
  topUK: string;
  topEU: string;
  bottomWaistIn: string;
  shoeIN: string;
  shoeUK: string;
  shoeUS: string;
  shoeEU: string;
  fitNote: string;
}

export function calculateRegionalSizes(profile: PersonalFitProfile): RegionalSizeMatrix {
  const easeAdjust =
    profile.fitPreference === 'Slim'
      ? -1.5
      : profile.fitPreference === 'Relaxed'
        ? 2.5
        : profile.fitPreference === 'Oversized'
          ? 5
          : 0;
  const effectiveChest = profile.chestCm + easeAdjust;

  let topIN = 'M (40)';
  let topUS = 'M';
  let topUK = 'M / 38';
  let topEU = '48';

  if (effectiveChest < 90) {
    topIN = 'XS (36)';
    topUS = 'XS';
    topUK = 'XS / 34';
    topEU = '44';
  } else if (effectiveChest < 96) {
    topIN = 'S (38)';
    topUS = 'S';
    topUK = 'S / 36';
    topEU = '46';
  } else if (effectiveChest < 103) {
    topIN = 'M (40)';
    topUS = 'M';
    topUK = 'M / 38';
    topEU = '48';
  } else if (effectiveChest < 110) {
    topIN = 'L (42)';
    topUS = 'L';
    topUK = 'L / 40';
    topEU = '50-52';
  } else if (effectiveChest < 118) {
    topIN = 'XL (44)';
    topUS = 'XL';
    topUK = 'XL / 42';
    topEU = '54';
  } else {
    topIN = 'XXL (46)';
    topUS = 'XXL';
    topUK = 'XXL / 44';
    topEU = '56';
  }

  const waistIn = Math.max(24, Math.min(48, Math.round(profile.waistCm / 2.54)));
  const bottomWaistIn = `${waistIn}"`;

  // Mondopoint cm to EU/UK/US/IN footwear sizing
  const euNum = Math.max(35, Math.min(48, Math.round((profile.footLengthCm + 1.5) * 1.5)));
  const ukNum = Math.max(3, Math.min(13, euNum - 34));
  const usNum = ukNum + 1;

  const fitNote =
    profile.fitPreference === 'Slim'
      ? 'Sized closer to chest & shoulder lines; check garment chest ease is at least +4 cm.'
      : profile.fitPreference === 'Oversized'
        ? 'Allow +10 to +14 cm chest ease and dropped shoulders for structured drape.'
        : profile.fitPreference === 'Relaxed'
          ? 'Target +8 to +10 cm garment chest ease for breathable Bengaluru movement.'
          : 'Balanced +6 to +8 cm chest ease across shirts, kurtas, and tailored blazers.';

  return {
    topIN,
    topUS,
    topUK,
    topEU,
    bottomWaistIn,
    shoeIN: `IN ${ukNum}`,
    shoeUK: `UK ${ukNum}`,
    shoeUS: `US ${usNum}`,
    shoeEU: `EU ${euNum}`,
    fitNote,
  };
}

export interface GarmentMeasurements {
  garmentChestCm?: number;
  garmentWaistCm?: number;
  garmentShoulderCm?: number;
  garmentInseamCm?: number;
}

export interface GarmentFitComparison {
  verdict: 'Ideal Match' | 'Tailored Snug' | 'Relaxed Drape' | 'Likely Too Tight' | 'Likely Too Loose';
  confidenceLabel: string;
  details: string[];
}

export function compareGarmentToFitProfile(
  profile: PersonalFitProfile,
  garment: GarmentMeasurements,
): GarmentFitComparison {
  const details: string[] = [];
  let verdict: GarmentFitComparison['verdict'] = 'Ideal Match';

  if (garment.garmentChestCm) {
    const ease = Math.round((garment.garmentChestCm - profile.chestCm) * 10) / 10;
    if (ease < 2) {
      verdict = 'Likely Too Tight';
      details.push(`Chest ease ${ease} cm — likely restrictive across chest.`);
    } else if (ease <= 6) {
      verdict = 'Tailored Snug';
      details.push(`Chest ease +${ease} cm — clean slim/tailored fit.`);
    } else if (ease <= 12) {
      verdict = 'Ideal Match';
      details.push(`Chest ease +${ease} cm — comfortable regular drape.`);
    } else if (ease <= 18) {
      verdict = 'Relaxed Drape';
      details.push(`Chest ease +${ease} cm — relaxed or oversized silhouette.`);
    } else {
      verdict = 'Likely Too Loose';
      details.push(`Chest ease +${ease} cm — noticeably wide; consider sizing down unless intentionally oversized.`);
    }
  }

  if (garment.garmentWaistCm) {
    const ease = Math.round((garment.garmentWaistCm - profile.waistCm) * 10) / 10;
    if (ease < 0) {
      verdict = 'Likely Too Tight';
      details.push(`Garment waist is ${Math.abs(ease)} cm smaller than your waist.`);
    } else if (ease <= 4) {
      details.push(`Waist ease +${ease} cm — secure tailored waistband.`);
    } else {
      details.push(`Waist ease +${ease} cm — may require belt or tailoring.`);
    }
  }

  if (garment.garmentShoulderCm) {
    const diff = Math.round((garment.garmentShoulderCm - profile.shoulderCm) * 10) / 10;
    if (diff < -1.5) {
      details.push(`Shoulders are ${Math.abs(diff)} cm narrower than your shoulder width.`);
    } else if (diff <= 2) {
      details.push(`Shoulder seam aligns within ${diff >= 0 ? '+' : ''}${diff} cm.`);
    } else {
      details.push(`Dropped shoulder seam (+${diff} cm).`);
    }
  }

  if (details.length === 0) {
    details.push('Enter garment flat chest, waist, or shoulder measurements to compare against your Fit Profile.');
  }

  return {
    verdict,
    confidenceLabel: 'Based on your saved manual measurements (garment fabric stretch can affect real fit).',
    details,
  };
}
