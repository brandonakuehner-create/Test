import { useEffect, useState } from 'react';

interface Props {
  onPass: () => void;
}

interface CheckResult {
  label: string;
  passed: boolean;
  detail: string;
}

export default function EnvironmentCheck({ onPass }: Props) {
  const [checks, setChecks] = useState<CheckResult[]>([]);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const results: CheckResult[] = [];

    // Screen size check
    const width = window.innerWidth;
    const height = window.innerHeight;
    results.push({
      label: 'Screen Size',
      passed: width >= 800 && height >= 600,
      detail: `${width}x${height}px ${width >= 800 && height >= 600 ? '(adequate)' : '(minimum 800x600 recommended)'}`,
    });

    // Timing accuracy check
    const t0 = performance.now();
    requestAnimationFrame(() => {
      const frameTime = performance.now() - t0;
      results.push({
        label: 'Timing Accuracy',
        passed: frameTime < 50,
        detail: `Frame time: ${frameTime.toFixed(1)}ms ${frameTime < 50 ? '(good)' : '(may affect timed subtests)'}`,
      });

      // Browser check
      const isChrome = /Chrome/.test(navigator.userAgent) && !/Edge/.test(navigator.userAgent);
      const isFirefox = /Firefox/.test(navigator.userAgent);
      const isSafari = /Safari/.test(navigator.userAgent) && !/Chrome/.test(navigator.userAgent);
      results.push({
        label: 'Browser',
        passed: isChrome || isFirefox || isSafari,
        detail: isChrome ? 'Chrome (recommended)' : isFirefox ? 'Firefox' : isSafari ? 'Safari' : 'Unknown browser',
      });

      // Performance API
      results.push({
        label: 'Performance API',
        passed: typeof performance.now === 'function',
        detail: typeof performance.now === 'function' ? 'Available' : 'Not available (timing may be imprecise)',
      });

      setChecks(results);
      setDone(true);
    });
  }, []);

  const allPassed = checks.every((c) => c.passed);
  const criticalFail = checks.some((c) => !c.passed && c.label === 'Performance API');

  return (
    <div className="environment-check">
      <h2>Environment Check</h2>
      <p className="instruction">
        Verifying your testing environment meets minimum requirements.
      </p>

      <div className="checks-list">
        {checks.map((check, i) => (
          <div key={i} className={`check-item ${check.passed ? 'check-pass' : 'check-warn'}`}>
            <span className="check-icon">{check.passed ? '\u2713' : '\u26A0'}</span>
            <span className="check-label">{check.label}</span>
            <span className="check-detail">{check.detail}</span>
          </div>
        ))}
        {!done && <div className="check-item">Checking...</div>}
      </div>

      {done && (
        <>
          {!allPassed && !criticalFail && (
            <p className="warning-text">
              Some checks did not pass. Results may be less precise.
              You may continue, but consider addressing the warnings above.
            </p>
          )}
          {criticalFail && (
            <p className="error-text">
              A critical requirement is not met. Please use a modern browser.
            </p>
          )}
          <button
            className="btn-primary"
            onClick={onPass}
            disabled={criticalFail}
          >
            {allPassed ? 'Continue' : 'Continue Anyway'}
          </button>
        </>
      )}
    </div>
  );
}
