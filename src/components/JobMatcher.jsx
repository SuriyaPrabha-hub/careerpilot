import React, { useState, useEffect } from 'react';
import { 
  Briefcase, 
  RotateCcw, 
  Building, 
  MapPin, 
  Check, 
  X, 
  Lightbulb, 
  ArrowRight, 
  Mic,
  TrendingUp
} from 'lucide-react';

export const JobMatcher = ({ resumeText, matches, setMatches, onTabChange, refreshUsage, showToast }) => {
  const [loading, setLoading] = useState(false);

  const fetchJobMatches = async () => {
    if (!resumeText || resumeText.length < 30) {
      showToast('Please upload or paste a resume in the "Resume Intelligence" tab first!', 'warning');
      onTabChange('tab-resume');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/jobs/match', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resumeText })
      });

      const json = await res.json();
      if (!res.ok) {
        if (json.isBudgetBlocked) {
          showToast('Blocked: $5 Budget Cap Reached! Switch to Haiku or Sandbox.', 'danger');
          refreshUsage();
          return;
        }
        throw new Error(json.error || 'Failed to match jobs');
      }

      setMatches(json.data);
      showToast('Multi-job fit rankings updated!', 'success');
      refreshUsage();
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if ((!matches || matches.length === 0) && resumeText && resumeText.length > 30) {
      fetchJobMatches();
    }
  }, [resumeText]);

  return (
    <div>
      <div className="page-header">
        <div className="page-title-grp">
          <h1>Multi-Job Fit & Match Ranking</h1>
          <p>AI evaluates candidate alignment across top tech jobs, calculates ATS match %, and highlights missing keywords.</p>
        </div>

        <button className="btn btn-primary btn-sm" onClick={fetchJobMatches} disabled={loading}>
          {loading ? (
            <><RotateCcw size={15} className="fa-spin" /> Calculating...</>
          ) : (
            <><RotateCcw size={15} /> Re-Calculate Job Rankings</>
          )}
        </button>
      </div>

      {(!matches || matches.length === 0) ? (
        <div className="card" style={{ textAlign: 'center', padding: '3.5rem' }}>
          <Briefcase size={48} color="var(--border-hover)" style={{ margin: '0 auto 1rem' }} />
          <h3 style={{ color: 'var(--text-muted)' }}>No Job Fits Calculated Yet</h3>
          <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', margin: '0.5rem 0 1.5rem' }}>
            Click "Re-Calculate Job Rankings" to match your resume against market jobs.
          </p>
          <button className="btn btn-primary btn-sm" onClick={fetchJobMatches}>Run Match Ranking Now</button>
        </div>
      ) : (
        <div>
          {matches.map((job, idx) => {
            let badgeClass = '';
            if (job.matchPercentage >= 80) badgeClass = '';
            else if (job.matchPercentage >= 65) badgeClass = 'moderate';
            else badgeClass = 'low';

            return (
              <div key={job.id || idx} className="job-card">
                <div className="job-header">
                  <div className="job-title-grp">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
                      <span style={{ fontSize: '0.72rem', background: 'var(--bg-canvas)', border: '1px solid var(--border-light)', padding: '0.15rem 0.5rem', borderRadius: '4px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontWeight: 700 }}>
                        Rank #{idx + 1}
                      </span>
                      <span style={{ fontSize: '0.82rem', color: 'var(--accent-hover)', fontWeight: 700 }}>
                        {job.salary || 'Competitive Market Rate'}
                      </span>
                    </div>
                    <h3>{job.title}</h3>
                    <div className="job-company">
                      <Building size={14} /> <span>{job.company}</span>
                      <span>•</span>
                      <MapPin size={14} /> <span>{job.location}</span>
                    </div>
                  </div>

                  <div className={`match-percentage-badge ${badgeClass}`}>
                    <span>{job.matchPercentage}%</span>
                    <span className="match-label">{job.fitBadge}</span>
                  </div>
                </div>

                {/* Skills Split */}
                <div className="skill-split">
                  <div style={{ marginBottom: '0.5rem' }}>
                    <strong style={{ color: 'var(--emerald-500)', fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                      Matched Skills:
                    </strong>
                    <div style={{ marginTop: '0.25rem' }}>
                      {(job.matchedSkills || []).map((s, i) => (
                        <span key={i} className="matched-pill">✓ {s}</span>
                      ))}
                    </div>
                  </div>

                  <div>
                    <strong style={{ color: 'var(--rose-500)', fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                      Missing ATS Keywords:
                    </strong>
                    <div style={{ marginTop: '0.25rem' }}>
                      {(job.missingSkills || []).length > 0 ? (
                        (job.missingSkills || []).map((s, i) => (
                          <span key={i} className="missing-pill">✕ {s}</span>
                        ))
                      ) : (
                        <span style={{ color: 'var(--emerald-500)', fontSize: '0.8rem', fontWeight: 600 }}>All core requirements matched!</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Tailoring Box */}
                <div className="tailoring-box">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--navy-900)', fontWeight: 700, marginBottom: '0.2rem' }}>
                    <Lightbulb size={16} color="var(--amber-500)" />
                    <span>AI Tailoring Strategy:</span>
                  </div>
                  <p>{job.tailoringRecommendation}</p>
                </div>

                <div style={{ marginTop: '1.25rem', display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                  <button className="btn btn-outline btn-sm" onClick={() => onTabChange('tab-interview')}>
                    <Mic size={15} />
                    <span>Prep Interview for this Role</span>
                  </button>
                  <button className="btn btn-primary btn-sm" onClick={() => onTabChange('tab-roadmap')}>
                    <TrendingUp size={15} />
                    <span>Build Skill Roadmap</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
