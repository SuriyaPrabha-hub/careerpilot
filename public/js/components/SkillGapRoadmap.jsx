const SkillGapRoadmap = ({ resumeText, refreshUsage, showToast }) => {
  const [targetRole, setTargetRole] = React.useState('Senior Full Stack Engineer (React/Node/Supabase)');
  const [loading, setLoading] = React.useState(false);
  const [gapData, setGapData] = React.useState(null);
  const [roadmapData, setRoadmapData] = React.useState(null);

  const fetchRoadmap = async () => {
    setLoading(true);
    try {
      const [gapRes, roadmapRes] = await Promise.all([
        fetch('/api/skills/gap', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ resumeText, targetRole })
        }),
        fetch('/api/roadmap/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ resumeText, targetRole })
        })
      ]);

      const gapJson = await gapRes.json();
      const roadmapJson = await roadmapRes.json();

      if (gapJson.isBudgetBlocked || roadmapJson.isBudgetBlocked) {
        showToast('API Blocked: $5 Budget Cap reached! Switch to Haiku or Sandbox.', 'danger');
        refreshUsage();
        return;
      }

      setGapData(gapJson.data);
      setRoadmapData(roadmapJson.data);
      showToast('Skill gap diagnostics and 8-week sprint plan ready!', 'success');
      refreshUsage();
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    fetchRoadmap();
  }, [targetRole]);

  return (
    <div className="grid-2">
      {/* Skill Gap Column */}
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">
              <i className="fa-solid fa-triangle-exclamation" style={{ color: 'var(--warning)' }}></i> Skill Gap Diagnostics
            </h2>
            <p className="card-subtitle">Identifies critical blockers separating your resume from target roles</p>
          </div>
        </div>

        <div style={{ marginBottom: '1.25rem' }}>
          <label style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.4rem', display: 'block' }}>
            Target Dream Role:
          </label>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <select 
              className="select-field" 
              value={targetRole} 
              onChange={(e) => setTargetRole(e.target.value)}
            >
              <option value="Senior Full Stack Engineer (React/Node/Supabase)">Senior Full Stack Engineer (React/Node/Supabase)</option>
              <option value="AI / LLM Solutions Engineer">AI / LLM Solutions Engineer</option>
              <option value="Cloud DevOps & Platform SRE">Cloud DevOps & Platform SRE</option>
              <option value="Frontend Architecture Specialist">Frontend Architecture Specialist</option>
            </select>
            <button className="btn btn-primary btn-sm" onClick={fetchRoadmap} disabled={loading}>
              {loading ? <i className="fa-solid fa-spinner fa-spin"></i> : 'Analyze'}
            </button>
          </div>
        </div>

        {gapData ? (
          <div>
            <div style={{ marginBottom: '1rem', background: 'rgba(255,255,255,0.03)', padding: '0.85rem', borderRadius: 'var(--radius-sm)', borderLeft: '3px solid var(--warning)' }}>
              <strong style={{ color: '#fbbf24', fontSize: '0.82rem', textTransform: 'uppercase' }}>Strategic Recommendation:</strong>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                {gapData.actionPlanSummary}
              </p>
            </div>

            {(gapData.criticalGaps || []).map((g, i) => (
              <div key={i} className="gap-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.4rem' }}>
                  <h4 style={{ color: '#fff', fontSize: '0.95rem' }}>{g.skill}</h4>
                  <span className={`gap-priority-badge ${g.priority || 'CRITICAL'}`}>{g.priority || 'CRITICAL'}</span>
                </div>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>{g.description}</p>
                <div style={{ fontSize: '0.78rem', color: '#38bdf8', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <i className="fa-solid fa-hourglass-half"></i> Estimated learning time: <strong>{g.estimatedWeeks}</strong>
                </div>
              </div>
            ))}

            {(gapData.niceToHaveGaps || []).map((g, i) => (
              <div key={i} className="gap-card" style={{ borderColor: 'rgba(6, 182, 212, 0.2)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.4rem' }}>
                  <h4 style={{ color: '#fff', fontSize: '0.95rem' }}>{g.skill}</h4>
                  <span className="gap-priority-badge MEDIUM">{g.priority || 'MEDIUM'}</span>
                </div>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>{g.description}</p>
                <div style={{ fontSize: '0.78rem', color: '#a78bfa', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <i className="fa-solid fa-hourglass-half"></i> Estimated learning time: <strong>{g.estimatedWeeks}</strong>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p style={{ color: 'var(--text-sub)', textAlign: 'center', padding: '2rem' }}>Loading gap analysis...</p>
        )}
      </div>

      {/* 8-Week Roadmap Column */}
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">
              <i className="fa-solid fa-road" style={{ color: 'var(--accent)' }}></i> Personalized 8-Week Roadmap
            </h2>
            <p className="card-subtitle">Sprint milestones, portfolio capstones, and curated study references</p>
          </div>
        </div>

        {roadmapData ? (
          <div style={{ paddingTop: '0.5rem' }}>
            {(roadmapData.phases || []).map((p, idx) => (
              <div key={idx} className="timeline-step">
                <h4>{p.phase}</h4>
                <p style={{ fontSize: '0.85rem', color: 'var(--primary)', fontWeight: 600 }}>Focus: {p.focus}</p>

                <ul className="milestones-list">
                  {(p.milestones || []).map((m, mi) => (
                    <li key={mi}>{m}</li>
                  ))}
                </ul>

                <div className="roadmap-project-box">
                  <strong style={{ display: 'block', fontSize: '0.8rem', textTransform: 'uppercase', marginBottom: '0.2rem' }}>
                    <i className="fa-solid fa-hammer"></i> Portfolio Capstone:
                  </strong>
                  {p.handsOnProject}
                </div>

                <div style={{ fontSize: '0.75rem', color: 'var(--text-sub)', marginTop: '0.5rem' }}>
                  <i className="fa-solid fa-book-open"></i> Resources: {(p.recommendedResources || []).join(' • ')}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p style={{ color: 'var(--text-sub)', textAlign: 'center', padding: '2rem' }}>Loading roadmap...</p>
        )}
      </div>
    </div>
  );
};
