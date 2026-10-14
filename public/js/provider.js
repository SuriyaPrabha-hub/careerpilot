/**
 * CareerPilot AI - Provider & Cost Governance Engine (provider.js)
 * Live Token & Cost Telemetry, $5 Budget Protection, and AI Switcher
 */

const ProviderManager = {
  state: {
    provider: 'claude',
    claudeModel: 'claude-3-5-sonnet-20241022',
    ollamaModel: 'llama3',
    ollamaUrl: 'http://localhost:11434',
    totalSpent: 0.00,
    budgetLimit: 5.00,
    remainingBudget: 5.00,
    percentageUsed: 0.0,
    budgetStatus: 'NORMAL',
    totalTokens: 0,
    totalInputTokens: 0,
    totalOutputTokens: 0,
    history: []
  },

  async init() {
    this.bindEvents();
    await this.fetchUsage();
    // Poll usage every 10 seconds to keep telemetry in sync
    setInterval(() => this.fetchUsage(true), 10000);
  },

  bindEvents() {
    // Header click actions
    document.getElementById('header-provider-btn')?.addEventListener('click', () => this.openSettingsModal());
    document.getElementById('btn-open-settings')?.addEventListener('click', () => this.openSettingsModal());
    document.getElementById('header-budget-widget')?.addEventListener('click', () => {
      document.querySelector('[data-tab="tab-dashboard"]')?.click();
    });

    // Settings Modal controls
    document.getElementById('btn-close-modal')?.addEventListener('click', () => this.closeSettingsModal());
    document.getElementById('btn-cancel-settings')?.addEventListener('click', () => this.closeSettingsModal());
    document.getElementById('btn-save-settings')?.addEventListener('click', () => this.saveSettings());

    // Provider radio switch
    const claudeRadio = document.getElementById('provider-claude-radio');
    const ollamaRadio = document.getElementById('provider-ollama-radio');
    const optionClaude = document.getElementById('option-claude');
    const optionOllama = document.getElementById('option-ollama');
    const claudeBox = document.getElementById('claude-settings-box');
    const ollamaBox = document.getElementById('ollama-settings-box');

    const updateRadioView = (isClaude) => {
      if (claudeRadio) claudeRadio.checked = isClaude;
      if (ollamaRadio) ollamaRadio.checked = !isClaude;

      if (isClaude) {
        optionClaude.style.borderColor = 'var(--primary)';
        optionClaude.style.background = 'rgba(6, 182, 212, 0.08)';
        optionOllama.style.borderColor = 'var(--bg-card-border)';
        optionOllama.style.background = 'transparent';
        if (claudeBox) claudeBox.style.display = 'block';
        if (ollamaBox) ollamaBox.style.display = 'none';
      } else {
        optionOllama.style.borderColor = 'var(--accent)';
        optionOllama.style.background = 'rgba(139, 92, 246, 0.08)';
        optionClaude.style.borderColor = 'var(--bg-card-border)';
        optionClaude.style.background = 'transparent';
        if (claudeBox) claudeBox.style.display = 'none';
        if (ollamaBox) ollamaBox.style.display = 'block';
      }
    };

    optionClaude?.addEventListener('click', () => updateRadioView(true));
    optionOllama?.addEventListener('click', () => updateRadioView(false));
    claudeRadio?.addEventListener('change', () => updateRadioView(true));
    ollamaRadio?.addEventListener('change', () => updateRadioView(false));

    // Test Ollama ping button
    document.getElementById('btn-test-ollama')?.addEventListener('click', () => this.testOllamaPing());

    // Dashboard simulation & test buttons
    document.getElementById('btn-sim-add')?.addEventListener('click', () => this.simulateUsage('add_cost', 1.25));
    document.getElementById('btn-sim-warning')?.addEventListener('click', () => this.simulateUsage('set_near_limit'));
    document.getElementById('btn-sim-block')?.addEventListener('click', () => this.simulateUsage('trip_limit'));
    document.getElementById('btn-reset-usage')?.addEventListener('click', () => this.resetUsage());
    document.getElementById('btn-refresh-history')?.addEventListener('click', () => this.fetchUsage());
  },

  async fetchUsage(silent = false) {
    try {
      const res = await fetch('/api/usage');
      if (!res.ok) throw new Error('Failed to load usage data');
      const data = await res.json();
      this.state = { ...this.state, ...data };
      this.render();
    } catch (err) {
      if (!silent) console.warn('Usage fetch warning:', err.message);
    }
  },

  render() {
    const s = this.state;
    const isClaude = s.provider === 'claude';

    // 1. Header Provider Badge
    const headerBtn = document.getElementById('header-provider-btn');
    const headerName = document.getElementById('header-provider-name');
    if (headerBtn && headerName) {
      if (isClaude) {
        headerBtn.className = 'provider-badge claude';
        const modelLabel = s.claudeModel.includes('haiku') ? 'Claude 3 Haiku' : (s.claudeModel.includes('opus') ? 'Claude 3 Opus' : 'Claude 3.5 Sonnet');
        headerName.textContent = modelLabel;
        headerBtn.querySelector('span:last-child').textContent = '(PAID)';
      } else {
        headerBtn.className = 'provider-badge ollama';
        headerName.textContent = `Local AI (${s.ollamaModel})`;
        headerBtn.querySelector('span:last-child').textContent = '(FREE)';
      }
    }

    // 2. Header Budget Bar
    const spentVal = document.getElementById('header-spent-val');
    const remVal = document.getElementById('header-remaining-val');
    const budgetFill = document.getElementById('header-budget-fill');

    if (spentVal) spentVal.textContent = `$${s.totalSpent.toFixed(4)}`;
    if (remVal) remVal.textContent = `Rem: $${s.remainingBudget.toFixed(2)}`;
    if (budgetFill) {
      budgetFill.style.width = `${Math.min(100, s.percentageUsed)}%`;
      budgetFill.className = 'budget-progress-fill';
      if (s.totalSpent >= s.budgetLimit) budgetFill.classList.add('blocked');
      else if (s.percentageUsed >= 90) budgetFill.classList.add('critical');
      else if (s.percentageUsed >= 70) budgetFill.classList.add('warning');
    }

    // 3. Global Alert Banner on Page
    const alertBanner = document.getElementById('budget-alert-banner');
    if (alertBanner) {
      if (s.totalSpent >= s.budgetLimit) {
        alertBanner.style.display = 'block';
        alertBanner.style.borderColor = 'var(--danger)';
        alertBanner.style.background = 'linear-gradient(135deg, rgba(239, 68, 68, 0.15), rgba(15, 23, 42, 0.9))';
        alertBanner.innerHTML = `
          <div style="display: flex; align-items: center; justify-content: space-between; gap: 1rem; flex-wrap: wrap;">
            <div style="display: flex; align-items: center; gap: 0.85rem;">
              <i class="fa-solid fa-triangle-exclamation" style="color: #ef4444; font-size: 1.8rem;"></i>
              <div>
                <h4 style="color: #fff; font-size: 1.05rem;">Budget Protection Triggered ($5.00 Hard Limit Reached)</h4>
                <p style="font-size: 0.85rem; color: #fca5a5;">
                  You have spent <strong>$${s.totalSpent.toFixed(4)}</strong> out of $5.00. Claude API requests are now strictly <strong>BLOCKED</strong> by the backend to prevent unexpected charges.
                </p>
              </div>
            </div>
            <button class="btn btn-accent btn-sm" id="banner-switch-to-ollama" style="white-space: nowrap;">
              <i class="fa-solid fa-bolt"></i> Switch to Free Local AI (Ollama)
            </button>
          </div>
        `;
        document.getElementById('banner-switch-to-ollama')?.addEventListener('click', () => this.quickSwitchToOllama());
      } else if (s.percentageUsed >= 70) {
        alertBanner.style.display = 'block';
        alertBanner.style.borderColor = 'rgba(245, 158, 11, 0.4)';
        alertBanner.style.background = 'linear-gradient(135deg, rgba(245, 158, 11, 0.1), rgba(15, 23, 42, 0.9))';
        alertBanner.innerHTML = `
          <div style="display: flex; align-items: center; justify-content: space-between; gap: 1rem; flex-wrap: wrap;">
            <div style="display: flex; align-items: center; gap: 0.85rem;">
              <i class="fa-solid fa-circle-exclamation" style="color: #fbbf24; font-size: 1.6rem;"></i>
              <div>
                <h4 style="color: #fff; font-size: 0.98rem;">Budget Warning: ${s.percentageUsed.toFixed(1)}% of $5.00 Limit Consumed</h4>
                <p style="font-size: 0.82rem; color: var(--text-muted);">
                  Total spending is at <strong>$${s.totalSpent.toFixed(4)}</strong>. You have <strong>$${s.remainingBudget.toFixed(4)}</strong> left before Claude API calls are auto-blocked.
                </p>
              </div>
            </div>
            <button class="btn btn-outline btn-sm" id="banner-switch-to-ollama">
              Switch to Local AI
            </button>
          </div>
        `;
        document.getElementById('banner-switch-to-ollama')?.addEventListener('click', () => this.quickSwitchToOllama());
      } else {
        alertBanner.style.display = 'none';
      }
    }

    // 4. Dashboard Tab Elements
    const dashBanner = document.getElementById('dashboard-budget-banner');
    const dashBannerTitle = document.getElementById('dash-banner-title');
    const dashStatusPill = document.getElementById('dash-budget-status-pill');
    const dashSpentText = document.getElementById('dash-progress-spent-text');
    const dashPercentText = document.getElementById('dash-progress-percent-text');
    const dashBigFill = document.getElementById('dash-big-progress-fill');

    if (dashBanner && dashBannerTitle && dashStatusPill) {
      dashSpentText.textContent = `Spent: $${s.totalSpent.toFixed(4)} / $${s.budgetLimit.toFixed(2)}`;
      dashPercentText.textContent = `${s.percentageUsed.toFixed(1)}% Used`;
      dashBigFill.style.width = `${Math.min(100, s.percentageUsed)}%`;

      dashBanner.className = 'budget-banner';
      dashBigFill.className = 'budget-progress-fill';

      if (s.totalSpent >= s.budgetLimit) {
        dashBanner.classList.add('blocked');
        dashBigFill.classList.add('blocked');
        dashBannerTitle.textContent = 'HARD STOP ENFORCED: $5.00 Budget Cap Reached';
        dashStatusPill.className = 'budget-badge-pill BLOCKED';
        dashStatusPill.textContent = 'BLOCKED (API Guard Active)';
      } else if (s.percentageUsed >= 90) {
        dashBanner.classList.add('critical');
        dashBigFill.classList.add('critical');
        dashBannerTitle.textContent = 'CRITICAL: Approaching $5.00 Limit';
        dashStatusPill.className = 'budget-badge-pill CRITICAL';
        dashStatusPill.textContent = 'Critical Warning (>90%)';
      } else if (s.percentageUsed >= 70) {
        dashBanner.classList.add('warning');
        dashBigFill.classList.add('warning');
        dashBannerTitle.textContent = 'Budget Threshold Warning (>70%)';
        dashStatusPill.className = 'budget-badge-pill WARNING';
        dashStatusPill.textContent = 'Warning (>70%)';
      } else {
        dashBannerTitle.textContent = '$5.00 Hard Limit Active';
        dashStatusPill.className = 'budget-badge-pill NORMAL';
        dashStatusPill.textContent = 'Normal Spending';
      }
    }

    // KPI Cards
    const kpiSpent = document.getElementById('dash-kpi-spent');
    const kpiRemaining = document.getElementById('dash-kpi-remaining');
    const kpiTokens = document.getElementById('dash-kpi-tokens');
    const kpiTokensSplit = document.getElementById('dash-kpi-tokens-split');
    const kpiProvider = document.getElementById('dash-kpi-provider');
    const kpiProviderSub = document.getElementById('dash-kpi-provider-sub');

    if (kpiSpent) kpiSpent.textContent = `$${s.totalSpent.toFixed(4)}`;
    if (kpiRemaining) kpiRemaining.textContent = `$${s.remainingBudget.toFixed(4)}`;
    if (kpiTokens) kpiTokens.textContent = s.totalTokens.toLocaleString();
    if (kpiTokensSplit) kpiTokensSplit.textContent = `In: ${s.totalInputTokens.toLocaleString()} | Out: ${s.totalOutputTokens.toLocaleString()}`;
    if (kpiProvider) kpiProvider.textContent = isClaude ? 'Claude 3.5' : 'Local AI';
    if (kpiProviderSub) kpiProviderSub.textContent = isClaude ? 'Anthropic Paid Cloud' : `${s.ollamaModel} (100% Free)`;

    // Active Model Tag on Resume Tab
    const modelTag = document.getElementById('active-model-tag');
    if (modelTag) {
      modelTag.textContent = `Provider: ${isClaude ? 'Claude' : 'Local Ollama'} (${isClaude ? 'Paid' : 'Free'})`;
    }

    // Chat Active Provider Label
    const chatProviderLabel = document.getElementById('chat-active-provider-label');
    if (chatProviderLabel) {
      chatProviderLabel.textContent = `Active: ${isClaude ? 'Claude 3.5 Sonnet (Paid Cloud)' : `Local AI (${s.ollamaModel}) (Free)`}`;
    }

    // Usage History Table
    this.renderHistoryTable(s.history);
  },

  renderHistoryTable(history = []) {
    const tbody = document.getElementById('usage-history-tbody');
    if (!tbody) return;

    if (!history || history.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="8" style="text-align: center; color: var(--text-sub); padding: 2rem;">
            No API calls logged yet. Run an analysis or chat with the assistant to see live telemetry!
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = history.map(item => {
      const isBlocked = item.status === 'BLOCKED_BUDGET';
      const timeStr = new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      const costBadge = item.cost > 0 
        ? `<strong style="color: #38bdf8;">$${item.cost.toFixed(6)}</strong>` 
        : `<span style="color: #34d399; font-weight: 700;">$0.0000 (Free)</span>`;

      return `
        <tr>
          <td style="font-family: var(--font-mono); font-size: 0.8rem; color: var(--text-muted);">${timeStr}</td>
          <td><strong style="color: #fff;">${item.feature}</strong></td>
          <td>
            <span class="skill-tag" style="font-size: 0.72rem;">
              ${item.provider === 'claude' ? 'Claude' : 'Local'} • ${item.model}
            </span>
          </td>
          <td style="font-family: var(--font-mono);">${item.inputTokens.toLocaleString()}</td>
          <td style="font-family: var(--font-mono);">${item.outputTokens.toLocaleString()}</td>
          <td style="font-family: var(--font-mono); color: var(--text-sub);">${item.latencyMs}ms</td>
          <td style="font-family: var(--font-mono);">${costBadge}</td>
          <td>
            ${isBlocked 
              ? `<span style="background: rgba(239,68,68,0.2); color:#ef4444; padding:0.2rem 0.5rem; border-radius:4px; font-weight:700; font-size:0.75rem;">BLOCKED</span>` 
              : `<span style="background: rgba(16,185,129,0.2); color:#34d399; padding:0.2rem 0.5rem; border-radius:4px; font-weight:700; font-size:0.75rem;">SUCCESS</span>`}
          </td>
        </tr>
      `;
    }).join('');
  },

  openSettingsModal() {
    const modal = document.getElementById('settings-modal');
    if (!modal) return;

    // Pre-populate values
    const isClaude = this.state.provider === 'claude';
    const claudeRadio = document.getElementById('provider-claude-radio');
    const ollamaRadio = document.getElementById('provider-ollama-radio');
    if (claudeRadio) claudeRadio.checked = isClaude;
    if (ollamaRadio) ollamaRadio.checked = !isClaude;

    const selectClaude = document.getElementById('select-claude-model');
    if (selectClaude) selectClaude.value = this.state.claudeModel;

    const ollamaUrl = document.getElementById('input-ollama-url');
    if (ollamaUrl) ollamaUrl.value = this.state.ollamaUrl;

    const ollamaModel = document.getElementById('input-ollama-model');
    if (ollamaModel) ollamaModel.value = this.state.ollamaModel;

    modal.classList.add('active');
  },

  closeSettingsModal() {
    document.getElementById('settings-modal')?.classList.remove('active');
  },

  async saveSettings() {
    const isClaude = document.getElementById('provider-claude-radio')?.checked;
    const provider = isClaude ? 'claude' : 'ollama';
    const claudeModel = document.getElementById('select-claude-model')?.value;
    const claudeApiKey = document.getElementById('input-claude-api-key')?.value;
    const ollamaUrl = document.getElementById('input-ollama-url')?.value;
    const ollamaModel = document.getElementById('input-ollama-model')?.value;

    try {
      const res = await fetch('/api/config/provider', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider,
          claudeModel,
          claudeApiKey,
          ollamaUrl,
          ollamaModel
        })
      });

      if (!res.ok) throw new Error('Failed to update provider configuration');
      await this.fetchUsage();
      this.closeSettingsModal();
      showToast(`Provider switched to ${provider.toUpperCase()}`, 'success');
    } catch (err) {
      showToast(err.message, 'danger');
    }
  },

  async quickSwitchToOllama() {
    try {
      const res = await fetch('/api/config/provider', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider: 'ollama' })
      });
      if (res.ok) {
        await this.fetchUsage();
        showToast('Switched to Local AI (Ollama). Cost is now $0.00!', 'success');
      }
    } catch (e) {
      showToast('Error switching provider', 'danger');
    }
  },

  async testOllamaPing() {
    const statusLabel = document.getElementById('ollama-ping-status');
    const url = document.getElementById('input-ollama-url')?.value || 'http://localhost:11434';
    if (statusLabel) {
      statusLabel.textContent = 'Pinging Ollama...';
      statusLabel.style.color = '#38bdf8';
    }

    try {
      const res = await fetch('/api/ollama/ping', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url })
      });
      const data = await res.json();
      if (data.connected) {
        statusLabel.textContent = `🟢 Connected! Found models: ${data.models.slice(0, 3).join(', ')}`;
        statusLabel.style.color = '#34d399';
      } else {
        statusLabel.textContent = `⚠️ Offline (Fallback simulated local engine ready)`;
        statusLabel.style.color = '#fbbf24';
      }
    } catch (err) {
      if (statusLabel) {
        statusLabel.textContent = '❌ Offline (Local simulated engine ready)';
        statusLabel.style.color = '#fbbf24';
      }
    }
  },

  async simulateUsage(action, amount) {
    try {
      const res = await fetch('/api/usage/simulate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, amount })
      });
      if (!res.ok) throw new Error('Simulation failed');
      const data = await res.json();
      await this.fetchUsage();
      showToast(data.message, 'warning');
    } catch (e) {
      showToast(e.message, 'danger');
    }
  },

  async resetUsage() {
    if (!confirm('Are you sure you want to reset all token and cost telemetry back to $0.00?')) return;
    try {
      const res = await fetch('/api/usage/reset', { method: 'POST' });
      if (!res.ok) throw new Error('Reset failed');
      await this.fetchUsage();
      showToast('Budget and token usage reset to $0.00!', 'success');
    } catch (e) {
      showToast(e.message, 'danger');
    }
  }
};

// Global Toast Helper
function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  
  let icon = 'fa-circle-info';
  if (type === 'success') icon = 'fa-circle-check';
  if (type === 'warning') icon = 'fa-triangle-exclamation';
  if (type === 'danger') icon = 'fa-ban';

  toast.innerHTML = `
    <i class="fa-solid ${icon}"></i>
    <span>${message}</span>
  `;

  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(100%)';
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}

// Auto-initialize provider manager
document.addEventListener('DOMContentLoaded', () => ProviderManager.init());
