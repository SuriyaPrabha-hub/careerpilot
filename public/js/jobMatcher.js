/**
 * CareerPilot AI - Multi-Job Matcher & Ranking Engine (jobMatcher.js)
 * Compares candidate profile against target job roles, calculates match %,
 * and pinpoints missing critical keywords.
 */

const JobMatcherManager = {
  matches: [],

  init() {
    this.bindEvents();
  },

  bindEvents() {
    document.getElementById('btn-run-job-match')?.addEventListener('click', () => this.runJobMatch());
  },

  async runJobMatch() {
    const resumeText = window.careerPilotResumeText || document.getElementById('resume-text-input')?.value || '';
    if (!resumeText || resumeText.length < 30) {
      showToast('Please upload or paste a resume in the "Resume Intelligence" tab first!', 'warning');
      document.querySelector('[data-tab="tab-resume"]')?.click();
      return;
    }

    const btn = document.getElementById('btn-run-job-match');
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Calculating Job Fits...';
    }

    try {
      const res = await fetch('/api/jobs/match', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resumeText })
      });

      const json = await res.json();
      if (!res.ok) {
        if (json.isBudgetBlocked) {
          showToast('Request Blocked: $5 Budget Cap Reached! Switch to Local AI.', 'danger');
          if (window.ProviderManager) window.ProviderManager.fetchUsage();
          return;
        }
        throw new Error(json.error || 'Failed to match jobs');
      }

      this.matches = json.data;
      this.renderMatches(this.matches);
      showToast('Job fit rankings generated!', 'success');

      if (window.ProviderManager) window.ProviderManager.fetchUsage();
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = '<i class="fa-solid fa-rotate"></i> Re-Calculate Match Rankings';
      }
    }
  },

  renderMatches(matches) {
    const container = document.getElementById('job-matches-grid');
    if (!container) return;

    if (!matches || matches.length === 0) {
      container.innerHTML = `
        <div class="card" style="text-align: center; padding: 3rem;">
          <i class="fa-solid fa-briefcase" style="font-size: 2.5rem; color: var(--text-sub); margin-bottom: 1rem;"></i>
          <h3 style="color: var(--text-muted);">No Job Matches Yet</h3>
          <p style="font-size: 0.88rem; color: var(--text-sub); margin: 0.5rem 0 1.5rem;">
            Click "Re-Calculate Match Rankings" to evaluate your resume against top tech jobs.
          </p>
        </div>
      `;
      return;
    }

    container.innerHTML = matches.map((job, idx) => {
      let badgeClass = '';
      if (job.matchPercentage >= 80) badgeClass = '';
      else if (job.matchPercentage >= 65) badgeClass = 'moderate';
      else badgeClass = 'low';

      const matchedHtml = (job.matchedSkills || []).map(s => `<span class="matched-pill">✓ ${s}</span>`).join('');
      const missingHtml = (job.missingSkills || []).map(s => `<span class="missing-pill">✕ ${s}</span>`).join('');

      return `
        <div class="job-card">
          <div class="job-header">
            <div class="job-title-grp">
              <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.3rem;">
                <span style="font-size: 0.75rem; background: rgba(255,255,255,0.06); padding: 0.15rem 0.5rem; border-radius: 4px; color: var(--text-muted); font-family: var(--font-mono);">
                  Rank #${idx + 1}
                </span>
                <span style="font-size: 0.8rem; color: var(--primary); font-weight: 600;">${job.salary || 'Competitive'}</span>
              </div>
              <h3>${job.title}</h3>
              <div class="job-company">
                <i class="fa-solid fa-building" style="margin-right: 0.3rem;"></i> ${job.company} • 
                <i class="fa-solid fa-location-dot" style="margin-left: 0.3rem; margin-right: 0.2rem;"></i> ${job.location}
              </div>
            </div>

            <!-- Score Badge -->
            <div class="match-percentage-badge ${badgeClass}">
              <span>${job.matchPercentage}%</span>
              <span class="match-label">${job.fitBadge}</span>
            </div>
          </div>

          <!-- Skills Split -->
          <div class="skill-split">
            <div style="margin-bottom: 0.5rem;">
              <strong style="color: #34d399; font-size: 0.82rem; text-transform: uppercase;">Matched Skills:</strong>
              <div style="margin-top: 0.2rem;">${matchedHtml || '<span style="color: var(--text-sub); font-size: 0.8rem;">None detected</span>'}</div>
            </div>

            <div>
              <strong style="color: #f87171; font-size: 0.82rem; text-transform: uppercase;">Missing ATS Keywords:</strong>
              <div style="margin-top: 0.2rem;">${missingHtml || '<span style="color: #34d399; font-size: 0.8rem;">All core requirements matched!</span>'}</div>
            </div>
          </div>

          <!-- Tailoring Advice -->
          <div class="tailoring-box">
            <strong style="color: #fff; display: block; margin-bottom: 0.2rem;">
              <i class="fa-solid fa-lightbulb" style="color: #fbbf24;"></i> AI Tailoring Strategy:
            </strong>
            ${job.tailoringRecommendation}
          </div>

          <!-- Action Buttons -->
          <div style="margin-top: 1rem; display: flex; gap: 0.75rem; justify-content: flex-end;">
            <button class="btn btn-outline btn-sm btn-prep-job-interview" data-role="${job.title}">
              <i class="fa-solid fa-microphone"></i> Prep Interview for this Role
            </button>
            <button class="btn btn-primary btn-sm btn-generate-job-roadmap" data-role="${job.title}">
              <i class="fa-solid fa-road"></i> Build Skill Roadmap
            </button>
          </div>
        </div>
      `;
    }).join('');

    // Attach dynamic click handlers
    document.querySelectorAll('.btn-prep-job-interview').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const role = e.currentTarget.getAttribute('data-role');
        document.querySelector('[data-tab="tab-interview"]')?.click();
        if (window.InterviewManager) window.InterviewManager.generateQuestions(role);
      });
    });

    document.querySelectorAll('.btn-generate-job-roadmap').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const role = e.currentTarget.getAttribute('data-role');
        const select = document.getElementById('roadmap-target-role');
        if (select) {
          select.value = role;
          if (!select.value) {
            const opt = document.createElement('option');
            opt.value = role;
            opt.textContent = role;
            select.appendChild(opt);
            select.value = role;
          }
        }
        document.querySelector('[data-tab="tab-roadmap"]')?.click();
        if (window.RoadmapManager) window.RoadmapManager.runRoadmapAnalysis(role);
      });
    });
  }
};

document.addEventListener('DOMContentLoaded', () => JobMatcherManager.init());
