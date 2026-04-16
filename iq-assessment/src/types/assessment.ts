// ============================================================================
// Core Assessment Types
// ============================================================================

export type CognitiveDomain = 'VCI' | 'FRI' | 'VSI' | 'WMI' | 'PSI';

export type SubtestId =
  | 'matrixReasoning'
  | 'figureSeries'
  | 'vocabulary'
  | 'verbalAnalogies'
  | 'digitSpan'
  | 'digitSymbol'
  | 'mentalRotation';

export type AssessmentPhase =
  | 'consent'
  | 'clinicalProfile'
  | 'environmentCheck'
  | 'practice'
  | 'testing'
  | 'scoring'
  | 'results';

export type SubtestStatus = 'pending' | 'active' | 'completed';

// ============================================================================
// Clinical Profile Types
// ============================================================================

export interface ClinicalCondition {
  name: string;
  scale: string;
  score: number;
  maxScore: number;
  severity: string;
  enabled: boolean;
}

export interface ClinicalProfile {
  depression: { phq9: number; severity: string; enabled: boolean };
  anxiety: { gad7: number; severity: string; enabled: boolean };
  ptsd: { pcl5: number; clusterD: boolean; enabled: boolean };
  adhd: { medicated: boolean; presentation: string; enabled: boolean };
  sleep: { avgHours: number; chronic: boolean; enabled: boolean };
  alexithymia: { score: number; max: number; enabled: boolean };
}

// ============================================================================
// Item Types
// ============================================================================

export type ShapeType = 'circle' | 'square' | 'triangle' | 'diamond' | 'star' | 'hexagon';
export type FillColor = '#2563eb' | '#dc2626' | '#16a34a' | '#9333ea' | '#f59e0b' | '#000000' | 'none';
export type ShapeSize = 12 | 18 | 24 | 30;

export interface MatrixCell {
  shape: ShapeType;
  fill: FillColor;
  size: ShapeSize;
  rotation: number;
}

export interface MatrixItem {
  id: string;
  grid: (MatrixCell | null)[]; // 9 cells, last is null (missing)
  options: MatrixCell[];
  correctIndex: number;
  difficulty: number; // 1-4 (number of simultaneous rules)
  rules: string[];
}

export interface SeriesItem {
  id: string;
  sequence: (number | string)[];
  options: (number | string)[];
  correctIndex: number;
  difficulty: number;
  ruleDescription: string;
}

export interface VocabularyItem {
  id: string;
  word: string;
  options: string[];
  correctIndex: number;
  difficulty: number;
}

export interface AnalogyItem {
  id: string;
  stem: string;
  options: string[];
  correctIndex: number;
  difficulty: number;
  type: 'analogy' | 'similarity' | 'syllogism';
}

export interface RotationItem {
  id: string;
  targetShape: RotationShape;
  options: RotationShape[];
  correctIndex: number;
  difficulty: number;
}

export interface RotationShape {
  blocks: { x: number; y: number; z: number }[];
  rotation: { rx: number; ry: number; rz: number };
}

// ============================================================================
// Response Types
// ============================================================================

export interface ItemResponse {
  itemId: string;
  selectedIndex: number;
  correct: boolean;
  responseTimeMs: number;
  timestamp: number;
}

export interface DigitSpanTrial {
  phase: 'forward' | 'backward' | 'sequencing';
  digits: number[];
  recalled: number[];
  correct: boolean;
  spanLength: number;
}

export interface DigitSymbolTrial {
  symbol: number;
  correctDigit: number;
  selectedDigit: number;
  correct: boolean;
  responseTimeMs: number;
}

// ============================================================================
// Subtest Result Types
// ============================================================================

export interface SubtestResult {
  subtestId: SubtestId;
  domain: CognitiveDomain;
  rawScore: number;
  maxPossible: number;
  scaledScore: number;
  responses: ItemResponse[] | DigitSpanTrial[] | DigitSymbolTrial[];
  totalTimeMs: number;
  itemCount: number;
}

// ============================================================================
// Score Types
// ============================================================================

export interface IndexScore {
  domain: CognitiveDomain;
  domainLabel: string;
  score: number;
  ci95: [number, number];
  percentile: number;
  classification: string;
  constituentSubtests: SubtestId[];
  clinicalFlags: string[];
}

export interface CompositeScore {
  label: string;
  score: number;
  ci95: [number, number];
  percentile: number;
  classification: string;
  sem: number;
}

export interface AdjustedScore {
  rawScore: number;
  adjustedScore: number;
  adjustmentApplied: number;
  adjustmentCI: [number, number];
  domainAdjustments: Record<CognitiveDomain, number>;
  conditionContributions: { condition: string; impact: number }[];
}

export interface AssessmentResults {
  fsiq: CompositeScore;
  gai: CompositeScore;
  indexScores: IndexScore[];
  subtestResults: SubtestResult[];
  adjustedFsiq: AdjustedScore;
  adjustedGai: AdjustedScore;
  clinicalProfile: ClinicalProfile;
  administrationDate: string;
  totalTimeMinutes: number;
}

// ============================================================================
// Assessment State
// ============================================================================

export interface SubtestConfig {
  id: SubtestId;
  name: string;
  domain: CognitiveDomain;
  estimatedMinutes: number;
  itemCount: number;
  description: string;
}

export interface AssessmentState {
  phase: AssessmentPhase;
  clinicalProfile: ClinicalProfile;
  currentSubtestIndex: number;
  subtestOrder: SubtestId[];
  subtestStatuses: Record<SubtestId, SubtestStatus>;
  subtestResults: Partial<Record<SubtestId, SubtestResult>>;
  startTime: number | null;
  consentGiven: boolean;
  environmentValid: boolean;
}
