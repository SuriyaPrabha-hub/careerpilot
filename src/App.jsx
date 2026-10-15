import React, { useState, useEffect, useCallback } from 'react';
import { Sidebar } from './components/Sidebar';
import { Navbar } from './components/Navbar';
import { DashboardOverview } from './components/DashboardOverview';
import { ResumeAnalyzer } from './components/ResumeAnalyzer';
import { JobMatcher } from './components/JobMatcher';
import { SkillGapRoadmap } from './components/SkillGapRoadmap';
import { InterviewPrep } from './components/InterviewPrep';
import { ChatAssistant } from './components/ChatAssistant';
import { CostDashboard } from './components/CostDashboard';

// ============================================================
//  Toast notification system
// ============================================================
const Toast = ({ toasts, removeToast }) => (
  <div id="toast-container">
    {toasts.map((t) => (
      <div key={t.id} className={`toast toast-${t.type}`} onClick={() => removeToast(t.id)}>
        <span>{t.message}</span>
        <button className="toast-close" aria-label="Dismiss">×</button>
      </div>
    ))}
  </div>
);

// ============================================================
//  Settings Modal
// ============================================================
const SettingsModal = ({ usage, onClose, onSave, showToast }) => {
  const [mode, setMode] = useState(usage?.executionMode || 'sandbox');
  const [model, setModel] = useState(usage?.activeModel || 'claude-3-5-sonnet-20241022');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/config/model', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ modelId: model, executionMode: mode })
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to save settings');
      showToast(`Settings saved: ${model} in ${mode.toUpperCase()} mode`, 'success');
      if (onSave) onSave();
      onClose();
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">AI Model & Execution Settings</h2>
          <button className="modal-close-btn" onClick={onClose} aria-label="Close settings">×</button>
        </div>

        <div className="modal-body">
          {/* Execution Mode */}
          <div className="settings-section">
            <label className="settings-label">Execution Mode</label>
            <div className="mode-toggle-group">
              <button
                className={`mode-btn ${mode === 'sandbox' ? 'active' : ''}`}
                onClick={() => setMode('sandbox')}
              >
                <span className="mode-badge sandbox">Sandbox</span>
                <span>Use demo data — zero API cost, instant responses for testing</span>
              </button>
              <button
                className={`mode-btn ${mode === 'live' ? 'active' : ''}`}
                onClick={() => setMode('live')}
              >
                <span className="mode-badge live">Live API</span>
                <span>Use real Claude API (reads ANTHROPIC_API_KEY from .env)</span>
              </button>
            </div>
          </div>

          {/* Model Selection */}
          <div className="settings-section">
            <label className="settings-label">Claude Model</label>
            <div className="model-cards-grid">
              {[
                { id: 'claude-3-5-sonnet-20241022', name: 'Claude 3.5 Sonnet', tier: 'Balanced', cost: '$3/$15 per 1M tokens', badge: 'Recommended' },
                { id: 'claude-3-haiku-20240307', name: 'Claude 3 Haiku', tier: 'Economy', cost: '$0.25/$1.25 per 1M tokens', badge: 'Cheapest' },
                { id: 'claude-3-opus-20240229', name: 'Claude 3 Opus', tier: 'Premium', cost: '$15/$75 per 1M tokens', badge: 'Most Capable' },
              ].map((m) => (
                <div
                  key={m.id}
                  className={`model-card ${model === m.id ? 'selected' : ''}`}
                  onClick={() => setModel(m.id)}
                >
                  <div className="model-card-top">
                    <strong>{m.name}</strong>
                    <span className="model-card-badge">{m.badge}</span>
                  </div>
                  <div className="model-card-tier">{m.tier}</div>
                  <div className="model-card-cost">{m.cost}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Budget Info */}
          <div className="settings-section">
            <label className="settings-label">Budget Guardrail</label>
            <div className="budget-info-box">
              <div className="budget-info-row">
                <span>Total Spent:</span>
                <strong style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent-blue-violet)' }}>
                  ${(usage?.totalSpent || 0).toFixed(4)}
                </strong>
              </div>
              <div className="budget-info-row">
                <span>Hard Limit:</span>
                <strong style={{ fontFamily: 'var(--font-mono)', color: 'var(--rose-500)' }}>
                  ${(usage?.budgetLimit || 5).toFixed(2)}
                </strong>
              </div>
              <div className="budget-info-row">
                <span>Remaining:</span>
                <strong style={{ fontFamily: 'var(--font-mono)', color: 'var(--emerald-500)' }}>
                  ${(usage?.remainingBudget || 5).toFixed(4)}
                </strong>
              </div>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                The backend blocks all Claude API calls once $5.00 is reached. Change BUDGET_LIMIT in .env to adjust.
              </p>
            </div>
          </div>
        </div>

        <div className="modal-footer">
          <button className="btn btn-outline" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
            {saving ? 'Saving...' : 'Save & Apply'}
          </button>
        </div>
      </div>
    </div>
  );
};

// ============================================================
//  Main App Component
// ============================================================
export default function App() {
  const [activeTab, setActiveTab] = useState('tab-overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [toasts, setToasts] = useState([]);

  // Shared state across components
  const [resumeText, setResumeText] = useState('');
  const [analysisData, setAnalysisData] = useState(null);
  const [matches, setMatches] = useState([]);
  const [usage, setUsage] = useState(null);

  // ---- Toast helpers ----
  const showToast = useCallback((message, type = 'info') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-4), { id, message, type }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 5000);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // ---- Fetch usage/config from backend ----
  const refreshUsage = useCallback(async () => {
    try {
      const res = await fetch('/api/usage');
      if (res.ok) {
        const json = await res.json();
        // Server returns flat object (not wrapped in data:)
        setUsage(json);
      }
    } catch {
      // silently ignore on network issues
    }
  }, []);

  useEffect(() => {
    refreshUsage();
    // Poll every 30s for live updates
    const interval = setInterval(refreshUsage, 30000);
    return () => clearInterval(interval);
  }, [refreshUsage]);

  const handleTabChange = (tabId) => {
    setActiveTab(tabId);
    setMobileSidebarOpen(false);
  };

  const renderTabContent = () => {
    const commonProps = { showToast, refreshUsage };

    switch (activeTab) {
      case 'tab-overview':
        return (
          <DashboardOverview
            usage={usage}
            analysisData={analysisData}
            matches={matches}
            onTabChange={handleTabChange}
          />
        );
      case 'tab-resume':
        return (
          <ResumeAnalyzer
            resumeText={resumeText}
            setResumeText={setResumeText}
            analysisData={analysisData}
            setAnalysisData={setAnalysisData}
            onTabChange={handleTabChange}
            {...commonProps}
          />
        );
      case 'tab-matcher':
        return (
          <JobMatcher
            resumeText={resumeText}
            matches={matches}
            setMatches={setMatches}
            onTabChange={handleTabChange}
            {...commonProps}
          />
        );
      case 'tab-roadmap':
        return (
          <SkillGapRoadmap
            resumeText={resumeText}
            {...commonProps}
          />
        );
      case 'tab-interview':
        return (
          <InterviewPrep
            resumeText={resumeText}
            {...commonProps}
          />
        );
      case 'tab-chat':
        return (
          <ChatAssistant
            resumeText={resumeText}
            usage={usage}
            {...commonProps}
          />
        );
      case 'tab-dashboard':
        return (
          <CostDashboard
            usage={usage}
            refreshUsage={refreshUsage}
            showToast={showToast}
            onOpenSettings={() => setSettingsOpen(true)}
          />
        );
      case 'tab-settings':
        return (
          <div>
            <div className="page-header">
              <div className="page-title-grp">
                <h1>Settings & AI Configuration</h1>
                <p>Manage your Claude API model, execution mode, and budget protection settings.</p>
              </div>
            </div>
            <div className="card" style={{ maxWidth: '600px' }}>
              <div className="card-header">
                <div>
                  <h3 className="card-title">Quick Configuration</h3>
                  <p className="card-subtitle">Open the settings panel to switch models and modes</p>
                </div>
              </div>
              <button className="btn btn-primary" onClick={() => setSettingsOpen(true)}>
                Open Settings Panel
              </button>
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className={`app-shell ${sidebarCollapsed ? 'sidebar-is-collapsed' : ''}`}>
      {/* Mobile overlay */}
      {mobileSidebarOpen && (
        <div
          className="mobile-sidebar-overlay"
          onClick={() => setMobileSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <Sidebar
        activeTab={activeTab}
        onTabChange={handleTabChange}
        isCollapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        isMobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
        usage={usage}
        analysisData={analysisData}
        matches={matches}
      />

      {/* Main content area */}
      <div className="main-content-area">
        <Navbar
          usage={usage}
          onOpenSettings={() => setSettingsOpen(true)}
          onTabChange={handleTabChange}
          onToggleMobileSidebar={() => setMobileSidebarOpen((o) => !o)}
        />

        <main className="page-content">
          <div className="page-inner">
            {renderTabContent()}
          </div>
        </main>
      </div>

      {/* Settings Modal */}
      {settingsOpen && (
        <SettingsModal
          usage={usage}
          onClose={() => setSettingsOpen(false)}
          onSave={refreshUsage}
          showToast={showToast}
        />
      )}

      {/* Toast notifications */}
      <Toast toasts={toasts} removeToast={removeToast} />
    </div>
  );
}
