import type { AssessmentResults } from '../../types/assessment';
import ScoreCard from './ScoreCard';
import AdjustedScoreCard from './AdjustedScoreCard';
import DomainProfile from './DomainProfile';

interface Props {
  results: AssessmentResults;
}

export default function ResultsReport({ results }: Props) {
  return (
    <div className="results-report">
      <h1>Cognitive Assessment Results</h1>
      <p className="results-date">
        Administered: {results.administrationDate} | Duration: {results.totalTimeMinutes} minutes
      </p>

      {/* Tier 1: Raw Composite Estimates */}
      <section className="results-section">
        <h2>Tier 1: Raw Composite Estimates</h2>
        <p className="section-description">
          Scores observed under current testing conditions, without clinical adjustment.
        </p>
        <div className="score-cards-row">
          <ScoreCard score={results.fsiq} variant="primary" />
          <ScoreCard score={results.gai} variant="secondary" />
        </div>
      </section>

      {/* Tier 2: Domain Profile */}
      <section className="results-section">
        <h2>Tier 2: Domain Profile</h2>
        <p className="section-description">
          Index scores across five cognitive domains. WMI and PSI are most
          impacted by documented clinical conditions. The GAI (VCI + FRI only)
          provides a less speed-dependent estimate.
        </p>
        <DomainProfile indexScores={results.indexScores} />
      </section>

      {/* Tier 3: Adjusted/Compensated Estimates */}
      <section className="results-section">
        <h2>Tier 3: Clinical Adjustment</h2>
        <p className="section-description">
          Estimated performance under more optimal conditions. These adjusted
          scores use published group-level effect sizes from meta-analyses.
          The wider confidence interval reflects additional uncertainty from the
          adjustment model.
        </p>
        <div className="adjusted-cards-row">
          <AdjustedScoreCard adjusted={results.adjustedFsiq} label="Adjusted FSIQ" />
          <AdjustedScoreCard adjusted={results.adjustedGai} label="Adjusted GAI" />
        </div>
      </section>

      {/* Subtest breakdown */}
      <section className="results-section">
        <h2>Subtest Details</h2>
        <table className="score-table subtest-table">
          <thead>
            <tr>
              <th>Subtest</th>
              <th>Domain</th>
              <th>Raw Score</th>
              <th>Max</th>
              <th>Scaled Score</th>
              <th>Time (sec)</th>
            </tr>
          </thead>
          <tbody>
            {results.subtestResults.map((sr) => (
              <tr key={sr.subtestId}>
                <td>{sr.subtestId.replace(/([A-Z])/g, ' $1').trim()}</td>
                <td>{sr.domain}</td>
                <td>{sr.rawScore}</td>
                <td>{sr.maxPossible}</td>
                <td className="score-cell">{sr.scaledScore}</td>
                <td>{Math.round(sr.totalTimeMs / 1000)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* Disclaimer */}
      <section className="results-section disclaimer-section">
        <h2>Important Disclaimers</h2>
        <div className="disclaimer-box">
          <p>
            <strong>
              This assessment is NOT a clinical IQ test and must NOT be used for
              diagnostic, educational placement, disability determination, or any
              clinical decision-making purpose.
            </strong>
          </p>
          <p>
            Results are estimates only and may differ significantly (&plusmn;10-15
            points or more) from scores obtained on professionally administered
            instruments such as the WAIS-V. A valid IQ determination requires
            administration by a licensed psychologist under standardized conditions.
          </p>
          <p>
            The clinical adjustment model applies published group-level effect sizes
            to individual scores, introducing substantial uncertainty. The sub-additive
            comorbidity model and domain-specific aggregation method have not been
            independently validated as a composite adjustment system. Adjusted scores
            should be interpreted as informed estimates, not clinically certified scores.
          </p>
          <p>
            Self-administered results should not be used to qualify for programs,
            services, organizations, or legal proceedings.
          </p>
        </div>
      </section>
    </div>
  );
}
