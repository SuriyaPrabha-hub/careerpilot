import React, { useState } from 'react';
import { 
  Gauge, 
  DollarSign, 
  Cpu, 
  Calculator, 
  FlaskConical, 
  RotateCcw, 
  AlertOctagon, 
  Trash2, 
  History,
  Sliders,
  ShieldAlert,
  Plus,
  Download,
  FileSpreadsheet,
  CheckCircle2
} from 'lucide-react';
import { AnalyticsCharts } from './AnalyticsCharts';

export const CostDashboard = ({ usage, refreshUsage, showToast, onOpenSettings }) => {
  const [deduping, setDeduping] = useState(false);
  const isBlocked = (usage?.totalSpent || 0) >= (usage?.budgetLimit || 5);
  const percentUsed = usage?.percentageUsed || 0;

  let bannerClass = 'budget-banner';
  let pillClass = 'budget-badge-pill NORMAL';
  let pillText = 'Normal Spending';
  let bannerTitle = '$5.00 Hard Limit Guard Active';

  if (isBlocked) {
    bannerClass = 'budget-banner blocked';
    pillClass = 'budget-badge-pill BLOCKED';
    pillText = 'BLOCKED (Guard Enforced)';
    bannerTitle = 'HARD STOP ENFORCED: $5.00 Budget Cap Reached';
  } else if (percentUsed >= 90) {
    bannerClass = 'budget-banner critical';
    pillClass = 'budget-badge-pill CRITICAL';
    pillText = 'Critical Warning (>90%)';
    bannerTitle = 'CRITICAL: Approaching $5.00 Ceiling';
  } else if (percentUsed >= 70) {
    bannerClass = 'budget-banner warning';
    pillClass = 'budget-badge-pill WARNING';
    pillText = 'Threshold Warning (>70%)';
    bannerTitle = 'Budget Threshold Warning (>70%)';
  }

  const handleSimulate = async (action, amount) => {
    try {
      const res = await fetch('/api/usage/simulate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, amount })
      });
      const data = await res.json();
      await refreshUsage();
      showToast(data.message, 'warning');
    } catch (e) {
      showToast(e.message, 'danger');
    }
  };

  const handleReset = async () => {
    if (!confirm('Are you sure you want to reset all token and cost telemetry back to $0.00?')) return;
    try {
      const res = await fetch('/api/usage/reset', { method: 'POST' });
      await refreshUsage();
      showToast('Budget and token usage reset to $0.00!', 'success');
    } catch (e) {
      showToast(e.message, 'danger');
    }
  };

  const handleDeduplicate = async () => {
    setDeduping(true);
    try {
      showToast('Scanning audit logs and cleaning duplicate telemetry from Supabase...', 'info');
      const res = await fetch('/api/usage/deduplicate', { method: 'POST' });
      const data = await res.json();
      await refreshUsage();
      if (data.removedDuplicates > 0) {
        showToast(`Deduplicated successfully! Removed ${data.removedDuplicates} duplicate logs. Accurate cost: $${Number(data.totalSpent).toFixed(4)}`, 'success');
      } else {
        showToast(`Audit log is already 100% clean! Accurate cost: $${Number(data.totalSpent).toFixed(4)}`, 'success');
      }
    } catch (e) {
      showToast('Deduplication failed: ' + e.message, 'danger');
    } finally {
      setDeduping(false);
    }
  };

  const handleExportExcel = () => {
    try {
      showToast('Generating and downloading Token Usage Excel workbook (.xlsx)...', 'success');
      const a = document.createElement('a');
      a.href = '/api/usage/export/excel';
      a.download = `careerpilot_token_usage_${Date.now()}.xlsx`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch (err) {
      showToast('Failed to download Excel report: ' + err.message, 'danger');
    }
  };

  const handleExportCsv = () => {
    try {
      showToast('Downloading Token Usage CSV audit log...', 'success');
      const a = document.createElement('a');
      a.href = '/api/usage/export/csv';
      a.download = `careerpilot_token_usage_${Date.now()}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch (err) {
      showToast('Failed to download CSV: ' + err.message, 'danger');
    }
  };

  const activeModelDetails = usage?.models?.[usage?.activeModel] || {
    name: 'Claude 3.5 Sonnet',
    inputPerMillion: 3.00,
    outputPerMillion: 15.00
  };

  return (
    <div>
      <div className="page-header">
        <div className="page-title-grp">
          <h1>Token & Cost Control Governance Dashboard</h1>
          <p>Real-time token telemetry, per-request pricing, and automated $5.00 hard stop budget enforcement.</p>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <button 
            className="btn btn-outline"
            onClick={handleDeduplicate}
            disabled={deduping}
            style={{ borderColor: 'var(--accent-hover)', color: 'var(--accent-hover)' }}
            title="Recalculate exact total cost and remove any duplicate API logs"
          >
            <RotateCcw size={15} style={{ animation: deduping ? 'spin 1s linear infinite' : 'none' }} />
            <span>{deduping ? 'Recalculating...' : 'Recalculate & Clean Duplicates'}</span>
          </button>
          <button 
            className="btn btn-primary"
            onClick={handleExportExcel}
            title="Download complete token telemetry, summary, and audit logs as an Excel (.xlsx) spreadsheet"
          >
            <FileSpreadsheet size={16} />
            <span>Export to Excel (.xlsx)</span>
          </button>
          <button 
            className="btn btn-outline"
            onClick={handleExportCsv}
            title="Download token telemetry audit log as CSV"
          >
            <Download size={15} />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Hero Budget Banner */}
      <div className={bannerClass}>
        <div className="budget-banner-header">
          <div>
            <span className="kpi-label" style={{ color: '#94a3b8' }}>Backend Protection Guardrail</span>
            <h2 className="budget-title">{bannerTitle}</h2>
          </div>
          <span className={pillClass}>{pillText}</span>
        </div>

        <div style={{ margin: '1.25rem 0 0.75rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.92rem', fontWeight: 700, marginBottom: '0.4rem' }}>
            <span>Spent: ${(usage?.totalSpent || 0).toFixed(4)} / ${(usage?.budgetLimit || 5).toFixed(2)}</span>
            <span>{percentUsed.toFixed(1)}% Consumed</span>
          </div>
          <div className="budget-progress-bar" style={{ height: '12px', background: 'rgba(255,255,255,0.1)' }}>
            <div 
              className={`budget-progress-fill ${isBlocked ? 'blocked' : (percentUsed >= 90 ? 'critical' : (percentUsed >= 70 ? 'warning' : ''))}`} 
              style={{ width: `${Math.min(100, percentUsed)}%` }}
            />
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
          <p style={{ fontSize: '0.85rem', color: '#cbd5e1', maxWidth: '820px' }}>
            When total Claude API spending reaches <strong>${(usage?.budgetLimit || 5).toFixed(2)}</strong>, the backend strictly blocks all outgoing paid requests to prevent unexpected charges.
          </p>
          <button className="btn btn-outline btn-sm" onClick={onOpenSettings} style={{ background: 'rgba(255,255,255,0.1)', color: '#fff', borderColor: 'rgba(255,255,255,0.2)' }}>
            <Sliders size={15} />
            <span>Switch Model / Mode</span>
          </button>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid-4" style={{ marginBottom: '2rem' }}>
        <div className="kpi-card">
          <div className="kpi-header">
            <span className="kpi-label">Total Spent</span>
            <div className="kpi-icon-wrapper indigo">
              <DollarSign size={20} />
            </div>
          </div>
          <div className="kpi-value" style={{ fontFamily: 'var(--font-mono)' }}>
            ${(usage?.totalSpent || 0).toFixed(4)}
          </div>
          <div className="kpi-footer">
            Rate: ${activeModelDetails.inputPerMillion}/M in, ${activeModelDetails.outputPerMillion}/M out
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-header">
            <span className="kpi-label">Remaining Budget</span>
            <div className="kpi-icon-wrapper emerald">
              <ShieldAlert size={20} />
            </div>
          </div>
          <div className="kpi-value" style={{ color: 'var(--emerald-500)', fontFamily: 'var(--font-mono)' }}>
            ${(usage?.remainingBudget || 5).toFixed(4)}
          </div>
          <div className="kpi-footer">
            Out of ${(usage?.budgetLimit || 5).toFixed(2)} Hard Limit
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-header">
            <span className="kpi-label">Total Tokens</span>
            <div className="kpi-icon-wrapper violet">
              <Cpu size={20} />
            </div>
          </div>
          <div className="kpi-value" style={{ color: 'var(--accent-hover)' }}>
            {(usage?.totalTokens || 0).toLocaleString()}
          </div>
          <div className="kpi-footer">
            In: {(usage?.totalInputTokens || 0).toLocaleString()} | Out: {(usage?.totalOutputTokens || 0).toLocaleString()}
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-header">
            <span className="kpi-label">Active Claude Model</span>
            <div className="kpi-icon-wrapper amber">
              <Sliders size={20} />
            </div>
          </div>
          <div className="kpi-value" style={{ fontSize: '1.4rem' }}>
            {activeModelDetails.name}
          </div>
          <div className="kpi-footer">
            Mode: {usage?.executionMode?.toUpperCase()} • {usage?.supabaseConfigured ? 'Supabase Synced' : 'Local Cache'}
          </div>
        </div>
      </div>

      {/* Analytics Charts */}
      <AnalyticsCharts usage={usage} />

      {/* Mathematical Breakdown & Simulation Controls */}
      <div className="grid-2" style={{ marginBottom: '2rem' }}>
        {/* Exact Formula Card */}
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">
                <Calculator size={20} color="var(--accent-blue-violet)" />
                Mathematical Budget Formula
              </h3>
              <p className="card-subtitle">Exact equation calculated per incoming request</p>
            </div>
          </div>

          <div className="formula-card">
            <p><span className="formula-highlight">1. Request Cost Equation:</span></p>
            <p>Cost = (Input_Tokens × Rate_in) + (Output_Tokens × Rate_out)</p>
            <br />
            <p><span className="formula-highlight">2. Claude Pricing Matrix:</span></p>
            <p>• <strong>Claude 3.5 Sonnet:</strong> $3.00/1M in ($0.000003/tok), $15.00/1M out ($0.000015/tok)</p>
            <p>• <strong>Claude 3 Haiku:</strong> $0.25/1M in ($0.00000025/tok), $1.25/1M out ($0.00000125/tok)</p>
            <p>• <strong>Claude 3 Opus:</strong> $15.00/1M in ($0.000015/tok), $75.00/1M out ($0.000075/tok)</p>
            <br />
            <p><span className="formula-highlight">3. Hard Guardrail Condition:</span></p>
            <p>if (Total_Spent &gt;= $5.00) &#123;</p>
            <p>&nbsp;&nbsp;throw new Error('Budget Exceeded: Block Request');</p>
            <p>&#125;</p>
          </div>
        </div>

        {/* Simulation Controls */}
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">
                <FlaskConical size={20} color="var(--accent-violet)" />
                Test & Simulation Sandbox
              </h3>
              <p className="card-subtitle">Trigger guardrail thresholds without real charges</p>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              Use these buttons to demonstrate CareerPilot AI's budget protection thresholds:
            </p>

            <button className="btn btn-outline" onClick={() => handleSimulate('add_cost', 1.25)}>
              <Plus size={16} />
              <span>Simulate +$1.25 API Usage</span>
            </button>

            <button 
              className="btn btn-outline" 
              style={{ borderColor: 'var(--amber-border)', color: 'var(--amber-500)' }}
              onClick={() => handleSimulate('set_near_limit')}
            >
              <AlertOctagon size={16} />
              <span>Simulate Near-Limit Warning ($4.85 Spent)</span>
            </button>

            <button className="btn btn-danger" onClick={() => handleSimulate('trip_limit')}>
              <AlertOctagon size={16} />
              <span>Trigger $5.00 Hard Stop (Test Blocking)</span>
            </button>

            <button className="btn btn-outline btn-sm" style={{ marginTop: '0.5rem' }} onClick={handleReset}>
              <Trash2 size={15} />
              <span>Reset Budget to $0.00</span>
            </button>
          </div>
        </div>
      </div>

      {/* Audit History Log */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">
              <History size={20} color="var(--accent-blue-violet)" />
              API Request & Token Audit Log
            </h3>
            <p className="card-subtitle">Real-time trace of every AI call, latency, and cost (Synced with Supabase)</p>
          </div>
          <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center', flexWrap: 'wrap' }}>
            <button 
              className="btn btn-outline btn-sm" 
              onClick={handleExportExcel}
              style={{ borderColor: 'rgba(16, 185, 129, 0.4)', color: '#10b981', fontWeight: 600 }}
              title="Download Excel spreadsheet of all recorded token transactions"
            >
              <FileSpreadsheet size={15} />
              <span>Export Excel</span>
            </button>
            <button className="btn btn-outline btn-sm" onClick={refreshUsage}>
              <RotateCcw size={15} />
              <span>Refresh Log</span>
            </button>
          </div>
        </div>

        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Feature / Action</th>
                <th>Model</th>
                <th>Input Tokens</th>
                <th>Output Tokens</th>
                <th>Latency</th>
                <th>Cost (USD)</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {(!usage?.history || usage.history.length === 0) ? (
                <tr>
                  <td colSpan="8" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2.5rem' }}>
                    No API calls logged yet. Run an analysis or chat with the assistant to see live telemetry!
                  </td>
                </tr>
              ) : (
                usage.history.map((item, idx) => {
                  const isBlockedItem = item.status === 'BLOCKED_BUDGET';
                  const timeStr = new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

                  return (
                    <tr key={item.id || idx}>
                      <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', color: 'var(--text-muted)' }}>{timeStr}</td>
                      <td><strong style={{ color: 'var(--navy-900)' }}>{item.feature}</strong></td>
                      <td>
                        <span className="skill-tag" style={{ fontSize: '0.72rem' }}>
                          {item.model} • {item.executionMode || 'live'}
                        </span>
                      </td>
                      <td style={{ fontFamily: 'var(--font-mono)' }}>{(item.inputTokens || 0).toLocaleString()}</td>
                      <td style={{ fontFamily: 'var(--font-mono)' }}>{(item.outputTokens || 0).toLocaleString()}</td>
                      <td style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>{item.latencyMs}ms</td>
                      <td style={{ fontFamily: 'var(--font-mono)' }}>
                        <strong style={{ color: 'var(--accent-hover)' }}>${(item.cost || 0).toFixed(6)}</strong>
                      </td>
                      <td>
                        {isBlockedItem ? (
                          <span style={{ background: 'var(--rose-50)', color: 'var(--rose-500)', border: '1px solid var(--rose-border)', padding: '0.2rem 0.5rem', borderRadius: '4px', fontWeight: 800, fontSize: '0.75rem' }}>
                            BLOCKED
                          </span>
                        ) : (
                          <span style={{ background: 'var(--emerald-50)', color: 'var(--emerald-500)', border: '1px solid var(--emerald-border)', padding: '0.2rem 0.5rem', borderRadius: '4px', fontWeight: 800, fontSize: '0.75rem' }}>
                            SUCCESS
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
