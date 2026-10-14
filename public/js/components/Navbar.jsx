const Navbar = ({ usage, onOpenSettings, onTabChange }) => {
  const isBlocked = usage?.totalSpent >= (usage?.budgetLimit || 5);
  const percentUsed = usage?.percentageUsed || 0;
  
  let fillClass = '';
  if (isBlocked) fillClass = 'blocked';
  else if (percentUsed >= 90) fillClass = 'critical';
  else if (percentUsed >= 70) fillClass = 'warning';

  const modelName = usage?.models?.[usage?.activeModel]?.name || 'Claude 3.5 Sonnet';
  const isHaiku = usage?.activeModel?.includes('haiku');

  return (
    <header className="app-header">
      <div className="container header-content">
        <div className="brand" onClick={() => onTabChange('tab-resume')} title="CareerPilot AI Home">
          <div className="brand-icon-wrapper">
            <i className="fa-solid fa-compass"></i>
          </div>
          <div className="brand-text">
            <h1>CareerPilot AI</h1>
            <div className="brand-badge">
              <span className="pulse-dot"></span>
              <span>React • Node.js • Supabase • Claude</span>
            </div>
          </div>
        </div>

        <div className="header-actions">
          {/* Claude Model Switcher Pill */}
          <button 
            className={`provider-badge ${isHaiku ? 'haiku' : 'claude'}`}
            onClick={onOpenSettings}
            title="Click to Switch Claude Models (Sonnet, Haiku, Opus)"
          >
            <i className="fa-solid fa-microchip"></i>
            <span>{modelName}</span>
            <span style={{ fontSize: '0.68rem', opacity: 0.8, textTransform: 'uppercase' }}>
              ({usage?.executionMode === 'live' ? 'Live .env' : 'Sandbox'})
            </span>
          </button>

          {/* Supabase Status Pill */}
          <div 
            style={{
              display: 'flex', 
              alignItems: 'center', 
              gap: '0.4rem', 
              fontSize: '0.75rem', 
              padding: '0.4rem 0.75rem', 
              borderRadius: '999px',
              background: 'rgba(16, 185, 129, 0.1)',
              border: '1px solid rgba(16, 185, 129, 0.3)',
              color: '#34d399',
              fontWeight: 600
            }}
            title={usage?.supabaseConfigured ? 'Supabase PostgreSQL Cloud Connected' : 'Running on Local Storage (Add SUPABASE_URL to .env to sync)'}
          >
            <i className="fa-solid fa-database"></i>
            <span>{usage?.supabaseConfigured ? 'Supabase Sync' : 'Local Storage'}</span>
          </div>

          {/* Mini $5 Budget Widget */}
          <div 
            className="budget-widget-mini" 
            onClick={() => onTabChange('tab-dashboard')}
            title="View Live Token & Cost Control Dashboard"
          >
            <div className="budget-mini-labels">
              <span>Spent: <strong className="budget-mini-spent">${(usage?.totalSpent || 0).toFixed(4)}</strong></span>
              <span className="budget-mini-limit">Rem: ${(usage?.remainingBudget || 5).toFixed(2)}</span>
            </div>
            <div className="budget-progress-bar">
              <div 
                className={`budget-progress-fill ${fillClass}`} 
                style={{ width: `${Math.min(100, percentUsed)}%` }}
              ></div>
            </div>
          </div>

          {/* Settings Button */}
          <button className="btn btn-outline btn-sm" onClick={onOpenSettings} title="Model Switcher & API Settings">
            <i className="fa-solid fa-sliders"></i>
            <span>Settings</span>
          </button>
        </div>
      </div>
    </header>
  );
};
