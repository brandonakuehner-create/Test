import { useState } from 'react';

interface Props {
  onConsent: () => void;
}

export default function ConsentDisclaimer({ onConsent }: Props) {
  const [checked, setChecked] = useState(false);

  return (
    <div className="consent-container">
      <h1>Cognitive Assessment Battery</h1>
      <h2>Self-Administered Digital IQ Estimate</h2>

      <div className="disclaimer-box">
        <h3>Important Disclaimer</h3>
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
          administration by a licensed psychologist under standardized
          conditions, with performance validity testing, behavioral observation,
          and integration with clinical history.
        </p>
        <p>
          The clinical adjustment model applies published group-level effect
          sizes to individual scores, which introduces substantial uncertainty.
          Self-administered results should not be used to qualify for programs,
          services, organizations, or legal proceedings. This instrument has not
          been validated as equivalent to any commercially published IQ test.
        </p>

        <h3>Assessment Overview</h3>
        <ul>
          <li><strong>Duration:</strong> Approximately 45-90 minutes</li>
          <li><strong>Subtests:</strong> 7 cognitive subtests across 5 domains</li>
          <li>
            <strong>Domains:</strong> Verbal Comprehension, Fluid Reasoning,
            Visual-Spatial Processing, Working Memory, Processing Speed
          </li>
          <li>
            <strong>Model:</strong> Based on the Cattell-Horn-Carroll (CHC) theory
            of cognitive abilities
          </li>
          <li>
            <strong>Items:</strong> All items from public-domain sources (ICAR,
            MaRs-IB) or procedurally generated
          </li>
        </ul>

        <h3>Testing Conditions</h3>
        <ul>
          <li>Find a quiet environment free from distractions</li>
          <li>Ensure you have at least 60 minutes of uninterrupted time</li>
          <li>Do not use external aids (calculators, reference materials)</li>
          <li>Take the test when you are rested and alert</li>
          <li>Use a desktop or laptop computer (not a phone)</li>
        </ul>
      </div>

      <label className="consent-checkbox">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => setChecked(e.target.checked)}
        />
        <span>
          I understand that this is not a clinical assessment and that results
          are estimates only. I will not use these results for any clinical,
          legal, or official purpose.
        </span>
      </label>

      <button className="btn-primary" disabled={!checked} onClick={onConsent}>
        Begin Assessment
      </button>
    </div>
  );
}
