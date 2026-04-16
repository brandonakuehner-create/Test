import { useState } from 'react';
import type { ClinicalProfile } from '../../types/assessment';
import { DEFAULT_CLINICAL_PROFILE } from '../../data/constants';

interface Props {
  onSubmit: (profile: ClinicalProfile) => void;
}

export default function ClinicalProfileInput({ onSubmit }: Props) {
  const [profile, setProfile] = useState<ClinicalProfile>(DEFAULT_CLINICAL_PROFILE);

  const update = <K extends keyof ClinicalProfile>(
    key: K,
    field: string,
    value: number | boolean | string
  ) => {
    setProfile((prev) => ({
      ...prev,
      [key]: { ...prev[key], [field]: value },
    }));
  };

  return (
    <div className="clinical-profile-container">
      <h2>Clinical Profile</h2>
      <p className="instruction">
        Enter your current clinical information. This is used to calculate
        adjusted scores that account for the cognitive impact of psychiatric
        conditions. Toggle conditions on/off as applicable.
      </p>

      <div className="profile-grid">
        {/* Depression */}
        <div className="profile-card">
          <div className="profile-card-header">
            <label className="toggle-label">
              <input
                type="checkbox"
                checked={profile.depression.enabled}
                onChange={(e) => update('depression', 'enabled', e.target.checked)}
              />
              Depression
            </label>
          </div>
          {profile.depression.enabled && (
            <div className="profile-card-body">
              <label>
                PHQ-9 Score (0-27)
                <input
                  type="number"
                  min={0}
                  max={27}
                  value={profile.depression.phq9}
                  onChange={(e) => update('depression', 'phq9', +e.target.value)}
                />
              </label>
              <div className="severity-badge">{profile.depression.severity.replace('_', ' ')}</div>
            </div>
          )}
        </div>

        {/* Anxiety */}
        <div className="profile-card">
          <div className="profile-card-header">
            <label className="toggle-label">
              <input
                type="checkbox"
                checked={profile.anxiety.enabled}
                onChange={(e) => update('anxiety', 'enabled', e.target.checked)}
              />
              Anxiety
            </label>
          </div>
          {profile.anxiety.enabled && (
            <div className="profile-card-body">
              <label>
                GAD-7 Score (0-21)
                <input
                  type="number"
                  min={0}
                  max={21}
                  value={profile.anxiety.gad7}
                  onChange={(e) => update('anxiety', 'gad7', +e.target.value)}
                />
              </label>
              <div className="severity-badge">{profile.anxiety.severity}</div>
            </div>
          )}
        </div>

        {/* PTSD */}
        <div className="profile-card">
          <div className="profile-card-header">
            <label className="toggle-label">
              <input
                type="checkbox"
                checked={profile.ptsd.enabled}
                onChange={(e) => update('ptsd', 'enabled', e.target.checked)}
              />
              PTSD
            </label>
          </div>
          {profile.ptsd.enabled && (
            <div className="profile-card-body">
              <label>
                PCL-5 Score (0-80)
                <input
                  type="number"
                  min={0}
                  max={80}
                  value={profile.ptsd.pcl5}
                  onChange={(e) => update('ptsd', 'pcl5', +e.target.value)}
                />
              </label>
              <label className="toggle-label">
                <input
                  type="checkbox"
                  checked={profile.ptsd.clusterD}
                  onChange={(e) => update('ptsd', 'clusterD', e.target.checked)}
                />
                Cluster D Dominant
              </label>
            </div>
          )}
        </div>

        {/* ADHD */}
        <div className="profile-card">
          <div className="profile-card-header">
            <label className="toggle-label">
              <input
                type="checkbox"
                checked={profile.adhd.enabled}
                onChange={(e) => update('adhd', 'enabled', e.target.checked)}
              />
              ADHD
            </label>
          </div>
          {profile.adhd.enabled && (
            <div className="profile-card-body">
              <label className="toggle-label">
                <input
                  type="checkbox"
                  checked={profile.adhd.medicated}
                  onChange={(e) => update('adhd', 'medicated', e.target.checked)}
                />
                Currently Medicated
              </label>
              <label>
                Presentation
                <select
                  value={profile.adhd.presentation}
                  onChange={(e) => update('adhd', 'presentation', e.target.value)}
                >
                  <option value="combined">Combined</option>
                  <option value="inattentive">Inattentive</option>
                  <option value="hyperactive">Hyperactive-Impulsive</option>
                </select>
              </label>
            </div>
          )}
        </div>

        {/* Sleep */}
        <div className="profile-card">
          <div className="profile-card-header">
            <label className="toggle-label">
              <input
                type="checkbox"
                checked={profile.sleep.enabled}
                onChange={(e) => update('sleep', 'enabled', e.target.checked)}
              />
              Sleep Deprivation
            </label>
          </div>
          {profile.sleep.enabled && (
            <div className="profile-card-body">
              <label>
                Average Hours/Night
                <input
                  type="number"
                  min={0}
                  max={12}
                  step={0.5}
                  value={profile.sleep.avgHours}
                  onChange={(e) => update('sleep', 'avgHours', +e.target.value)}
                />
              </label>
              <label className="toggle-label">
                <input
                  type="checkbox"
                  checked={profile.sleep.chronic}
                  onChange={(e) => update('sleep', 'chronic', e.target.checked)}
                />
                Chronic (&gt;2 weeks)
              </label>
            </div>
          )}
        </div>

        {/* Alexithymia */}
        <div className="profile-card">
          <div className="profile-card-header">
            <label className="toggle-label">
              <input
                type="checkbox"
                checked={profile.alexithymia.enabled}
                onChange={(e) => update('alexithymia', 'enabled', e.target.checked)}
              />
              Alexithymia
            </label>
          </div>
          {profile.alexithymia.enabled && (
            <div className="profile-card-body">
              <label>
                Severity (0-{profile.alexithymia.max})
                <input
                  type="number"
                  min={0}
                  max={profile.alexithymia.max}
                  value={profile.alexithymia.score}
                  onChange={(e) => update('alexithymia', 'score', +e.target.value)}
                />
              </label>
            </div>
          )}
        </div>
      </div>

      <button className="btn-primary" onClick={() => onSubmit(profile)}>
        Continue to Assessment
      </button>
    </div>
  );
}
