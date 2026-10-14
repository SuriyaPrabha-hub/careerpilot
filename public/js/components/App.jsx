const App = () => {
  const [activeTab, setActiveTab] = React.useState('tab-resume');
  const [resumeText, setResumeText] = React.useState('');
  const [analysisData, setAnalysisData] = React.useState(null);
  const [matches, setMatches] = React.useState([]);
  const [usage, setUsage] = React.useState(null);
  const [isSettingsOpen, setIsSettingsOpen] = React.useState(false);
  const [toasts, setToasts] = React.useState([]);

  const showToast = (message, type = 'info') => {
    const id = Date.now() + Math.random();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4000);
  };

  const fetchUsage = async (silent = false) => {
    try {
      const res = await fetch('/api/usage');
      if (res.ok) {
        const data = await res.json();
        setUsage(data);
      }
    } catch (err) {
      if (!silent) console.warn('Usage fetch warning:', err.message);
    }
  };

  React.useEffect(() => {
    fetchUsage();
    const interval = setInterval(() => fetchUsage(true), 10000);
    return () => clearInterval(interval);
  }, []);

  const isBlocked = (usage?.totalSpent || 0) >= (usage?.budgetLimit || 5);
  const percentUsed = usage?.percentageUsed || 0;

  return (
    <div>
      {/* Top Navbar */}
      <Navbar 
        usage={usage} 
        onOpenSettings={() => setIsSettingsOpen(true)}
        onTabChange={setActiveTab}
      />

      <main className="container">
        {/* Budget Alert Banner */}
        {isBlocked ? (
          <div className="card" style={{ marginTop: '1.5rem', borderColor: 'var(--danger)', background: 'linear-gradient(135deg, rgba(239, 68, 68, 0.15), rgba(15, 23, 42, 0.9))' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                <i className="fa-solid fa-triangle-exclamation" style={{ color: '#ef4444', fontSize: '1.8rem' }}></i>
                <div>
                  <h4 style={{ color: '#fff', fontSize: '1.05rem' }}>Budget Protection Triggered ($5.00 Hard Stop Reached)</h4>
                  <p style={{ fontSize: '0.85rem', color: '#fca5a5' }}>
                    Total spend is at <strong>${(usage?.totalSpent || 0).toFixed(4)}</strong> out of $5.00. Paid Claude API requests are strictly blocked by the Node.js backend.
                  </p>
                </div>
              </div>
              <button className="btn btn-accent btn-sm" onClick={() => setIsSettingsOpen(true)}>
                <i className="fa-solid fa-sliders"></i> Switch to Haiku or Sandbox Mode
              </button>
            </div>
          </div>
        ) : percentUsed >= 70 ? (
          <div className="card" style={{ marginTop: '1.5rem', borderColor: 'rgba(245, 158, 11, 0.4)', background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.1), rgba(15, 23, 42, 0.9))' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                <i className="fa-solid fa-circle-exclamation" style={{ color: '#fbbf24', fontSize: '1.6rem' }}></i>
                <div>
                  <h4 style={{ color: '#fff', fontSize: '0.98rem' }}>Budget Warning: {percentUsed.toFixed(1)}% of $5.00 Consumed</h4>
                  <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                    Total spending: <strong>${(usage?.totalSpent || 0).toFixed(4)}</strong>. Remaining: <strong>${(usage?.remainingBudget || 5).toFixed(4)}</strong>.
                  </p>
                </div>
              </div>
              <button className="btn btn-outline btn-sm" onClick={() => setIsSettingsOpen(true)}>
                Switch to Claude 3 Haiku (12x Cheaper)
              </button>
            </div>
          </div>
        ) : null}

        {/* Navigation Tabs Bar */}
        <nav className="tabs-nav" role="tablist">
          <button className={`tab-btn ${activeTab === 'tab-resume' ? 'active' : ''}`} onClick={() => setActiveTab('tab-resume')}>
            <i className="fa-solid fa-file-lines"></i>
            <span>Resume Intelligence</span>
          </button>

          <button className={`tab-btn ${activeTab === 'tab-matcher' ? 'active' : ''}`} onClick={() => setActiveTab('tab-matcher')}>
            <i className="fa-solid fa-bullseye"></i>
            <span>Multi-Job Matcher</span>
          </button>

          <button className={`tab-btn ${activeTab === 'tab-roadmap' ? 'active' : ''}`} onClick={() => setActiveTab('tab-roadmap')}>
            <i className="fa-solid fa-chart-line"></i>
            <span>Skill Gap & Roadmap</span>
          </button>

          <button className={`tab-btn ${activeTab === 'tab-interview' ? 'active' : ''}`} onClick={() => setActiveTab('tab-interview')}>
            <i className="fa-solid fa-microphone"></i>
            <span>AI Interview Prep</span>
          </button>

          <button className={`tab-btn ${activeTab === 'tab-chat' ? 'active' : ''}`} onClick={() => setActiveTab('tab-chat')}>
            <i className="fa-solid fa-comments"></i>
            <span>AI Assistant</span>
          </button>

          <button className={`tab-btn ${activeTab === 'tab-dashboard' ? 'active' : ''}`} onClick={() => setActiveTab('tab-dashboard')}>
            <i className="fa-solid fa-gauge-high"></i>
            <span>Token & Cost Dashboard</span>
          </button>
        </nav>

        {/* Tab Panes */}
        <div style={{ display: activeTab === 'tab-resume' ? 'block' : 'none' }}>
          <ResumeAnalyzer 
            resumeText={resumeText}
            setResumeText={setResumeText}
            analysisData={analysisData}
            setAnalysisData={setAnalysisData}
            onTabChange={setActiveTab}
            refreshUsage={fetchUsage}
            showToast={showToast}
          />
        </div>

        <div style={{ display: activeTab === 'tab-matcher' ? 'block' : 'none' }}>
          <JobMatcher 
            resumeText={resumeText}
            matches={matches}
            setMatches={setMatches}
            onTabChange={setActiveTab}
            refreshUsage={fetchUsage}
            showToast={showToast}
          />
        </div>

        <div style={{ display: activeTab === 'tab-roadmap' ? 'block' : 'none' }}>
          <SkillGapRoadmap 
            resumeText={resumeText}
            refreshUsage={fetchUsage}
            showToast={showToast}
          />
        </div>

        <div style={{ display: activeTab === 'tab-interview' ? 'block' : 'none' }}>
          <InterviewPrep 
            resumeText={resumeText}
            refreshUsage={fetchUsage}
            showToast={showToast}
          />
        </div>

        <div style={{ display: activeTab === 'tab-chat' ? 'block' : 'none' }}>
          <ChatAssistant 
            resumeText={resumeText}
            usage={usage}
            refreshUsage={fetchUsage}
            showToast={showToast}
          />
        </div>

        <div style={{ display: activeTab === 'tab-dashboard' ? 'block' : 'none' }}>
          <CostDashboard 
            usage={usage}
            refreshUsage={fetchUsage}
            showToast={showToast}
            onOpenSettings={() => setIsSettingsOpen(true)}
          />
        </div>
      </main>

      {/* Settings Modal */}
      <SettingsModal 
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        usage={usage}
        refreshUsage={fetchUsage}
        showToast={showToast}
      />

      {/* Toast Notifications */}
      <div className="toast-container">
        {toasts.map(t => {
          let icon = 'fa-circle-info';
          if (t.type === 'success') icon = 'fa-circle-check';
          if (t.type === 'warning') icon = 'fa-triangle-exclamation';
          if (t.type === 'danger') icon = 'fa-ban';

          return (
            <div key={t.id} className={`toast ${t.type}`}>
              <i className={`fa-solid ${icon}`}></i>
              <span>{t.message}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// Mount Root React Component
const rootElement = document.getElementById('root');
if (rootElement) {
  const root = ReactDOM.createRoot(rootElement);
  root.render(<App />);
}
