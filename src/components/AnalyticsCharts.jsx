import React from 'react';
import { DollarSign, Cpu, CheckCircle2, AlertTriangle, TrendingUp } from 'lucide-react';

export const AnalyticsCharts = ({ usage, analysisData, matches }) => {
  const totalSpent = usage?.totalSpent || 0;
  const budgetLimit = usage?.budgetLimit || 5;
  const spentPct = Math.min(100, (totalSpent / budgetLimit) * 100);

  // Group tokens by feature from history
  const history = usage?.history || [];
  const featureCounts = history.reduce((acc, curr) => {
    const key = curr.feature || 'Other';
    acc[key] = (acc[key] || 0) + (curr.totalTokens || 0);
    return acc;
  }, {});

  const totalHistoryTokens = Object.values(featureCounts).reduce((a, b) => a + b, 0) || 1;

  // Feature color map
  const featureColors = {
    'resume-analyze': '#6366f1',
    'job-match': '#06b6d4',
    'skill-gap': '#f59e0b',
    'roadmap': '#10b981',
    'interview-prep': '#8b5cf6',
    'interview-evaluate': '#ec4899',
    'chat-assistant': '#3b82f6',
    'Simulated API Call': '#64748b'
  };

  return (
    <div className="grid-2" style={{ marginBottom: '2rem' }}>
      {/* 1. $5 Budget Burndown & Safety Margin */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">
              <DollarSign size={20} color="var(--accent-blue-violet)" />
              $5.00 Cost Burndown & Guardrail
            </h3>
            <p className="card-subtitle">Real-time expenditure vs safety thresholds</p>
          </div>
          <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--navy-900)', fontFamily: 'var(--font-mono)' }}>
            ${totalSpent.toFixed(4)} / ${budgetLimit.toFixed(2)}
          </span>
        </div>

        {/* Visual Progress Gauge */}
        <div style={{ marginBottom: '1.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', fontWeight: 700, marginBottom: '0.4rem' }}>
            <span style={{ color: 'var(--text-secondary)' }}>Spend Trajectory</span>
            <span style={{ color: spentPct >= 90 ? 'var(--rose-500)' : 'var(--navy-900)' }}>
              {spentPct.toFixed(1)}% Consumed
            </span>
          </div>
          <div style={{ height: '14px', background: '#e2e8f0', borderRadius: 'var(--radius-full)', overflow: 'hidden', display: 'flex' }}>
            <div 
              style={{ 
                width: `${spentPct}%`, 
                background: spentPct >= 90 ? 'var(--rose-500)' : (spentPct >= 70 ? 'var(--amber-500)' : 'var(--accent-gradient)'),
                borderRadius: 'var(--radius-full)',
                transition: 'width 0.4s ease'
              }}
            />
          </div>

          {/* Threshold Milestone Markers */}
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.5rem', fontFamily: 'var(--font-mono)' }}>
            <span>$0.00 (Start)</span>
            <span style={{ color: 'var(--amber-500)' }}>$3.50 (70% Warning)</span>
            <span style={{ color: 'var(--rose-500)' }}>$5.00 (Hard Block)</span>
          </div>
        </div>

        {/* Safe Margin Stat Box */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', background: 'var(--bg-canvas)', padding: '1rem', borderRadius: 'var(--radius-md)' }}>
          <div>
            <span style={{ fontSize: '0.72rem', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 700 }}>Remaining Balance</span>
            <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--emerald-500)', fontFamily: 'var(--font-mono)' }}>
              ${(budgetLimit - totalSpent > 0 ? budgetLimit - totalSpent : 0).toFixed(4)}
            </div>
          </div>
          <div>
            <span style={{ fontSize: '0.72rem', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 700 }}>Guardrail Status</span>
            <div style={{ fontSize: '1.1rem', fontWeight: 800, color: totalSpent >= budgetLimit ? 'var(--rose-500)' : 'var(--navy-900)' }}>
              {totalSpent >= budgetLimit ? 'BLOCKED' : 'PROTECTED'}
            </div>
          </div>
        </div>
      </div>

      {/* 2. Token Consumption by Feature */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">
              <Cpu size={20} color="var(--accent-violet)" />
              Token Consumption by Feature
            </h3>
            <p className="card-subtitle">Breakdown of prompt & completion volume</p>
          </div>
          <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>
            {(usage?.totalTokens || 0).toLocaleString()} Total Tokens
          </span>
        </div>

        {/* Feature Breakdown Bars */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          {Object.keys(featureCounts).length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', textAlign: 'center', padding: '1.5rem' }}>
              No API calls recorded yet. Run a resume analysis or interview prep to see live chart metrics.
            </p>
          ) : (
            Object.entries(featureCounts).map(([feature, tokens]) => {
              const pct = Math.round((tokens / totalHistoryTokens) * 100);
              const color = featureColors[feature] || '#6366f1';
              return (
                <div key={feature}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.25rem' }}>
                    <span style={{ textTransform: 'capitalize', color: 'var(--navy-900)' }}>{feature.replace('-', ' ')}</span>
                    <span style={{ color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>{tokens.toLocaleString()} tokens ({pct}%)</span>
                  </div>
                  <div style={{ height: '7px', background: '#e2e8f0', borderRadius: 'var(--radius-full)', overflow: 'hidden' }}>
                    <div style={{ width: `${pct}%`, height: '100%', background: color, borderRadius: 'var(--radius-full)' }} />
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
