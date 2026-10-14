/**
 * CareerPilot AI - Skill Gap Analyzer & Learning Roadmap (roadmap.js)
 * Breaks down critical engineering gaps and designs a structured 8-week sprint plan
 */

const RoadmapManager = {
  init() {
    this.bindEvents();
    // Pre-populate initial roadmap on page load
    this.runRoadmapAnalysis('Senior Full Stack Engineer');
  },

  bindEvents() {
    document.getElementById('btn-refresh-gap')?.addEventListener('click', () => {
      const role = document.getElementById('roadmap-target-role')?.value;
      this.runRoadmapAnalysis(role);
    });

    document.getElementById('roadmap-target-role')?.addEventListener('change', (e) => {
      this.runRoadmapAnalysis(e.target.value);
    });
  },

  async runRoadmapAnalysis(targetRole = 'Senior Full Stack Engineer') {
    const resumeText = window.careerPilotResumeText || document.getElementById('resume-text-input')?.value || '';
    const btn = document.getElementById('btn-refresh-gap');
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Analyzing...';
    }

    try {
      // 1. Fetch Skill Gaps
      const gapPromise = fetch('/api/skills/gap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resumeText, targetRole })
      }).then(r => r.json());

      // 2. Fetch Structured Roadmap
      const roadmapPromise = fetch('/api/roadmap/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resumeText, targetRole })
      }).then(r => r.json());

      const [gapJson, roadmapJson] = await Promise.all([gapPromise, roadmapPromise]);

      if (gapJson.isBudgetBlocked || roadmapJson.isBudgetBlocked) {
        showToast('API Blocked: $5 Budget Limit Reached! Switch to Local AI.', 'danger');
        if (window.ProviderManager) window.ProviderManager.fetchUsage();
        return;
      }

      if (gapJson.data) this.renderGaps(gapJson.data);
      if (roadmapJson.data) this.renderTimeline(roadmapJson.data);

      if (window.ProviderManager) window.ProviderManager.fetchUsage();
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = 'Analyze';
      }
    }
  },

  renderGaps(data) {
    const container = document.getElementById('skill-gaps-container');
    if (!container) return;

    const criticalItems = (data.criticalGaps || []).map(g => `
      <div class="gap-card">
        <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 0.4rem;">
          <h4 style="color: #fff; font-size: 0.95rem;">${g.skill}</h4>
          <span class="gap-priority-badge ${g.priority || 'CRITICAL'}">${g.priority || 'CRITICAL'}</span>
        </div>
        <p style="font-size: 0.85rem; color: var(--text-muted); margin-bottom: 0.5rem;">${g.description}</p>
        <div style="font-size: 0.78rem; color: #38bdf8; display: flex; align-items: center; gap: 0.35rem;">
          <i class="fa-solid fa-hourglass-half"></i> Estimated learning time: <strong>${g.estimatedWeeks}</strong>
        </div>
      </div>
    `).join('');

    const niceToHaveItems = (data.niceToHaveGaps || []).map(g => `
      <div class="gap-card" style="border-color: rgba(6, 182, 212, 0.2);">
        <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 0.4rem;">
          <h4 style="color: #fff; font-size: 0.95rem;">${g.skill}</h4>
          <span class="gap-priority-badge MEDIUM">${g.priority || 'MEDIUM'}</span>
        </div>
        <p style="font-size: 0.85rem; color: var(--text-muted); margin-bottom: 0.5rem;">${g.description}</p>
        <div style="font-size: 0.78rem; color: #a78bfa; display: flex; align-items: center; gap: 0.35rem;">
          <i class="fa-solid fa-hourglass-half"></i> Estimated learning time: <strong>${g.estimatedWeeks}</strong>
        </div>
      </div>
    `).join('');

    container.innerHTML = `
      <div style="margin-bottom: 1rem; background: rgba(255,255,255,0.03); padding: 0.85rem; border-radius: var(--radius-sm); border-left: 3px solid var(--warning);">
        <strong style="color: #fbbf24; font-size: 0.82rem; text-transform: uppercase;">Strategic Recommendation:</strong>
        <p style="font-size: 0.85rem; color: var(--text-muted); margin-top: 0.2rem;">${data.actionPlanSummary || ''}</p>
      </div>
      <div>${criticalItems}</div>
      <div style="margin-top: 1rem;">${niceToHaveItems}</div>
    `;
  },

  renderTimeline(data) {
    const container = document.getElementById('roadmap-timeline-container');
    if (!container) return;

    const phases = data.phases || [];
    container.innerHTML = phases.map((p, idx) => {
      const milestonesList = (p.milestones || []).map(m => `<li>${m}</li>`).join('');
      const resourcesList = (p.recommendedResources || []).join(' • ');

      return `
        <div class="timeline-step">
          <h4>${p.phase}</h4>
          <p style="font-size: 0.85rem; color: var(--primary); font-weight: 600;">Focus: ${p.focus}</p>
          
          <ul class="milestones-list">${milestonesList}</ul>

          <!-- Project Box -->
          <div class="roadmap-project-box">
            <strong style="display: block; font-size: 0.8rem; text-transform: uppercase; margin-bottom: 0.2rem;">
              <i class="fa-solid fa-hammer"></i> Portfolio Capstone Project:
            </strong>
            ${p.handsOnProject}
          </div>

          <!-- Resources -->
          <div style="font-size: 0.75rem; color: var(--text-sub); margin-top: 0.5rem;">
            <i class="fa-solid fa-book-open"></i> Key Resources: ${resourcesList}
          </div>
        </div>
      `;
    }).join('');
  }
};

document.addEventListener('DOMContentLoaded', () => RoadmapManager.init());
