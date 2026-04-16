import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ItemResponse, SubtestResult } from '../../types/assessment';
import { generateSeriesItems } from '../../data/items';
import { rawToScaled } from '../../engine/scoring';

interface Props {
  onComplete: (result: SubtestResult) => void;
}

export default function FigureSeries({ onComplete }: Props) {
  const items = useMemo(() => generateSeriesItems(), []);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [responses, setResponses] = useState<ItemResponse[]>([]);
  const [trialStart, setTrialStart] = useState(performance.now());
  const [testStart] = useState(performance.now());

  useEffect(() => {
    setTrialStart(performance.now());
  }, [currentIndex]);

  const handleResponse = useCallback(
    (selectedIndex: number) => {
      const item = items[currentIndex];
      const rt = performance.now() - trialStart;
      const response: ItemResponse = {
        itemId: item.id,
        selectedIndex,
        correct: selectedIndex === item.correctIndex,
        responseTimeMs: rt,
        timestamp: Date.now(),
      };

      const newResponses = [...responses, response];
      setResponses(newResponses);

      if (currentIndex + 1 >= items.length) {
        const rawScore = newResponses.filter((r) => r.correct).length;
        onComplete({
          subtestId: 'figureSeries',
          domain: 'FRI',
          rawScore,
          maxPossible: items.length,
          scaledScore: rawToScaled('figureSeries', rawScore),
          responses: newResponses,
          totalTimeMs: performance.now() - testStart,
          itemCount: items.length,
        });
      } else {
        setCurrentIndex((i) => i + 1);
      }
    },
    [currentIndex, items, onComplete, responses, testStart, trialStart]
  );

  const item = items[currentIndex];

  return (
    <div className="subtest-container">
      <div className="subtest-header">
        <h2>Figure Series</h2>
        <div className="progress-text">
          Item {currentIndex + 1} of {items.length}
        </div>
        <div className="progress-bar">
          <div className="progress-fill" style={{ width: `${((currentIndex) / items.length) * 100}%` }} />
        </div>
      </div>

      <p className="instruction">What number comes next in the series?</p>

      <div className="series-display">
        {item.sequence.map((val, i) => (
          <span key={i} className="series-number">
            {val}
            {i < item.sequence.length - 1 && <span className="series-separator">,</span>}
          </span>
        ))}
        <span className="series-number series-missing">?</span>
      </div>

      <div className="options-grid">
        {item.options.map((opt, i) => (
          <button
            key={i}
            className="option-btn"
            onClick={() => handleResponse(i)}
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  );
}
