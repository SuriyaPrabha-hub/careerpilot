const CostDashboard = ({ usage, refreshUsage, showToast, onOpenSettings }) => {
  const isBlocked = (usage?.totalSpent || 0) >= (usage?.budgetLimit || 5);
  const percentUsed = usage?.percentageUsed || 0;

  let bannerClass = 'budget-banner';
  let pillClass = 'budget-badge-pill NORMAL';
  let pillText = 'Normal Spending';
  let bannerTitle = '$5.00 Hard Limit Active';

  if (isBlocked) {
    bannerClass = 'budget-banner blocked';
    pillClass = 'budget-badge-pill BLOCKED';
    pillText = 'BLOCKED (Guard Active)';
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
    try {
      showToast('Cleaning duplicate telemetry from Supabase...', 'info');
      const res = await fetch('/api/usage/deduplicate', { method: 'POST' });
      const data = await res.json();
      await refreshUsage();
      if (data.removedDuplicates > 0) {
        showToast(`Deduplicated: removed ${data.removedDuplicates} duplicate entries. Accurate cost: $${Number(data.totalSpent).toFixed(4)}`, 'success');
      } else {
        showToast(`Audit log is already 100% clean! Accurate cost: $${Number(data.totalSpent).toFixed(4)}`, 'success');
      }
    } catch (e) {
      showToast('Deduplication failed: ' + e.message, 'danger');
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
      {/* Big Budget Banner */}
      <div className={bannerClass}>
        <div className="budget-banner-header">
          <div>
            <span className="stat-label">Budget Protection Engine (Node.js Backend Guard)</span>
            <h2 className="budget-title">{bannerTitle}</h2>
          </div>
          <span className={pillClass}>{pillText}</span>
        </div>

        <div style={{ margin: '1.25rem 0 0.75rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.92rem', fontWeight: 700, marginBottom: '0.4rem' }}>
            <span>Spent: ${(usage?.totalSpent || 0).toFixed(4)} / ${(usage?.budgetLimit || 5).toFixed(2)}</span>
            <span>{percentUsed.toFixed(1)}% Consumed</span>
          </div>
          <div className="budget-progress-bar" style={{ height: '12px' }}>
            <div 
              className={`budget-progress-fill ${isBlocked ? 'blocked' : (percentUsed >= 90 ? 'critical' : (percentUsed >= 70 ? 'warning' : ''))}`} 
              style={{ width: `${Math.min(100, percentUsed)}%` }}
            ></div>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', maxWidth: '800px' }}>
            When total Claude API spending reaches <strong>${(usage?.budgetLimit || 5).toFixed(2)}</strong>, the backend strictly blocks all outgoing paid requests to avoid surprise credit burns.
          </p>
          <button className="btn btn-outline btn-sm" onClick={onOpenSettings}>
            <i className="fa-solid fa-microchip"></i> Switch Model / Mode
          </button>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid-4" style={{ marginBottom: '2rem' }}>
        <div className="stat-card">
          <div className="stat-label">Total API Spending</div>
          <div className="stat-value" style={{ color: '#38bdf8' }}>${(usage?.totalSpent || 0).toFixed(4)}</div>
          <div className="stat-sub">
            Rate: ${activeModelDetails.inputPerMillion}/M in, ${activeModelDetails.outputPerMillion}/M out
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-label">Remaining Budget</div>
          <div className="stat-value" style={{ color: '#34d399' }}>${(usage?.remainingBudget || 5).toFixed(4)}</div>
          <div className="stat-sub">Out of ${(usage?.budgetLimit || 5).toFixed(2)} Max Ceiling</div>
        </div>

        <div className="stat-card">
          <div className="stat-label">Total Tokens Consumed</div>
          <div className="stat-value" style={{ color: '#c084fc' }}>{(usage?.totalTokens || 0).toLocaleString()}</div>
          <div className="stat-sub">
            In: {(usage?.totalInputTokens || 0).toLocaleString()} | Out: {(usage?.totalOutputTokens || 0).toLocaleString()}
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-label">Active Claude Model</div>
          <div className="stat-value" style={{ fontSize: '1.45rem', color: '#fbbf24' }}>
            {activeModelDetails.name}
          </div>
          <div className="stat-sub">
            Mode: {usage?.executionMode?.toUpperCase()} • {usage?.supabaseConfigured ? 'Supabase Synced' : 'Local Storage'}
          </div>
        </div>
      </div>

      {/* Mathematical Calculation & Simulation Row */}
      <div className="grid-2" style={{ marginBottom: '2rem' }}>
        {/* Exact Formula Card */}
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">
                <i className="fa-solid fa-calculator" style={{ color: 'var(--primary)' }}></i> How $5 Limit is Calculated
              </h3>
              <p className="card-subtitle">Exact mathematical formula applied on every request</p>
            </div>
          </div>

          <div className="formula-card">
            <p><span className="formula-highlight">1. Per-Request Cost Formula:</span></p>
            <p>Cost = (Input_Tokens × Rate_in) + (Output_Tokens × Rate_out)</p>
            <br />
            <p><span className="formula-highlight">2. Claude Pricing Matrix:</span></p>
            <p>• <strong>Claude 3.5 Sonnet:</strong> $3.00/1M in ($0.000003/tok), $15.00/1M out ($0.000015/tok)</p>
            <p>• <strong>Claude 3 Haiku:</strong> $0.25/1M in ($0.00000025/tok), $1.25/1M out ($0.00000125/tok)</p>
            <p>• <strong>Claude 3 Opus:</strong> $15.00/1M in ($0.000015/tok), $75.00/1M out ($0.000075/tok)</p>
            <br />
            <p><span className="formula-highlight">3. Backend Guardrail Condition:</span></p>
            <p>if (Total_Spent &gt;= $5.00) &#123;</p>
            <p>&nbsp;&nbsp;throw new Error('Budget Exceeded: Claude Request Blocked');</p>
            <p>&#125;</p>
          </div>
        </div>

        {/* Simulation & Test Controls */}
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">
                <i className="fa-solid fa-vial" style={{ color: 'var(--accent)' }}></i> Test & Simulation Controls
              </h3>
              <p className="card-subtitle">Simulate budget thresholds without spending real money</p>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              Use these buttons to demonstrate CareerPilot AI's budget protection thresholds:
            </p>

            <button className="btn btn-outline" onClick={() => handleSimulate('add_cost', 1.25)}>
              <i className="fa-solid fa-plus"></i> Simulate +$1.25 API Usage
            </button>

            <button 
              className="btn btn-outline" 
              style={{ borderColor: 'rgba(245, 158, 11, 0.4)', color: '#fbbf24' }}
              onClick={() => handleSimulate('set_near_limit')}
            >
              <i className="fa-solid fa-triangle-exclamation"></i> Simulate Near-Limit Warning ($4.85 Spent)
            </button>

            <button className="btn btn-danger" onClick={() => handleSimulate('trip_limit')}>
              <i className="fa-solid fa-ban"></i> Trigger $5.00 Hard Stop (Test Blocking)
            </button>

            <button className="btn btn-outline btn-sm" style={{ marginTop: '0.5rem' }} onClick={handleReset}>
              <i className="fa-solid fa-trash-can"></i> Reset Budget to $0.00
            </button>
          </div>
        </div>
      </div>

      {/* Usage History Table */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">
              <i className="fa-solid fa-list-check" style={{ color: 'var(--primary)' }}></i> API Request & Token Audit Log
            </h3>
            <p className="card-subtitle">Real-time trace of every AI call, tokens in/out, latency, and cost (Synced with Supabase)</p>
          </div>
          <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center', flexWrap: 'wrap' }}>
            <button 
              className="btn btn-outline btn-sm" 
              onClick={handleDeduplicate}
              style={{ borderColor: 'var(--primary)', color: 'var(--primary)' }}
              title="Recalculate exact total cost and remove duplicate logs"
            >
              <i className="fa-solid fa-broom"></i> Recalculate & Clean
            </button>
            <button 
              className="btn btn-outline btn-sm" 
              onClick={handleExportExcel}
              style={{ borderColor: 'rgba(16, 185, 129, 0.4)', color: '#10b981', fontWeight: 600 }}
              title="Download Excel spreadsheet of token usage transactions"
            >
              <i className="fa-solid fa-file-excel"></i> Export Excel
            </button>
            <button className="btn btn-outline btn-sm" onClick={refreshUsage}>
              <i className="fa-solid fa-rotate-right"></i> Refresh Log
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
                  <td colSpan="8" style={{ textAlign: 'center', color: 'var(--text-sub)', padding: '2.5rem' }}>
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
                      <td><strong style={{ color: '#fff' }}>{item.feature}</strong></td>
                      <td>
                        <span className="skill-tag" style={{ fontSize: '0.72rem' }}>
                          {item.model} • {item.executionMode || 'live'}
                        </span>
                      </td>
                      <td style={{ fontFamily: 'var(--font-mono)' }}>{(item.inputTokens || 0).toLocaleString()}</td>
                      <td style={{ fontFamily: 'var(--font-mono)' }}>{(item.outputTokens || 0).toLocaleString()}</td>
                      <td style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-sub)' }}>{item.latencyMs}ms</td>
                      <td style={{ fontFamily: 'var(--font-mono)' }}>
                        <strong style={{ color: '#38bdf8' }}>${(item.cost || 0).toFixed(6)}</strong>
                      </td>
                      <td>
                        {isBlockedItem ? (
                          <span style={{ background: 'rgba(239,68,68,0.2)', color: '#ef4444', padding: '0.2rem 0.5rem', borderRadius: '4px', fontWeight: 700, fontSize: '0.75rem' }}>
                            BLOCKED
                          </span>
                        ) : (
                          <span style={{ background: 'rgba(16,185,129,0.2)', color: '#34d399', padding: '0.2rem 0.5rem', borderRadius: '4px', fontWeight: 700, fontSize: '0.75rem' }}>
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
