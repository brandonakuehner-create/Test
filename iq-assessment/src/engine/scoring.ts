import type {
  AdjustedScore,
  AssessmentResults,
  ClinicalProfile,
  CognitiveDomain,
  CompositeScore,
  IndexScore,
  SubtestId,
  SubtestResult,
} from '../types/assessment';
import {
  DOMAIN_LABELS,
  DOMAIN_SUBTESTS,
  EFFECT_MATRIX,
  INDEX_SUM_NORMS,
  SUBTEST_NORMS,
  getClassification,
  getPercentile,
} from '../data/constants';

// ============================================================================
// Raw → Scaled Score Conversion
// ============================================================================

export function rawToScaled(subtestId: SubtestId, rawScore: number): number {
  const norm = SUBTEST_NORMS[subtestId];
  const z = (rawScore - norm.mean) / norm.sd;
  // Wechsler subtest scale: M=10, SD=3
  const scaled = 10 + 3 * z;
  return Math.max(1, Math.min(19, Math.round(scaled)));
}

// ============================================================================
// Index Score Computation
// ============================================================================

export function computeIndexScore(
  domain: CognitiveDomain,
  subtestResults: Partial<Record<SubtestId, SubtestResult>>
): IndexScore {
  const subtests = DOMAIN_SUBTESTS[domain];
  const scaledScores = subtests
    .map((id) => subtestResults[id]?.scaledScore)
    .filter((s): s is number => s !== undefined);

  const sumScaled = scaledScores.reduce((a, b) => a + b, 0);
  const norm = INDEX_SUM_NORMS[domain];

  // Convert sum of scaled scores to index score (M=100, SD=15)
  const z = (sumScaled - norm.mean) / norm.sd;
  const score = Math.round(100 + 15 * z);
  const clampedScore = Math.max(40, Math.min(160, score));

  // SEM for index (~4-6 points for self-administered)
  const reliability = subtests.length >= 2 ? 0.90 : 0.85;
  const sem = 15 * Math.sqrt(1 - reliability);
  const ci95Lower = Math.round(clampedScore - 1.96 * sem);
  const ci95Upper = Math.round(clampedScore + 1.96 * sem);

  return {
    domain,
    domainLabel: DOMAIN_LABELS[domain],
    score: clampedScore,
    ci95: [ci95Lower, ci95Upper],
    percentile: getPercentile(clampedScore),
    classification: getClassification(clampedScore),
    constituentSubtests: subtests,
    clinicalFlags: getClinicalFlags(domain),
  };
}

function getClinicalFlags(domain: CognitiveDomain): string[] {
  const flags: string[] = [];
  if (domain === 'PSI') {
    flags.push('Most impacted by depression, sleep deprivation');
    flags.push('Speed-dependent: affected by all documented conditions');
  }
  if (domain === 'WMI') {
    flags.push('Impacted by ADHD, anxiety, depression, sleep deprivation');
    flags.push('Partially mediated by processing speed deficits');
  }
  if (domain === 'VCI') {
    flags.push('Most preserved domain; least speed-dependent');
  }
  return flags;
}

// ============================================================================
// FSIQ and GAI Composites
// ============================================================================

export function computeFSIQ(indexScores: IndexScore[]): CompositeScore {
  // FSIQ = weighted average of all 5 index scores
  // WAIS-V weights FRI and VCI more heavily, but for simplicity use equal weights
  const totalScore = indexScores.reduce((sum, idx) => sum + idx.score, 0);
  const avgScore = totalScore / indexScores.length;

  // Apply slight regression toward mean for composite (reliability correction)
  const compositeReliability = 0.92;
  const fsiq = Math.round(100 + compositeReliability * (avgScore - 100));
  const clampedFsiq = Math.max(40, Math.min(160, fsiq));

  const sem = 15 * Math.sqrt(1 - compositeReliability);
  return {
    label: 'Full-Scale IQ',
    score: clampedFsiq,
    ci95: [
      Math.round(clampedFsiq - 1.96 * sem),
      Math.round(clampedFsiq + 1.96 * sem),
    ],
    percentile: getPercentile(clampedFsiq),
    classification: getClassification(clampedFsiq),
    sem: Math.round(sem * 10) / 10,
  };
}

export function computeGAI(indexScores: IndexScore[]): CompositeScore {
  // GAI = VCI + FRI only (excludes WMI and PSI)
  const gaiDomains: CognitiveDomain[] = ['VCI', 'FRI'];
  const gaiIndexes = indexScores.filter((idx) => gaiDomains.includes(idx.domain));

  if (gaiIndexes.length === 0) {
    return {
      label: 'General Ability Index',
      score: 100,
      ci95: [90, 110],
      percentile: 50,
      classification: 'Average',
      sem: 5.0,
    };
  }

  const avgScore = gaiIndexes.reduce((s, i) => s + i.score, 0) / gaiIndexes.length;
  const compositeReliability = 0.91;
  const gai = Math.round(100 + compositeReliability * (avgScore - 100));
  const clampedGai = Math.max(40, Math.min(160, gai));

  const sem = 15 * Math.sqrt(1 - compositeReliability);
  return {
    label: 'General Ability Index',
    score: clampedGai,
    ci95: [
      Math.round(clampedGai - 1.96 * sem),
      Math.round(clampedGai + 1.96 * sem),
    ],
    percentile: getPercentile(clampedGai),
    classification: getClassification(clampedGai),
    sem: Math.round(sem * 10) / 10,
  };
}

// ============================================================================
// Clinical Adjustment Model
// ============================================================================

function getActiveConditions(profile: ClinicalProfile): string[] {
  const conditions: string[] = [];
  if (profile.depression.enabled) conditions.push('depression');
  if (profile.anxiety.enabled) conditions.push('anxiety');
  if (profile.ptsd.enabled) conditions.push('ptsd');
  if (profile.adhd.enabled) conditions.push('adhd_med');
  if (profile.sleep.enabled) conditions.push('sleep_4h');
  if (profile.alexithymia.enabled) conditions.push('alexithymia');
  return conditions;
}

export function computeDomainAdjustment(
  domain: CognitiveDomain,
  profile: ClinicalProfile
): number {
  const conditions = getActiveConditions(profile);
  if (conditions.length === 0) return 0;

  const effects = conditions
    .map((c) => Math.abs(EFFECT_MATRIX[c]?.[domain] ?? 0))
    .sort((a, b) => b - a);

  const largest = effects[0];
  const additional = effects.slice(1).reduce((sum, e) => sum + e * 0.5, 0);
  return -Math.min(largest + additional, 30); // cap at 2 SD
}

export function computeAdjustedScore(
  rawComposite: CompositeScore,
  _indexScores: IndexScore[],
  profile: ClinicalProfile,
  isGAI: boolean = false
): AdjustedScore {
  const domains: CognitiveDomain[] = isGAI
    ? ['VCI', 'FRI']
    : ['VCI', 'FRI', 'VSI', 'WMI', 'PSI'];

  const domainAdjustments: Record<CognitiveDomain, number> = {
    VCI: 0, FRI: 0, VSI: 0, WMI: 0, PSI: 0,
  };

  let totalAdj = 0;
  for (const d of domains) {
    domainAdjustments[d] = computeDomainAdjustment(d, profile);
    totalAdj += domainAdjustments[d];
  }
  const avgAdj = Math.round(totalAdj / domains.length);

  const adjustedScore = rawComposite.score - avgAdj; // subtract negative = add

  // Condition contributions
  const conditions = getActiveConditions(profile);
  const conditionContributions = conditions.map((condition) => {
    let impact = 0;
    for (const d of domains) {
      impact += Math.abs(EFFECT_MATRIX[condition]?.[d] ?? 0);
    }
    return { condition, impact: Math.round(impact / domains.length) };
  });

  // Wider CI for adjusted score (~40% uncertainty on adjustment)
  const adjUncertainty = Math.abs(avgAdj) * 0.4;
  const baseSEM = rawComposite.sem;
  const totalSEM = Math.sqrt(baseSEM * baseSEM + adjUncertainty * adjUncertainty);

  return {
    rawScore: rawComposite.score,
    adjustedScore: Math.max(40, Math.min(160, adjustedScore)),
    adjustmentApplied: -avgAdj,
    adjustmentCI: [
      Math.round(adjustedScore - 1.96 * totalSEM),
      Math.round(adjustedScore + 1.96 * totalSEM),
    ],
    domainAdjustments,
    conditionContributions,
  };
}

// ============================================================================
// Complete Assessment Scoring
// ============================================================================

export function scoreAssessment(
  subtestResults: Partial<Record<SubtestId, SubtestResult>>,
  clinicalProfile: ClinicalProfile,
  startTime: number
): AssessmentResults {
  // Compute index scores
  const domains: CognitiveDomain[] = ['VCI', 'FRI', 'VSI', 'WMI', 'PSI'];
  const indexScores = domains.map((d) => computeIndexScore(d, subtestResults));

  // Compute composites
  const fsiq = computeFSIQ(indexScores);
  const gai = computeGAI(indexScores);

  // Compute adjusted scores
  const adjustedFsiq = computeAdjustedScore(fsiq, indexScores, clinicalProfile, false);
  const adjustedGai = computeAdjustedScore(gai, indexScores, clinicalProfile, true);

  const totalTimeMinutes = Math.round((Date.now() - startTime) / 60000);

  return {
    fsiq,
    gai,
    indexScores,
    subtestResults: Object.values(subtestResults).filter(
      (r): r is SubtestResult => r !== undefined
    ),
    adjustedFsiq,
    adjustedGai,
    clinicalProfile,
    administrationDate: new Date().toISOString().split('T')[0],
    totalTimeMinutes,
  };
}
