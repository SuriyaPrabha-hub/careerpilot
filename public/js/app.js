/**
 * CareerPilot AI - Main Application Controller (app.js)
 * Tab Switching, Routing, and Global Orchestration
 */

document.addEventListener('DOMContentLoaded', () => {
  // 1. Tab Switching Engine
  const tabButtons = document.querySelectorAll('.tab-btn');
  const tabPanes = document.querySelectorAll('.tab-pane');

  function switchTab(targetTabId) {
    tabButtons.forEach(btn => {
      if (btn.getAttribute('data-tab') === targetTabId) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });

    tabPanes.forEach(pane => {
      if (pane.id === targetTabId) {
        pane.classList.add('active');
      } else {
        pane.classList.remove('active');
      }
    });

    // Special triggers upon opening tabs
    if (targetTabId === 'tab-matcher' && (!window.JobMatcherManager?.matches || window.JobMatcherManager.matches.length === 0)) {
      window.JobMatcherManager?.runJobMatch();
    } else if (targetTabId === 'tab-dashboard') {
      window.ProviderManager?.fetchUsage();
    }
  }

  tabButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-tab');
      if (targetId) switchTab(targetId);
    });
  });

  // 2. Brand click to switch to first tab
  document.getElementById('brand-home')?.addEventListener('click', () => {
    switchTab('tab-resume');
  });

  console.log('🚀 CareerPilot AI Initialized with $5 Budget Protection and Live Token Telemetry');
});
