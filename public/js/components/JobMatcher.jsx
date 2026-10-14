const JobMatcher = ({ resumeText, matches, setMatches, onTabChange, refreshUsage, showToast }) => {
  const [loading, setLoading] = React.useState(false);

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

  React.useEffect(() => {
    if ((!matches || matches.length === 0) && resumeText && resumeText.length > 30) {
      fetchJobMatches();
    }
  }, [resumeText]);

  return (
    <div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-header">
          <div>
            <h2 className="card-title">
              <i className="fa-solid fa-briefcase" style={{ color: 'var(--primary)' }}></i> Multi-Job Fit & Match Ranking
            </h2>
            <p className="card-subtitle">
              Calculates match percentage, evaluates required tech stacks (React, Node, Supabase, Cloud), and pinpoints missing ATS keywords.
            </p>
          </div>
          <button className="btn btn-primary btn-sm" onClick={fetchJobMatches} disabled={loading}>
            {loading ? (
              <><i className="fa-solid fa-spinner fa-spin"></i> Calculating...</>
            ) : (
              <><i className="fa-solid fa-rotate"></i> Re-Calculate Job Rankings</>
            )}
          </button>
        </div>
      </div>

      {/* Matches Grid */}
      {(!matches || matches.length === 0) ? (
        <div className="card" style={{ textAlign: 'center', padding: '3.5rem' }}>
          <i className="fa-solid fa-briefcase" style={{ fontSize: '2.5rem', color: 'var(--text-sub)', marginBottom: '1rem' }}></i>
          <h3 style={{ color: 'var(--text-muted)' }}>No Job Fits Calculated Yet</h3>
          <p style={{ fontSize: '0.88rem', color: 'var(--text-sub)', margin: '0.5rem 0 1.5rem' }}>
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
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.3rem' }}>
                      <span style={{ fontSize: '0.75rem', background: 'rgba(255,255,255,0.06)', padding: '0.15rem 0.5rem', borderRadius: '4px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                        Rank #{idx + 1}
                      </span>
                      <span style={{ fontSize: '0.8rem', color: 'var(--primary)', fontWeight: 600 }}>
                        {job.salary || 'Competitive'}
                      </span>
                    </div>
                    <h3>{job.title}</h3>
                    <div className="job-company">
                      <i className="fa-solid fa-building" style={{ marginRight: '0.3rem' }}></i> {job.company} • 
                      <i className="fa-solid fa-location-dot" style={{ marginLeft: '0.4rem', marginRight: '0.2rem' }}></i> {job.location}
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
                    <strong style={{ color: '#34d399', fontSize: '0.82rem', textTransform: 'uppercase' }}>Matched Skills:</strong>
                    <div style={{ marginTop: '0.2rem' }}>
                      {(job.matchedSkills || []).map((s, i) => (
                        <span key={i} className="matched-pill">✓ {s}</span>
                      ))}
                    </div>
                  </div>

                  <div>
                    <strong style={{ color: '#f87171', fontSize: '0.82rem', textTransform: 'uppercase' }}>Missing ATS Keywords:</strong>
                    <div style={{ marginTop: '0.2rem' }}>
                      {(job.missingSkills || []).length > 0 ? (
                        (job.missingSkills || []).map((s, i) => (
                          <span key={i} className="missing-pill">✕ {s}</span>
                        ))
                      ) : (
                        <span style={{ color: '#34d399', fontSize: '0.8rem' }}>All core requirements matched!</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Tailoring Box */}
                <div className="tailoring-box">
                  <strong style={{ color: '#fff', display: 'block', marginBottom: '0.2rem' }}>
                    <i className="fa-solid fa-lightbulb" style={{ color: '#fbbf24' }}></i> AI Tailoring Strategy:
                  </strong>
                  {job.tailoringRecommendation}
                </div>

                <div style={{ marginTop: '1rem', display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
                  <button className="btn btn-outline btn-sm" onClick={() => onTabChange('tab-interview')}>
                    <i className="fa-solid fa-microphone"></i> Prep Interview for this Role
                  </button>
                  <button className="btn btn-primary btn-sm" onClick={() => onTabChange('tab-roadmap')}>
                    <i className="fa-solid fa-road"></i> Build Skill Roadmap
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
