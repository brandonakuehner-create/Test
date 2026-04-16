import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ItemResponse, SubtestResult } from '../../types/assessment';
import { generateMentalRotationItems } from '../../data/items';
import { rawToScaled } from '../../engine/scoring';

interface Props {
  onComplete: (result: SubtestResult) => void;
}

interface Block {
  x: number;
  y: number;
  z: number;
}

interface BlockShapeProps {
  blocks: Block[];
  size?: number;
}

// Simple isometric 3D block rendering
function BlockShape({ blocks, size = 120 }: BlockShapeProps) {
  const isoX = (x: number, y: number) => (x - y) * 20;
  const isoY = (x: number, y: number, z: number) => (x + y) * 10 - z * 20;

  // Sort blocks for proper drawing order (back to front)
  const sorted = [...blocks].sort(
    (a, b) => (a.x + a.y - a.z) - (b.x + b.y - b.z)
  );

  // Center the shape
  const allX = sorted.map((b) => isoX(b.x, b.y));
  const allY = sorted.map((b) => isoY(b.x, b.y, b.z));
  const minX = Math.min(...allX);
  const maxX = Math.max(...allX);
  const minY = Math.min(...allY);
  const maxY = Math.max(...allY);
  const offsetX = size / 2 - (minX + maxX) / 2;
  const offsetY = size / 2 - (minY + maxY) / 2;

  return (
    <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size}>
      {sorted.map((block, i) => {
        const bx = isoX(block.x, block.y) + offsetX;
        const by = isoY(block.x, block.y, block.z) + offsetY;

        // Top face
        const topPoints = [
          `${bx},${by - 10}`,
          `${bx + 20},${by}`,
          `${bx},${by + 10}`,
          `${bx - 20},${by}`,
        ].join(' ');

        // Left face
        const leftPoints = [
          `${bx - 20},${by}`,
          `${bx},${by + 10}`,
          `${bx},${by + 30}`,
          `${bx - 20},${by + 20}`,
        ].join(' ');

        // Right face
        const rightPoints = [
          `${bx + 20},${by}`,
          `${bx},${by + 10}`,
          `${bx},${by + 30}`,
          `${bx + 20},${by + 20}`,
        ].join(' ');

        return (
          <g key={i}>
            <polygon points={topPoints} fill="#6ba3f7" stroke="#333" strokeWidth="0.8" />
            <polygon points={leftPoints} fill="#4a86d8" stroke="#333" strokeWidth="0.8" />
            <polygon points={rightPoints} fill="#3a6cb8" stroke="#333" strokeWidth="0.8" />
          </g>
        );
      })}
    </svg>
  );
}

export default function MentalRotation({ onComplete }: Props) {
  const items = useMemo(() => generateMentalRotationItems(), []);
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
          subtestId: 'mentalRotation',
          domain: 'VSI',
          rawScore,
          maxPossible: items.length,
          scaledScore: rawToScaled('mentalRotation', rawScore),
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
        <h2>3D Mental Rotation</h2>
        <div className="progress-text">
          Item {currentIndex + 1} of {items.length}
        </div>
        <div className="progress-bar">
          <div className="progress-fill" style={{ width: `${((currentIndex) / items.length) * 100}%` }} />
        </div>
      </div>

      <p className="instruction">
        Which option shows the same shape as the target, just rotated?
      </p>

      <div className="rotation-target">
        <div className="rotation-label">Target</div>
        <BlockShape blocks={item.targetBlocks} size={150} />
      </div>

      <div className="rotation-options">
        {item.options.map((opt, i) => (
          <button
            key={i}
            className="option-btn rotation-option"
            onClick={() => handleResponse(i)}
          >
            <BlockShape blocks={opt.blocks} size={120} />
          </button>
        ))}
      </div>
    </div>
  );
}
