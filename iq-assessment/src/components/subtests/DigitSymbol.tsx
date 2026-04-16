import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { DigitSymbolTrial, SubtestResult } from '../../types/assessment';
import { generateDSSTTrials, generateSymbolDigitKey } from '../../data/items';
import { rawToScaled } from '../../engine/scoring';

interface Props {
  onComplete: (result: SubtestResult) => void;
}

const TOTAL_TIME_MS = 90_000; // 90 seconds

export default function DigitSymbol({ onComplete }: Props) {
  const key = useMemo(() => generateSymbolDigitKey(), []);
  const allTrials = useMemo(() => generateDSSTTrials(key, 135), [key]);

  const [phase, setPhase] = useState<'instructions' | 'testing' | 'done'>('instructions');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [responses, setResponses] = useState<DigitSymbolTrial[]>([]);
  const [timeRemaining, setTimeRemaining] = useState(TOTAL_TIME_MS);
  const [trialStart, setTrialStart] = useState(0);
  const testStartRef = useRef(0);
  const timerRef = useRef<number>(0);

  const startTest = useCallback(() => {
    testStartRef.current = performance.now();
    setTrialStart(performance.now());
    setPhase('testing');

    timerRef.current = window.setInterval(() => {
      const elapsed = performance.now() - testStartRef.current;
      const remaining = TOTAL_TIME_MS - elapsed;
      if (remaining <= 0) {
        window.clearInterval(timerRef.current);
        setPhase('done');
      } else {
        setTimeRemaining(remaining);
      }
    }, 100);
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, []);

  useEffect(() => {
    if (phase === 'done') {
      const rawScore = responses.filter((r) => r.correct).length;
      onComplete({
        subtestId: 'digitSymbol',
        domain: 'PSI',
        rawScore,
        maxPossible: 135,
        scaledScore: rawToScaled('digitSymbol', rawScore),
        responses,
        totalTimeMs: performance.now() - testStartRef.current,
        itemCount: responses.length,
      });
    }
  }, [phase, responses, onComplete]);

  const handleResponse = useCallback(
    (selectedDigit: number) => {
      if (phase !== 'testing') return;
      const trial = allTrials[currentIndex];
      const rt = performance.now() - trialStart;

      const response: DigitSymbolTrial = {
        symbol: key.findIndex((k) => k.symbol === trial.symbol),
        correctDigit: trial.correctDigit,
        selectedDigit,
        correct: selectedDigit === trial.correctDigit,
        responseTimeMs: rt,
      };

      setResponses((prev) => [...prev, response]);
      if (currentIndex + 1 < allTrials.length) {
        setCurrentIndex((i) => i + 1);
        setTrialStart(performance.now());
      } else {
        window.clearInterval(timerRef.current);
        setPhase('done');
      }
    },
    [phase, allTrials, currentIndex, key, trialStart]
  );

  if (phase === 'instructions') {
    return (
      <div className="subtest-container">
        <div className="subtest-header">
          <h2>Symbol-Digit Matching</h2>
        </div>
        <p className="instruction">
          You will see a symbol at the center of the screen. Using the key below,
          press the number (1-9) that matches the symbol. Work as quickly and
          accurately as possible. You have <strong>90 seconds</strong>.
        </p>

        <div className="dsst-key-display">
          {key.map((pair) => (
            <div key={pair.digit} className="dsst-key-pair">
              <span className="dsst-symbol">{pair.symbol}</span>
              <span className="dsst-digit">{pair.digit}</span>
            </div>
          ))}
        </div>

        <button className="btn-primary" onClick={startTest}>
          Start (90 seconds)
        </button>
      </div>
    );
  }

  const currentTrial = allTrials[currentIndex];
  const secs = Math.ceil(timeRemaining / 1000);

  return (
    <div className="subtest-container">
      <div className="subtest-header">
        <h2>Symbol-Digit Matching</h2>
        <div className="dsst-timer">
          <span className={secs <= 10 ? 'timer-warning' : ''}>
            {secs}s
          </span>
          <span className="dsst-score">Correct: {responses.filter((r) => r.correct).length}</span>
        </div>
      </div>

      {/* Reference key always visible */}
      <div className="dsst-key-display dsst-key-compact">
        {key.map((pair) => (
          <div key={pair.digit} className="dsst-key-pair">
            <span className="dsst-symbol">{pair.symbol}</span>
            <span className="dsst-digit">{pair.digit}</span>
          </div>
        ))}
      </div>

      {/* Current stimulus */}
      <div className="dsst-stimulus">
        <span className="dsst-current-symbol">{currentTrial.symbol}</span>
      </div>

      {/* Response buttons */}
      <div className="dsst-response-grid">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => (
          <button
            key={d}
            className="dsst-response-btn"
            onClick={() => handleResponse(d)}
          >
            {d}
          </button>
        ))}
      </div>
    </div>
  );
}
