import React from 'react';
import { 
  LayoutDashboard, 
  FileText, 
  Briefcase, 
  TrendingUp, 
  Mic, 
  MessageSquare, 
  Gauge, 
  Sliders, 
  Compass, 
  ChevronLeft, 
  ChevronRight,
  Database
} from 'lucide-react';

export const Sidebar = ({ activeTab, onTabChange, isCollapsed, onToggleCollapse, isMobileOpen, onCloseMobile, usage, analysisData, matches }) => {
  const navItems = [
    { id: 'tab-overview', label: 'Dashboard Overview', icon: LayoutDashboard },
    { id: 'tab-resume', label: 'Resume Intelligence', icon: FileText, badge: analysisData ? `ATS ${analysisData.atsScore}` : '' },
    { id: 'tab-matcher', label: 'Multi-Job Matcher', icon: Briefcase, badge: matches && matches.length > 0 ? `${matches.length} Jobs` : '' },
    { id: 'tab-roadmap', label: 'Skill Gap & Roadmap', icon: TrendingUp },
    { id: 'tab-interview', label: 'AI Interview Prep', icon: Mic },
    { id: 'tab-chat', label: 'AI Career Coach', icon: MessageSquare },
    { id: 'tab-dashboard', label: 'Cost & Token Analytics', icon: Gauge, badge: '$5 Cap' }
  ];

  return (
    <aside className={`sidebar ${isCollapsed ? 'collapsed' : ''} ${isMobileOpen ? 'mobile-open' : ''}`}>
      {/* Sidebar Brand Header */}
      <div className="sidebar-brand">
        <div className="brand-wrapper" onClick={() => onTabChange('tab-overview')}>
          <div className="brand-logo-icon">
            <Compass size={22} />
          </div>
          {!isCollapsed && (
            <div className="brand-info">
              <h2>CareerPilot</h2>
              <p>AI Career SaaS Platform</p>
            </div>
          )}
        </div>

        <button 
          className="sidebar-collapse-btn" 
          onClick={onToggleCollapse}
          title={isCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
        >
          {isCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>
      </div>

      {/* Nav Menu Items */}
      <nav className="sidebar-menu">
        <div className="sidebar-section-title">Career Intelligence</div>

        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <div
              key={item.id}
              className={`sidebar-item ${isActive ? 'active' : ''}`}
              onClick={() => {
                onTabChange(item.id);
                if (onCloseMobile) onCloseMobile();
              }}
              title={isCollapsed ? item.label : ''}
            >
              <div className="sidebar-item-icon">
                <Icon size={19} />
              </div>
              {!isCollapsed && (
                <>
                  <span className="sidebar-item-text">{item.label}</span>
                  {item.badge && <span className="sidebar-badge">{item.badge}</span>}
                </>
              )}
            </div>
          );
        })}

        <div className="sidebar-section-title" style={{ marginTop: '1.25rem' }}>Configuration</div>
        <div 
          className={`sidebar-item ${activeTab === 'tab-settings' ? 'active' : ''}`}
          onClick={() => {
            onTabChange('tab-settings');
            if (onCloseMobile) onCloseMobile();
          }}
          title={isCollapsed ? 'Settings' : ''}
        >
          <div className="sidebar-item-icon">
            <Sliders size={19} />
          </div>
          {!isCollapsed && (
            <>
              <span className="sidebar-item-text">Settings & Models</span>
              <span className="sidebar-badge" style={{ background: 'rgba(16, 185, 129, 0.2)', color: '#34d399' }}>
                {usage?.executionMode === 'live' ? 'Live .env' : 'Sandbox'}
              </span>
            </>
          )}
        </div>
      </nav>

      {/* Sidebar Footer User Card */}
      <div className="sidebar-footer">
        <div className="sidebar-user-pill">
          <div className="user-avatar">
            SP
          </div>
          {!isCollapsed && (
            <div className="user-details">
              <div className="user-name">Suriya Prabha</div>
              <div className="user-role">{analysisData?.detectedTitle || 'Candidate'}</div>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
};
