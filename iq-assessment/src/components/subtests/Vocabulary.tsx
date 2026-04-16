import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ItemResponse, SubtestResult } from '../../types/assessment';
import { generateVocabularyItems } from '../../data/items';
import { rawToScaled } from '../../engine/scoring';

interface Props {
  onComplete: (result: SubtestResult) => void;
}

export default function Vocabulary({ onComplete }: Props) {
  const items = useMemo(() => generateVocabularyItems(), []);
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
          subtestId: 'vocabulary',
          domain: 'VCI',
          rawScore,
          maxPossible: items.length,
          scaledScore: rawToScaled('vocabulary', rawScore),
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
        <h2>Vocabulary</h2>
        <div className="progress-text">
          Item {currentIndex + 1} of {items.length}
        </div>
        <div className="progress-bar">
          <div className="progress-fill" style={{ width: `${((currentIndex) / items.length) * 100}%` }} />
        </div>
      </div>

      <p className="instruction">Select the best definition for the word below.</p>

      <div className="vocab-word">{item.word}</div>

      <div className="options-list">
        {item.options.map((opt, i) => (
          <button
            key={i}
            className="option-btn option-text"
            onClick={() => handleResponse(i)}
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  );
}
