import { useCallback, useEffect, useRef, useState } from 'react';
import type { DigitSpanTrial, SubtestResult } from '../../types/assessment';
import { rawToScaled } from '../../engine/scoring';

interface Props {
  onComplete: (result: SubtestResult) => void;
}

type Phase = 'forward' | 'backward' | 'sequencing';
type DisplayState = 'ready' | 'presenting' | 'responding' | 'feedback';

function generateDigits(length: number, seed: number): number[] {
  let s = seed;
  const digits: number[] = [];
  for (let i = 0; i < length; i++) {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    // Avoid repeating the last digit
    let d = (s % 9) + 1;
    while (digits.length > 0 && d === digits[digits.length - 1]) {
      s = (s * 1103515245 + 12345) & 0x7fffffff;
      d = (s % 9) + 1;
    }
    digits.push(d);
  }
  return digits;
}

const PHASE_ORDER: Phase[] = ['forward', 'backward', 'sequencing'];
const PHASE_LABELS: Record<Phase, string> = {
  forward: 'Forward',
  backward: 'Backward',
  sequencing: 'Sequencing',
};
const PHASE_INSTRUCTIONS: Record<Phase, string> = {
  forward: 'Repeat the digits in the same order.',
  backward: 'Repeat the digits in reverse order.',
  sequencing: 'Repeat the digits in ascending order.',
};

export default function DigitSpan({ onComplete }: Props) {
  const [phase, setPhase] = useState<Phase>('forward');
  const [spanLength, setSpanLength] = useState(3);
  const [consecutiveErrors, setConsecutiveErrors] = useState(0);
  const [displayState, setDisplayState] = useState<DisplayState>('ready');
  const [currentDigits, setCurrentDigits] = useState<number[]>([]);
  const [displayDigit, setDisplayDigit] = useState<number | null>(null);
  const [inputDigits, setInputDigits] = useState<number[]>([]);
  const [trials, setTrials] = useState<DigitSpanTrial[]>([]);
  const [, setMaxSpans] = useState<Record<Phase, number>>({ forward: 0, backward: 0, sequencing: 0 });
  const [feedbackCorrect, setFeedbackCorrect] = useState(false);
  const [testStart] = useState(performance.now());
  const trialSeed = useRef(0);

  const startPresentation = useCallback(() => {
    trialSeed.current += 1;
    const digits = generateDigits(spanLength, 42 + trialSeed.current * 137);
    setCurrentDigits(digits);
    setInputDigits([]);
    setDisplayState('presenting');

    // Present digits one at a time
    let i = 0;
    const interval = setInterval(() => {
      if (i < digits.length) {
        setDisplayDigit(digits[i]);
        // Clear after 750ms, show next after 250ms gap
        setTimeout(() => setDisplayDigit(null), 750);
        i++;
      } else {
        clearInterval(interval);
        setDisplayState('responding');
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [spanLength]);

  useEffect(() => {
    if (displayState === 'ready') {
      const timer = setTimeout(startPresentation, 1000);
      return () => clearTimeout(timer);
    }
  }, [displayState, startPresentation]);

  const handleDigitInput = (digit: number) => {
    if (displayState !== 'responding') return;
    setInputDigits((prev) => [...prev, digit]);
  };

  const handleBackspace = () => {
    setInputDigits((prev) => prev.slice(0, -1));
  };

  const handleSubmit = useCallback(() => {
    if (displayState !== 'responding') return;

    let expectedOrder: number[];
    if (phase === 'forward') expectedOrder = currentDigits;
    else if (phase === 'backward') expectedOrder = [...currentDigits].reverse();
    else expectedOrder = [...currentDigits].sort((a, b) => a - b);

    const correct =
      inputDigits.length === expectedOrder.length &&
      inputDigits.every((d, i) => d === expectedOrder[i]);

    const trial: DigitSpanTrial = {
      phase,
      digits: currentDigits,
      recalled: inputDigits,
      correct,
      spanLength,
    };

    const newTrials = [...trials, trial];
    setTrials(newTrials);
    setFeedbackCorrect(correct);
    setDisplayState('feedback');

    setTimeout(() => {
      if (correct) {
        setMaxSpans((prev) => ({
          ...prev,
          [phase]: Math.max(prev[phase], spanLength),
        }));
        setConsecutiveErrors(0);
        setSpanLength((s) => s + 1);
        setDisplayState('ready');
      } else {
        const newErrors = consecutiveErrors + 1;
        if (newErrors >= 2) {
          // Move to next phase
          const phaseIdx = PHASE_ORDER.indexOf(phase);
          if (phaseIdx < PHASE_ORDER.length - 1) {
            setPhase(PHASE_ORDER[phaseIdx + 1]);
            setSpanLength(3);
            setConsecutiveErrors(0);
            setDisplayState('ready');
          } else {
            // All phases complete
            finishSubtest(newTrials);
          }
        } else {
          setConsecutiveErrors(newErrors);
          setDisplayState('ready');
        }
      }
    }, 1200);
  }, [displayState, phase, currentDigits, inputDigits, spanLength, trials, consecutiveErrors]);

  const finishSubtest = (finalTrials: DigitSpanTrial[]) => {
    // Score: sum of max spans across all phases × 2 (approximate raw score)
    // Plus bonus points for each correct trial
    const correctTrials = finalTrials.filter((t) => t.correct);
    const rawScore = correctTrials.reduce((sum, t) => sum + t.spanLength, 0);

    onComplete({
      subtestId: 'digitSpan',
      domain: 'WMI',
      rawScore,
      maxPossible: 48,
      scaledScore: rawToScaled('digitSpan', rawScore),
      responses: finalTrials,
      totalTimeMs: performance.now() - testStart,
      itemCount: finalTrials.length,
    });
  };

  return (
    <div className="subtest-container">
      <div className="subtest-header">
        <h2>Digit Span - {PHASE_LABELS[phase]}</h2>
        <div className="progress-text">Span Length: {spanLength}</div>
      </div>

      <p className="instruction">{PHASE_INSTRUCTIONS[phase]}</p>

      {/* Presentation Display */}
      <div className="digit-display">
        {displayState === 'presenting' && (
          <div className="digit-large">{displayDigit ?? ''}</div>
        )}
        {displayState === 'ready' && (
          <div className="digit-ready">Get Ready...</div>
        )}
        {displayState === 'feedback' && (
          <div className={`digit-feedback ${feedbackCorrect ? 'correct' : 'incorrect'}`}>
            {feedbackCorrect ? 'Correct!' : 'Incorrect'}
          </div>
        )}
      </div>

      {/* Response Input */}
      {displayState === 'responding' && (
        <div className="digit-input-area">
          <div className="digit-input-display">
            {inputDigits.map((d, i) => (
              <span key={i} className="input-digit">{d}</span>
            ))}
            {inputDigits.length === 0 && <span className="input-placeholder">Enter digits...</span>}
          </div>

          <div className="digit-keypad">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => (
              <button key={d} className="keypad-btn" onClick={() => handleDigitInput(d)}>
                {d}
              </button>
            ))}
            <button className="keypad-btn keypad-back" onClick={handleBackspace}>
              Del
            </button>
            <button className="keypad-btn" onClick={() => handleDigitInput(0)}>
              0
            </button>
            <button
              className="keypad-btn keypad-submit"
              onClick={handleSubmit}
              disabled={inputDigits.length === 0}
            >
              OK
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
