import { useCallback, useState } from 'react';
import type {
  AssessmentPhase,
  AssessmentResults,
  ClinicalProfile,
  SubtestId,
  SubtestResult,
  SubtestStatus,
} from './types/assessment';
import { DEFAULT_SUBTEST_ORDER, SUBTEST_CONFIGS } from './data/constants';
import { scoreAssessment } from './engine/scoring';

import ConsentDisclaimer from './components/shell/ConsentDisclaimer';
import ClinicalProfileInput from './components/shell/ClinicalProfileInput';
import EnvironmentCheck from './components/shell/EnvironmentCheck';
import SubtestIntro from './components/shell/SubtestIntro';
import ResultsReport from './components/results/ResultsReport';

import MatrixReasoning from './components/subtests/MatrixReasoning';
import FigureSeries from './components/subtests/FigureSeries';
import Vocabulary from './components/subtests/Vocabulary';
import VerbalAnalogies from './components/subtests/VerbalAnalogies';
import DigitSpan from './components/subtests/DigitSpan';
import DigitSymbol from './components/subtests/DigitSymbol';
import MentalRotation from './components/subtests/MentalRotation';

import './App.css';

const SUBTEST_COMPONENTS: Record<SubtestId, React.ComponentType<{ onComplete: (result: SubtestResult) => void }>> = {
  matrixReasoning: MatrixReasoning,
  figureSeries: FigureSeries,
  vocabulary: Vocabulary,
  verbalAnalogies: VerbalAnalogies,
  digitSpan: DigitSpan,
  digitSymbol: DigitSymbol,
  mentalRotation: MentalRotation,
};

function initStatuses(): Record<SubtestId, SubtestStatus> {
  const statuses = {} as Record<SubtestId, SubtestStatus>;
  for (const id of DEFAULT_SUBTEST_ORDER) {
    statuses[id] = 'pending';
  }
  return statuses;
}

export default function App() {
  const [phase, setPhase] = useState<AssessmentPhase>('consent');
  const [clinicalProfile, setClinicalProfile] = useState<ClinicalProfile | null>(null);
  const [currentSubtestIndex, setCurrentSubtestIndex] = useState(0);
  const [showIntro, setShowIntro] = useState(true);
  const [subtestStatuses, setSubtestStatuses] = useState(initStatuses);
  const [subtestResults, setSubtestResults] = useState<Partial<Record<SubtestId, SubtestResult>>>({});
  const [startTime, setStartTime] = useState<number>(0);
  const [results, setResults] = useState<AssessmentResults | null>(null);

  const handleConsent = useCallback(() => {
    setPhase('clinicalProfile');
  }, []);

  const handleProfileSubmit = useCallback((profile: ClinicalProfile) => {
    setClinicalProfile(profile);
    setPhase('environmentCheck');
  }, []);

  const handleEnvPass = useCallback(() => {
    setStartTime(Date.now());
    setPhase('testing');
  }, []);

  const handleStartSubtest = useCallback(() => {
    const subtestId = DEFAULT_SUBTEST_ORDER[currentSubtestIndex];
    setSubtestStatuses((prev) => ({ ...prev, [subtestId]: 'active' }));
    setShowIntro(false);
  }, [currentSubtestIndex]);

  const handleSubtestComplete = useCallback(
    (result: SubtestResult) => {
      const subtestId = DEFAULT_SUBTEST_ORDER[currentSubtestIndex];
      setSubtestResults((prev) => ({ ...prev, [subtestId]: result }));
      setSubtestStatuses((prev) => ({ ...prev, [subtestId]: 'completed' }));

      if (currentSubtestIndex + 1 < DEFAULT_SUBTEST_ORDER.length) {
        setCurrentSubtestIndex((i) => i + 1);
        setShowIntro(true);
      } else {
        const allResults = { ...subtestResults, [subtestId]: result };
        const finalResults = scoreAssessment(allResults, clinicalProfile!, startTime);
        setResults(finalResults);
        setPhase('results');
      }
    },
    [currentSubtestIndex, subtestResults, clinicalProfile, startTime]
  );

  if (phase === 'consent') {
    return (
      <div className="app-container">
        <ConsentDisclaimer onConsent={handleConsent} />
      </div>
    );
  }

  if (phase === 'clinicalProfile') {
    return (
      <div className="app-container">
        <ClinicalProfileInput onSubmit={handleProfileSubmit} />
      </div>
    );
  }

  if (phase === 'environmentCheck') {
    return (
      <div className="app-container">
        <EnvironmentCheck onPass={handleEnvPass} />
      </div>
    );
  }

  if (phase === 'testing') {
    const currentSubtestId = DEFAULT_SUBTEST_ORDER[currentSubtestIndex];
    const config = SUBTEST_CONFIGS.find((c) => c.id === currentSubtestId)!;
    const SubtestComponent = SUBTEST_COMPONENTS[currentSubtestId];
    const completedCount = Object.values(subtestStatuses).filter((s) => s === 'completed').length;

    return (
      <div className="app-container">
        <div className="overall-progress">
          <div className="overall-progress-bar">
            <div
              className="overall-progress-fill"
              style={{ width: `${(completedCount / DEFAULT_SUBTEST_ORDER.length) * 100}%` }}
            />
          </div>
          <div className="overall-progress-text">
            {completedCount} of {DEFAULT_SUBTEST_ORDER.length} subtests complete
          </div>
        </div>

        {showIntro ? (
          <SubtestIntro
            config={config}
            index={currentSubtestIndex}
            total={DEFAULT_SUBTEST_ORDER.length}
            onStart={handleStartSubtest}
          />
        ) : (
          <SubtestComponent onComplete={handleSubtestComplete} />
        )}
      </div>
    );
  }

  if (phase === 'results' && results) {
    return (
      <div className="app-container">
        <ResultsReport results={results} />
      </div>
    );
  }

  return (
    <div className="app-container">
      <p>Loading...</p>
    </div>
  );
}
