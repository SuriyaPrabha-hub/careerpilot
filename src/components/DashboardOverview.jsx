import React from 'react';
import { 
  FileCheck2, 
  Briefcase, 
  Award, 
  DollarSign, 
  ArrowRight, 
  TrendingUp, 
  Zap, 
  Sparkles, 
  Clock, 
  ShieldCheck,
  FileSpreadsheet
} from 'lucide-react';
import { AnalyticsCharts } from './AnalyticsCharts';

export const DashboardOverview = ({ usage, analysisData, matches, onTabChange }) => {
  const topMatch = matches && matches.length > 0 ? matches[0] : null;
  const totalSpent = usage?.totalSpent || 0;
  const budgetLimit = usage?.budgetLimit || 5;

  const handleExportTokens = () => {
    const a = document.createElement('a');
    a.href = '/api/usage/export/excel';
    a.download = `careerpilot_token_usage_${Date.now()}.xlsx`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div>
      {/* Page Header */}
      <div className="page-header">
        <div className="page-title-grp">
          <h1>Executive Career Overview</h1>
          <p>Holistic telemetry across ATS diagnostic scoring, multi-job alignment, and real-time API spending.</p>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <button 
            className="btn btn-outline btn-sm" 
            onClick={handleExportTokens}
            title="Download full token usage history and budget metrics as Excel (.xlsx)"
          >
            <FileSpreadsheet size={16} />
            <span>Export Token Excel</span>
          </button>
          <button className="btn btn-outline btn-sm" onClick={() => onTabChange('tab-resume')}>
            <FileCheck2 size={16} />
            <span>Upload Resume</span>
          </button>
          <button className="btn btn-accent btn-sm" onClick={() => onTabChange('tab-chat')}>
            <Sparkles size={16} />
            <span>AI Career Advisor</span>
          </button>
        </div>
      </div>

      {/* KPI Stat Cards Grid */}
      <div className="grid-4" style={{ marginBottom: '2rem' }}>
        {/* KPI 1: ATS Diagnostic Score */}
        <div className="kpi-card" onClick={() => onTabChange('tab-resume')} style={{ cursor: 'pointer' }}>
          <div>
            <div className="kpi-header">
              <span className="kpi-label">ATS Match Score</span>
              <div className="kpi-icon-wrapper indigo">
                <FileCheck2 size={20} />
              </div>
            </div>
            <div className="kpi-value">
              {analysisData ? `${analysisData.atsScore}/100` : '-- / 100'}
            </div>
          </div>
          <div className="kpi-footer">
            {analysisData ? (
              <>
                <span style={{ color: 'var(--emerald-500)', fontWeight: 700 }}>{analysisData.atsRating}</span>
                <span>• {analysisData.detectedTitle}</span>
              </>
            ) : (
              <span style={{ color: 'var(--text-muted)' }}>Upload resume to calculate</span>
            )}
          </div>
        </div>

        {/* KPI 2: Top Job Alignment */}
        <div className="kpi-card" onClick={() => onTabChange('tab-matcher')} style={{ cursor: 'pointer' }}>
          <div>
            <div className="kpi-header">
              <span className="kpi-label">Top Job Alignment</span>
              <div className="kpi-icon-wrapper emerald">
                <Briefcase size={20} />
              </div>
            </div>
            <div className="kpi-value">
              {topMatch ? `${topMatch.matchPercentage}%` : '-- %'}
            </div>
          </div>
          <div className="kpi-footer">
            <span style={{ color: topMatch ? 'var(--navy-900)' : 'var(--text-muted)', fontWeight: 600 }}>
              {topMatch ? (topMatch.title?.length > 24 ? topMatch.title.slice(0, 24) + '...' : topMatch.title) : 'Run matcher to view job fit'}
            </span>
          </div>
        </div>

        {/* KPI 3: Skill Gap Readiness */}
        <div className="kpi-card" onClick={() => onTabChange('tab-roadmap')} style={{ cursor: 'pointer' }}>
          <div>
            <div className="kpi-header">
              <span className="kpi-label">Sprint Readiness</span>
              <div className="kpi-icon-wrapper amber">
                <TrendingUp size={20} />
              </div>
            </div>
            <div className="kpi-value">
              {analysisData ? 'Active' : '-- %'}
            </div>
          </div>
          <div className="kpi-footer">
            <span style={{ color: analysisData ? 'var(--emerald-500)' : 'var(--text-muted)', fontWeight: 700 }}>
              {analysisData ? 'Resume Analyzed' : 'Awaiting Resume'}
            </span>
            <span>• 8-Week Roadmap</span>
          </div>
        </div>

        {/* KPI 4: API Cost Governance */}
        <div className="kpi-card" onClick={() => onTabChange('tab-dashboard')} style={{ cursor: 'pointer' }}>
          <div>
            <div className="kpi-header">
              <span className="kpi-label">API Spending</span>
              <div className="kpi-icon-wrapper violet">
                <DollarSign size={20} />
              </div>
            </div>
            <div className="kpi-value" style={{ fontFamily: 'var(--font-mono)' }}>
              ${totalSpent.toFixed(4)}
            </div>
          </div>
          <div className="kpi-footer">
            <span style={{ color: 'var(--emerald-500)', fontWeight: 700 }}>
              ${(budgetLimit - totalSpent > 0 ? budgetLimit - totalSpent : 0).toFixed(2)} Rem
            </span>
            <span>• $5 Limit Guarded</span>
          </div>
        </div>
      </div>

      {/* Analytics Charts Component */}
      <AnalyticsCharts usage={usage} analysisData={analysisData} matches={matches} />

      {/* Quick Launchpad & Strategic Actions */}
      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">
                <Zap size={20} color="var(--accent-blue-violet)" />
                Career Acceleration Launchpad
              </h3>
              <p className="card-subtitle">Recommended steps to optimize candidate hireability</p>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <div 
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.85rem 1rem', background: 'var(--bg-canvas)', borderRadius: 'var(--radius-md)', cursor: 'pointer' }}
              onClick={() => onTabChange('tab-resume')}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div style={{ width: '32px', height: '32px', borderRadius: 'var(--radius-sm)', background: 'var(--accent-light)', color: 'var(--accent-blue-violet)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <FileCheck2 size={16} />
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--navy-900)' }}>1. Upload or Paste Resume</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                    {analysisData ? `Detected: ${analysisData.detectedTitle} (ATS ${analysisData.atsScore}/100)` : 'Extract technical keywords and run diagnostic scoring'}
                  </div>
                </div>
              </div>
              <ArrowRight size={16} color="var(--text-muted)" />
            </div>

            <div 
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.85rem 1rem', background: 'var(--bg-canvas)', borderRadius: 'var(--radius-md)', cursor: 'pointer' }}
              onClick={() => onTabChange('tab-matcher')}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div style={{ width: '32px', height: '32px', borderRadius: 'var(--radius-sm)', background: 'var(--emerald-50)', color: 'var(--emerald-500)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Briefcase size={16} />
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--navy-900)' }}>2. Multi-Job Fit Matching</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                    {topMatch ? `Top Fit: ${topMatch.title} (${topMatch.matchPercentage}%)` : 'Match your skills against target tech roles and highlight gaps'}
                  </div>
                </div>
              </div>
              <ArrowRight size={16} color="var(--text-muted)" />
            </div>

            <div 
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.85rem 1rem', background: 'var(--bg-canvas)', borderRadius: 'var(--radius-md)', cursor: 'pointer' }}
              onClick={() => onTabChange('tab-interview')}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div style={{ width: '32px', height: '32px', borderRadius: 'var(--radius-sm)', background: 'var(--amber-50)', color: 'var(--amber-500)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Award size={16} />
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--navy-900)' }}>3. Rehearse Interview Prep</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                    Practice behavioral (STAR) and technical questions with instant grading
                  </div>
                </div>
              </div>
              <ArrowRight size={16} color="var(--text-muted)" />
            </div>
          </div>
        </div>

        {/* Live System & Budget Security Card */}
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">
                <ShieldCheck size={20} color="var(--emerald-500)" />
                Architecture & Budget Health
              </h3>
              <p className="card-subtitle">Node.js guardrails, Supabase sync, and Claude API status</p>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <div style={{ padding: '0.9rem', background: 'var(--bg-canvas)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-light)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
                <strong style={{ fontSize: '0.85rem', color: 'var(--navy-900)' }}>$5.00 Hard Stop Guardrail</strong>
                <span className="skill-tag" style={{ background: 'var(--emerald-50)', color: 'var(--emerald-500)', borderColor: 'var(--emerald-border)' }}>Active</span>
              </div>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                Guaranteed protection against surprise billings. If spending reaches $5.00, requests are blocked at the backend.
              </p>
            </div>

            <div style={{ padding: '0.9rem', background: 'var(--bg-canvas)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-light)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
                <strong style={{ fontSize: '0.85rem', color: 'var(--navy-900)' }}>Active Claude Model</strong>
                <span className="skill-tag highlight">{usage?.models?.[usage?.activeModel]?.name || 'Claude 3.5 Sonnet'}</span>
              </div>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                Running in {usage?.executionMode?.toUpperCase()} mode. Switch to Claude 3 Haiku anytime to reduce token cost by 12x.
              </p>
            </div>

            <div style={{ padding: '0.9rem', background: 'var(--bg-canvas)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-light)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
                <strong style={{ fontSize: '0.85rem', color: 'var(--navy-900)' }}>Supabase PostgreSQL Database</strong>
                <span className="skill-tag" style={{ background: usage?.supabaseConfigured ? 'var(--emerald-50)' : 'var(--cyan-50)', color: usage?.supabaseConfigured ? 'var(--emerald-500)' : 'var(--cyan-500)' }}>
                  {usage?.supabaseConfigured ? 'Cloud Connected' : 'Local Cache Active'}
                </span>
              </div>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                {usage?.supabaseConfigured ? 'All telemetry and resumes sync to Supabase cloud tables.' : 'Running in local cache. Add SUPABASE_URL in .env to activate cloud tables.'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
