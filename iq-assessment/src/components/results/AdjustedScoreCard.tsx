import type { AdjustedScore } from '../../types/assessment';
import { getClassification, getPercentile } from '../../data/constants';

interface Props {
  adjusted: AdjustedScore;
  label: string;
}

const CONDITION_LABELS: Record<string, string> = {
  depression: 'Moderately severe depression (PHQ-9=15)',
  anxiety: 'Moderate anxiety (GAD-7=12)',
  ptsd: 'PTSD with Cluster D dominance (PCL-5=40)',
  adhd_med: 'ADHD on stimulant medication',
  sleep_4h: 'Chronic sleep deprivation (4h/night)',
  alexithymia: 'Structural alexithymia',
};

export default function AdjustedScoreCard({ adjusted, label }: Props) {
  return (
    <div className="adjusted-score-card">
      <div className="adjusted-header">Estimated Premorbid Range (Clinical Adjustment Applied)</div>
      <div className="adjusted-body">
        <div className="adjusted-main">
          <div className="adjusted-label">{label}</div>
          <div className="adjusted-score">{adjusted.adjustedScore}</div>
          <div className="adjusted-ci">
            95% CI: [{adjusted.adjustmentCI[0]} - {adjusted.adjustmentCI[1]}]
          </div>
          <div className="adjusted-classification">
            {getClassification(adjusted.adjustedScore)} | {getPercentile(adjusted.adjustedScore)}th percentile
          </div>
        </div>

        <div className="adjustment-detail">
          <div className="adjustment-summary">
            Total Adjustment: <strong>+{adjusted.adjustmentApplied} points</strong>
            <span className="adjustment-range">
              (range: +{Math.round(adjusted.adjustmentApplied * 0.6)} to +{Math.round(adjusted.adjustmentApplied * 1.4)})
            </span>
          </div>

          <div className="condition-impacts">
            <h4>This estimate accounts for published cognitive effects of:</h4>
            <ul>
              {adjusted.conditionContributions
                .sort((a, b) => b.impact - a.impact)
                .map(({ condition, impact }) => (
                  <li key={condition}>
                    {CONDITION_LABELS[condition] || condition}: ~-{impact} FSIQ pts
                  </li>
                ))}
            </ul>
            <p className="model-note">Sub-additive comorbidity model applied (50% overlap rule)</p>
          </div>
        </div>
      </div>
    </div>
  );
}
