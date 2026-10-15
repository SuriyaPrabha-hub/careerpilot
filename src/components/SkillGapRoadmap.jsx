import React, { useState, useEffect } from 'react';
import { 
  TrendingUp, 
  AlertTriangle, 
  Hourglass, 
  Hammer, 
  BookOpen, 
  RotateCcw,
  CheckCircle2,
  Calendar
} from 'lucide-react';

export const SkillGapRoadmap = ({ resumeText, refreshUsage, showToast }) => {
  const [targetRole, setTargetRole] = useState('Senior Full Stack Engineer (React/Node/Supabase)');
  const [loading, setLoading] = useState(false);
  const [gapData, setGapData] = useState(null);
  const [roadmapData, setRoadmapData] = useState(null);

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

  useEffect(() => {
    if (resumeText && resumeText.trim().length > 30) {
      fetchRoadmap();
    }
  }, [resumeText, targetRole]);

  return (
    <div>
      <div className="page-header">
        <div className="page-title-grp">
          <h1>Skill Gap Analysis & Personalized Learning Roadmap</h1>
          <p>Bridge the divide between your current resume and target engineering roles with a structured 8-week milestone curriculum.</p>
        </div>
      </div>

      <div className="grid-2">
        {/* Left Column: Skill Gap Diagnostics */}
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">
                <AlertTriangle size={20} color="var(--amber-500)" />
                Skill Gap Diagnostics
              </h2>
              <p className="card-subtitle">Prioritized analysis of hiring blockers</p>
            </div>
          </div>

          <div style={{ marginBottom: '1.25rem' }}>
            <label style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '0.4rem', display: 'block' }}>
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
                {loading ? <RotateCcw size={15} className="fa-spin" /> : 'Analyze'}
              </button>
            </div>
          </div>

          {gapData ? (
            <div>
              <div style={{ marginBottom: '1.25rem', background: 'var(--bg-canvas)', padding: '0.95rem', borderRadius: 'var(--radius-md)', borderLeft: '3px solid var(--amber-500)' }}>
                <strong style={{ color: 'var(--amber-500)', fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Strategic Priority:
                </strong>
                <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
                  {gapData.actionPlanSummary}
                </p>
              </div>

              {(gapData.criticalGaps || []).map((g, i) => (
                <div key={i} className="gap-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.4rem' }}>
                    <h4 style={{ color: 'var(--navy-900)', fontSize: '0.95rem', fontWeight: 700 }}>{g.skill}</h4>
                    <span className={`gap-priority-badge ${g.priority || 'CRITICAL'}`}>{g.priority || 'CRITICAL'}</span>
                  </div>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>{g.description}</p>
                  <div style={{ fontSize: '0.78rem', color: 'var(--accent-hover)', display: 'flex', alignItems: 'center', gap: '0.35rem', fontWeight: 600 }}>
                    <Hourglass size={14} />
                    <span>Estimated time to acquire: <strong>{g.estimatedWeeks}</strong></span>
                  </div>
                </div>
              ))}

              {(gapData.niceToHaveGaps || []).map((g, i) => (
                <div key={i} className="gap-card" style={{ borderColor: 'var(--accent-border)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.4rem' }}>
                    <h4 style={{ color: 'var(--navy-900)', fontSize: '0.95rem', fontWeight: 700 }}>{g.skill}</h4>
                    <span className="gap-priority-badge MEDIUM">{g.priority || 'MEDIUM'}</span>
                  </div>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>{g.description}</p>
                  <div style={{ fontSize: '0.78rem', color: 'var(--accent-violet)', display: 'flex', alignItems: 'center', gap: '0.35rem', fontWeight: 600 }}>
                    <Hourglass size={14} />
                    <span>Estimated time to acquire: <strong>{g.estimatedWeeks}</strong></span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '3rem 1rem' }}>
              <AlertTriangle size={36} color="var(--border-hover)" style={{ margin: '0 auto 0.75rem' }} />
              <h4 style={{ color: 'var(--text-muted)' }}>No Skill Gaps Analyzed Yet</h4>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: '0.4rem 0 1rem' }}>
                Select your target role and click 'Analyze' to detect missing skills and blockers.
              </p>
            </div>
          )}
        </div>

        {/* Right Column: 8-Week Sprint Plan */}
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">
                <Calendar size={20} color="var(--accent-blue-violet)" />
                Personalized 8-Week Roadmap
              </h2>
              <p className="card-subtitle">Curated sprints, milestones, and portfolio capstone projects</p>
            </div>
          </div>

          {roadmapData ? (
            <div style={{ paddingTop: '0.5rem' }}>
              {(roadmapData.phases || []).map((p, idx) => (
                <div key={idx} className="timeline-step">
                  <h4>{p.phase}</h4>
                  <p style={{ fontSize: '0.85rem', color: 'var(--accent-hover)', fontWeight: 700 }}>Focus: {p.focus}</p>

                  <ul className="milestones-list">
                    {(p.milestones || []).map((m, mi) => (
                      <li key={mi}>{m}</li>
                    ))}
                  </ul>

                  <div className="roadmap-project-box">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: 700, fontSize: '0.78rem', textTransform: 'uppercase', marginBottom: '0.2rem' }}>
                      <Hammer size={14} />
                      <span>Portfolio Capstone Project:</span>
                    </div>
                    <p>{p.handsOnProject}</p>
                  </div>

                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <BookOpen size={13} />
                    <span>Key Resources: {(p.recommendedResources || []).join(' • ')}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '3rem 1rem' }}>
              <Calendar size={36} color="var(--border-hover)" style={{ margin: '0 auto 0.75rem' }} />
              <h4 style={{ color: 'var(--text-muted)' }}>No Roadmap Generated Yet</h4>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', margin: '0.4rem 0 1rem' }}>
                Your custom 8-week structured learning milestones will appear here after clicking 'Analyze'.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
