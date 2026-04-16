import type {
  ClinicalProfile,
  CognitiveDomain,
  SubtestConfig,
  SubtestId,
} from '../types/assessment';

// ============================================================================
// Subtest Configuration
// ============================================================================

export const SUBTEST_CONFIGS: SubtestConfig[] = [
  {
    id: 'matrixReasoning',
    name: 'Matrix Reasoning',
    domain: 'FRI',
    estimatedMinutes: 15,
    itemCount: 24,
    description: 'Identify the missing piece in a pattern matrix',
  },
  {
    id: 'figureSeries',
    name: 'Figure Series',
    domain: 'FRI',
    estimatedMinutes: 8,
    itemCount: 12,
    description: 'Complete number and letter series',
  },
  {
    id: 'vocabulary',
    name: 'Vocabulary',
    domain: 'VCI',
    estimatedMinutes: 8,
    itemCount: 20,
    description: 'Select the best definition for each word',
  },
  {
    id: 'verbalAnalogies',
    name: 'Verbal Analogies',
    domain: 'VCI',
    estimatedMinutes: 8,
    itemCount: 16,
    description: 'Complete verbal analogies and identify similarities',
  },
  {
    id: 'digitSpan',
    name: 'Digit Span',
    domain: 'WMI',
    estimatedMinutes: 8,
    itemCount: 0, // adaptive
    description: 'Remember and manipulate sequences of digits',
  },
  {
    id: 'digitSymbol',
    name: 'Symbol-Digit Matching',
    domain: 'PSI',
    estimatedMinutes: 2,
    itemCount: 90,
    description: 'Match symbols to digits as quickly as possible',
  },
  {
    id: 'mentalRotation',
    name: '3D Mental Rotation',
    domain: 'VSI',
    estimatedMinutes: 10,
    itemCount: 20,
    description: 'Identify rotated versions of 3D shapes',
  },
];

export const DEFAULT_SUBTEST_ORDER: SubtestId[] = [
  'matrixReasoning',
  'figureSeries',
  'vocabulary',
  'verbalAnalogies',
  'digitSpan',
  'digitSymbol',
  'mentalRotation',
];

// ============================================================================
// Domain Configuration
// ============================================================================

export const DOMAIN_LABELS: Record<CognitiveDomain, string> = {
  VCI: 'Verbal Comprehension',
  FRI: 'Fluid Reasoning',
  VSI: 'Visual-Spatial',
  WMI: 'Working Memory',
  PSI: 'Processing Speed',
};

export const DOMAIN_SUBTESTS: Record<CognitiveDomain, SubtestId[]> = {
  FRI: ['matrixReasoning', 'figureSeries'],
  VCI: ['vocabulary', 'verbalAnalogies'],
  WMI: ['digitSpan'],
  PSI: ['digitSymbol'],
  VSI: ['mentalRotation'],
};

// ============================================================================
// Normative Data (from ICAR / MaRs-IB published norms)
// ============================================================================

export interface NormData {
  mean: number;
  sd: number;
  maxRaw: number;
}

export const SUBTEST_NORMS: Record<SubtestId, NormData> = {
  matrixReasoning: { mean: 12.0, sd: 4.5, maxRaw: 24 },
  figureSeries:    { mean: 6.0,  sd: 2.5, maxRaw: 12 },
  vocabulary:      { mean: 12.0, sd: 3.8, maxRaw: 20 },
  verbalAnalogies: { mean: 9.0,  sd: 3.2, maxRaw: 16 },
  digitSpan:       { mean: 18.0, sd: 4.0, maxRaw: 48 },
  digitSymbol:     { mean: 55.0, sd: 12.0, maxRaw: 135 },
  mentalRotation:  { mean: 10.0, sd: 4.2, maxRaw: 20 },
};

// Sum of scaled scores normative data for each index
export const INDEX_SUM_NORMS: Record<CognitiveDomain, { mean: number; sd: number; count: number }> = {
  FRI: { mean: 20, sd: 4.5, count: 2 },
  VCI: { mean: 20, sd: 4.2, count: 2 },
  WMI: { mean: 10, sd: 3.0, count: 1 },
  PSI: { mean: 10, sd: 3.0, count: 1 },
  VSI: { mean: 10, sd: 3.0, count: 1 },
};

// ============================================================================
// Clinical Effect Size Matrix (IQ points, from meta-analyses)
// ============================================================================

export const EFFECT_MATRIX: Record<string, Record<CognitiveDomain, number>> = {
  depression:  { VCI: -3,  FRI: -4,  VSI: -3, WMI: -7,  PSI: -10 },
  anxiety:     { VCI: -1,  FRI: -2,  VSI: -1, WMI: -5,  PSI: -4  },
  ptsd:        { VCI: -5,  FRI: -4,  VSI: -4, WMI: -7,  PSI: -9  },
  adhd_med:    { VCI: -1,  FRI: -2,  VSI: -1, WMI: -5,  PSI: -5  },
  sleep_4h:    { VCI: -2,  FRI: -2,  VSI: -3, WMI: -8,  PSI: -10 },
  alexithymia: { VCI: -3,  FRI:  0,  VSI:  0, WMI:  0,  PSI:  0  },
};

// ============================================================================
// Default Clinical Profile
// ============================================================================

export const DEFAULT_CLINICAL_PROFILE: ClinicalProfile = {
  depression:  { phq9: 15, severity: 'moderately_severe', enabled: true },
  anxiety:     { gad7: 12, severity: 'moderate', enabled: true },
  ptsd:        { pcl5: 40, clusterD: true, enabled: true },
  adhd:        { medicated: true, presentation: 'combined', enabled: true },
  sleep:       { avgHours: 4, chronic: true, enabled: true },
  alexithymia: { score: 4, max: 4, enabled: true },
};

// ============================================================================
// IQ Classification Ranges
// ============================================================================

export function getClassification(score: number): string {
  if (score >= 145) return 'Very Superior';
  if (score >= 130) return 'Superior';
  if (score >= 120) return 'High Average';
  if (score >= 110) return 'High Average';
  if (score >= 90) return 'Average';
  if (score >= 80) return 'Low Average';
  if (score >= 70) return 'Borderline';
  return 'Extremely Low';
}

export function getPercentile(score: number): number {
  // Standard normal CDF approximation for IQ scores (M=100, SD=15)
  const z = (score - 100) / 15;
  return Math.round(normalCDF(z) * 100);
}

function normalCDF(z: number): number {
  const a1 = 0.254829592;
  const a2 = -0.284496736;
  const a3 = 1.421413741;
  const a4 = -1.453152027;
  const a5 = 1.061405429;
  const p = 0.3275911;

  const sign = z < 0 ? -1 : 1;
  const absZ = Math.abs(z);
  const t = 1.0 / (1.0 + p * absZ);
  const y = 1.0 - ((((a5 * t + a4) * t + a3) * t + a2) * t + a1) * t * Math.exp(-absZ * absZ / 2);

  return 0.5 * (1.0 + sign * y);
}
