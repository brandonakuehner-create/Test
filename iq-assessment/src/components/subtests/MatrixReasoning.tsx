import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ItemResponse, MatrixCell, SubtestResult } from '../../types/assessment';
import { generateMatrixItems } from '../../data/items';
import { rawToScaled } from '../../engine/scoring';

interface Props {
  onComplete: (result: SubtestResult) => void;
}

function ShapeCell({ shape, fill, size, rotation }: MatrixCell) {
  const cx = 40, cy = 40;
  const shapes: Record<string, React.ReactNode> = {
    circle: <circle cx={cx} cy={cy} r={size} fill={fill} stroke="#333" strokeWidth="1.5" />,
    square: <rect x={cx - size} y={cy - size} width={size * 2} height={size * 2} fill={fill} stroke="#333" strokeWidth="1.5" />,
    triangle: (
      <polygon
        points={`${cx},${cy - size} ${cx - size},${cy + size} ${cx + size},${cy + size}`}
        fill={fill} stroke="#333" strokeWidth="1.5"
      />
    ),
    diamond: (
      <polygon
        points={`${cx},${cy - size} ${cx + size},${cy} ${cx},${cy + size} ${cx - size},${cy}`}
        fill={fill} stroke="#333" strokeWidth="1.5"
      />
    ),
    star: (
      <polygon
        points={starPoints(cx, cy, size, size * 0.4, 5)}
        fill={fill} stroke="#333" strokeWidth="1.5"
      />
    ),
    hexagon: (
      <polygon
        points={hexPoints(cx, cy, size)}
        fill={fill} stroke="#333" strokeWidth="1.5"
      />
    ),
  };

  return (
    <g transform={`rotate(${rotation} ${cx} ${cy})`}>
      {shapes[shape] || shapes.circle}
    </g>
  );
}

function starPoints(cx: number, cy: number, outer: number, inner: number, points: number): string {
  const coords: string[] = [];
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const angle = (Math.PI * i) / points - Math.PI / 2;
    coords.push(`${cx + r * Math.cos(angle)},${cy + r * Math.sin(angle)}`);
  }
  return coords.join(' ');
}

function hexPoints(cx: number, cy: number, r: number): string {
  const coords: string[] = [];
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI * i) / 3 - Math.PI / 6;
    coords.push(`${cx + r * Math.cos(angle)},${cy + r * Math.sin(angle)}`);
  }
  return coords.join(' ');
}

function MissingCell() {
  return (
    <g>
      <rect x="5" y="5" width="70" height="70" fill="#f0f0f0" stroke="#999" strokeWidth="2" strokeDasharray="5,5" rx="4" />
      <text x="40" y="45" textAnchor="middle" fontSize="24" fill="#999">?</text>
    </g>
  );
}

export default function MatrixReasoning({ onComplete }: Props) {
  const items = useMemo(() => generateMatrixItems(), []);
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
          subtestId: 'matrixReasoning',
          domain: 'FRI',
          rawScore,
          maxPossible: items.length,
          scaledScore: rawToScaled('matrixReasoning', rawScore),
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
        <h2>Matrix Reasoning</h2>
        <div className="progress-text">
          Item {currentIndex + 1} of {items.length}
        </div>
        <div className="progress-bar">
          <div className="progress-fill" style={{ width: `${((currentIndex) / items.length) * 100}%` }} />
        </div>
      </div>

      <p className="instruction">Select the piece that completes the pattern.</p>

      <div className="matrix-grid">
        <svg viewBox="0 0 300 300" width="300" height="300">
          {/* Grid lines */}
          <rect x="0" y="0" width="300" height="300" fill="none" stroke="#ccc" strokeWidth="2" rx="8" />
          <line x1="100" y1="0" x2="100" y2="300" stroke="#ccc" strokeWidth="1" />
          <line x1="200" y1="0" x2="200" y2="300" stroke="#ccc" strokeWidth="1" />
          <line x1="0" y1="100" x2="300" y2="100" stroke="#ccc" strokeWidth="1" />
          <line x1="0" y1="200" x2="300" y2="200" stroke="#ccc" strokeWidth="1" />

          {item.grid.map((cell, i) => {
            const col = i % 3;
            const row = Math.floor(i / 3);
            return (
              <g key={i} transform={`translate(${col * 100 + 10}, ${row * 100 + 10})`}>
                <svg viewBox="0 0 80 80" width="80" height="80">
                  {cell === null ? <MissingCell /> : <ShapeCell {...cell} />}
                </svg>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="options-grid matrix-options">
        {item.options.map((opt, i) => (
          <button
            key={i}
            className="option-btn matrix-option"
            onClick={() => handleResponse(i)}
          >
            <svg viewBox="0 0 80 80" width="70" height="70">
              <ShapeCell {...opt} />
            </svg>
          </button>
        ))}
      </div>
    </div>
  );
}
