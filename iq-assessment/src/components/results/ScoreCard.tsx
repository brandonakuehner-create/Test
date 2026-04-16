import type { CompositeScore } from '../../types/assessment';

interface Props {
  score: CompositeScore;
  variant?: 'primary' | 'secondary';
}

export default function ScoreCard({ score, variant = 'primary' }: Props) {
  return (
    <div className={`score-card score-card-${variant}`}>
      <div className="score-card-header">{score.label}</div>
      <div className="score-card-body">
        <div className="score-main">{score.score}</div>
        <div className="score-details">
          <div className="score-ci">95% CI: [{score.ci95[0]} - {score.ci95[1]}]</div>
          <div className="score-percentile">Percentile: {score.percentile}th</div>
          <div className="score-classification">{score.classification}</div>
          <div className="score-sem">SEM: {score.sem} IQ points</div>
        </div>
      </div>
    </div>
  );
}
