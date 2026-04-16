import type { SubtestConfig } from '../../types/assessment';

interface Props {
  config: SubtestConfig;
  index: number;
  total: number;
  onStart: () => void;
}

export default function SubtestIntro({ config, index, total, onStart }: Props) {
  return (
    <div className="subtest-intro">
      <div className="subtest-intro-badge">
        Subtest {index + 1} of {total}
      </div>
      <h2>{config.name}</h2>
      <p className="instruction">{config.description}</p>

      <div className="subtest-meta">
        <div className="meta-item">
          <span className="meta-label">Domain</span>
          <span className="meta-value">{config.domain}</span>
        </div>
        <div className="meta-item">
          <span className="meta-label">Est. Time</span>
          <span className="meta-value">~{config.estimatedMinutes} min</span>
        </div>
        {config.itemCount > 0 && (
          <div className="meta-item">
            <span className="meta-label">Items</span>
            <span className="meta-value">{config.itemCount}</span>
          </div>
        )}
      </div>

      <button className="btn-primary" onClick={onStart}>
        Begin Subtest
      </button>
    </div>
  );
}
