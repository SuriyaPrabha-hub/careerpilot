import React from 'react';
import { Menu, Search, Sliders, Database, Cpu, Sparkles } from 'lucide-react';

export const Navbar = ({ usage, onOpenSettings, onTabChange, onToggleMobileSidebar }) => {
  const isBlocked = (usage?.totalSpent || 0) >= (usage?.budgetLimit || 5);
  const percentUsed = usage?.percentageUsed || 0;

  let fillClass = '';
  if (isBlocked) fillClass = 'blocked';
  else if (percentUsed >= 90) fillClass = 'critical';
  else if (percentUsed >= 70) fillClass = 'warning';

  const modelName = usage?.models?.[usage?.activeModel]?.name || 'Claude 3.5 Sonnet';

  return (
    <header className="top-navbar">
      <div className="navbar-left">
        <button className="mobile-sidebar-toggle" onClick={onToggleMobileSidebar} title="Toggle Navigation Menu">
          <Menu size={20} />
        </button>

        <div className="search-box">
          <Search size={16} />
          <input type="text" placeholder="Search competencies, jobs, questions..." />
        </div>
      </div>

      <div className="navbar-right">
        {/* Model Switcher Pill */}
        <button 
          className="model-badge-btn" 
          onClick={onOpenSettings}
          title="Click to switch Claude models or Live/Sandbox modes"
        >
          <Cpu size={15} />
          <span>{modelName}</span>
          <span style={{ fontSize: '0.68rem', opacity: 0.85 }}>
            ({usage?.executionMode === 'live' ? 'Live API' : 'Sandbox'})
          </span>
        </button>

        {/* Supabase Status */}
        <div 
          className={`supabase-pill ${usage?.supabaseConfigured ? '' : 'local'}`}
          title={usage?.supabaseConfigured ? 'Supabase PostgreSQL Cloud Synced' : 'Running on Local Storage Cache (Add SUPABASE_URL to .env to sync)'}
        >
          <Database size={14} />
          <span>{usage?.supabaseConfigured ? 'Supabase Cloud' : 'Local Storage'}</span>
        </div>

        {/* Mini Budget Progress Pill */}
        <div 
          className="navbar-budget-pill"
          onClick={() => onTabChange('tab-dashboard')}
          title="Open Cost & Token Analytics Dashboard"
        >
          <div className="budget-pill-labels">
            <span>Spent: <strong className="budget-spent-val">${(usage?.totalSpent || 0).toFixed(4)}</strong></span>
            <span className="budget-rem-val">Rem: ${(usage?.remainingBudget || 5).toFixed(2)}</span>
          </div>
          <div className="budget-mini-bar">
            <div 
              className={`budget-mini-bar-fill ${fillClass}`} 
              style={{ width: `${Math.min(100, percentUsed)}%` }}
            />
          </div>
        </div>

        {/* Quick Settings Icon Button */}
        <button 
          className="btn btn-outline btn-sm" 
          style={{ width: '38px', height: '38px', padding: 0 }}
          onClick={onOpenSettings} 
          title="Configuration & AI Settings"
        >
          <Sliders size={17} />
        </button>
      </div>
    </header>
  );
};
