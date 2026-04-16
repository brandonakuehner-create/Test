import type { IndexScore } from '../../types/assessment';

interface Props {
  indexScores: IndexScore[];
}

// Simple radar/spider chart using SVG
function RadarChart({ indexScores }: Props) {
  const cx = 150, cy = 150, maxR = 120;
  const n = indexScores.length;
  const angleStep = (2 * Math.PI) / n;

  // Scale: IQ 40-160 maps to 0-maxR
  const scale = (score: number) => ((score - 40) / 120) * maxR;

  // Grid circles at 70, 85, 100, 115, 130
  const gridLevels = [70, 85, 100, 115, 130];

  // Data points
  const points = indexScores.map((idx, i) => {
    const angle = angleStep * i - Math.PI / 2;
    const r = scale(idx.score);
    return {
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
      labelX: cx + (maxR + 30) * Math.cos(angle),
      labelY: cy + (maxR + 30) * Math.sin(angle),
      label: idx.domain,
      score: idx.score,
    };
  });

  const polygon = points.map((p) => `${p.x},${p.y}`).join(' ');

  return (
    <svg viewBox="0 0 300 300" width="300" height="300" className="radar-chart">
      {/* Grid circles */}
      {gridLevels.map((level) => (
        <circle
          key={level}
          cx={cx} cy={cy}
          r={scale(level)}
          fill="none"
          stroke={level === 100 ? '#666' : '#ddd'}
          strokeWidth={level === 100 ? 1.5 : 0.5}
          strokeDasharray={level === 100 ? '' : '3,3'}
        />
      ))}

      {/* Axis lines */}
      {points.map((p, i) => (
        <line key={i} x1={cx} y1={cy} x2={p.x} y2={p.y} stroke="#ddd" strokeWidth="0.5" />
      ))}

      {/* Data polygon */}
      <polygon points={polygon} fill="rgba(37, 99, 235, 0.2)" stroke="#2563eb" strokeWidth="2" />

      {/* Data points */}
      {points.map((p, i) => (
        <g key={i}>
          <circle cx={p.x} cy={p.y} r="4" fill="#2563eb" />
          <text
            x={p.labelX} y={p.labelY}
            textAnchor="middle" dominantBaseline="middle"
            fontSize="10" fontWeight="bold" fill="#333"
          >
            {p.label}
          </text>
          <text
            x={p.labelX} y={p.labelY + 12}
            textAnchor="middle" fontSize="9" fill="#666"
          >
            {p.score}
          </text>
        </g>
      ))}
    </svg>
  );
}

export default function DomainProfile({ indexScores }: Props) {
  return (
    <div className="domain-profile">
      <h3>Domain Profile</h3>

      <div className="profile-layout">
        <RadarChart indexScores={indexScores} />

        <table className="score-table">
          <thead>
            <tr>
              <th>Index</th>
              <th>Score</th>
              <th>95% CI</th>
              <th>%ile</th>
              <th>Classification</th>
            </tr>
          </thead>
          <tbody>
            {indexScores.map((idx) => (
              <tr key={idx.domain}>
                <td>
                  <strong>{idx.domainLabel}</strong>
                  <span className="domain-abbrev">({idx.domain})</span>
                </td>
                <td className="score-cell">{idx.score}</td>
                <td className="ci-cell">[{idx.ci95[0]}-{idx.ci95[1]}]</td>
                <td>{idx.percentile}th</td>
                <td className="classification-cell">{idx.classification}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Clinical flags */}
      {indexScores.some((idx) => idx.clinicalFlags.length > 0) && (
        <div className="clinical-flags">
          {indexScores
            .filter((idx) => idx.clinicalFlags.length > 0)
            .map((idx) => (
              <div key={idx.domain} className="flag-group">
                <strong>{idx.domain}:</strong>
                {idx.clinicalFlags.map((flag, i) => (
                  <span key={i} className="flag-item">{flag}</span>
                ))}
              </div>
            ))}
        </div>
      )}
    </div>
  );
}
