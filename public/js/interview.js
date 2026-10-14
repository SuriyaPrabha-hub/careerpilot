/**
 * CareerPilot AI - Interview Preparation & Answer Evaluator (interview.js)
 * Generates tailored interview questions across Technical, System Design, and STAR formats,
 * with real-time AI evaluation of candidate practice answers.
 */

const InterviewManager = {
  questionsData: null,

  init() {
    this.bindEvents();
    // Default load questions
    this.generateQuestions('Senior Full Stack Engineer');
  },

  bindEvents() {
    document.getElementById('btn-generate-interview-q')?.addEventListener('click', () => {
      this.generateQuestions();
    });
  },

  async generateQuestions(targetRole = 'Senior Full Stack Engineer') {
    const resumeText = window.careerPilotResumeText || document.getElementById('resume-text-input')?.value || '';
    const btn = document.getElementById('btn-generate-interview-q');
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Generating tailored questions...';
    }

    try {
      const res = await fetch('/api/interview/prep', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resumeText, targetRole })
      });

      const json = await res.json();
      if (!res.ok) {
        if (json.isBudgetBlocked) {
          showToast('Blocked: $5 Limit Reached! Switch to Local AI.', 'danger');
          if (window.ProviderManager) window.ProviderManager.fetchUsage();
          return;
        }
        throw new Error(json.error || 'Failed to generate interview prep');
      }

      this.questionsData = json.data;
      this.renderQuestions(this.questionsData);
      showToast('Tailored interview questions ready!', 'success');

      if (window.ProviderManager) window.ProviderManager.fetchUsage();
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = '<i class="fa-solid fa-arrows-rotate"></i> Generate Fresh Questions';
      }
    }
  },

  renderQuestions(data) {
    const container = document.getElementById('interview-questions-list');
    if (!container) return;

    const categories = data.categories || [];
    if (categories.length === 0) {
      container.innerHTML = '<p style="color: var(--text-muted); text-align: center; padding: 2rem;">No questions generated.</p>';
      return;
    }

    let html = '';
    categories.forEach((cat, catIdx) => {
      html += `
        <div style="margin-bottom: 2rem;">
          <div style="display: flex; align-items: center; gap: 0.6rem; margin-bottom: 1rem;">
            <div style="width: 32px; height: 32px; border-radius: var(--radius-sm); background: rgba(6, 182, 212, 0.15); display: flex; align-items: center; justify-content: center; color: var(--primary);">
              <i class="fa-solid fa-${cat.icon || 'circle-question'}"></i>
            </div>
            <h3 style="color: #fff; font-family: var(--font-heading); font-size: 1.15rem;">${cat.type}</h3>
          </div>
      `;

      (cat.questions || []).forEach((q, qIdx) => {
        const qId = `q_${catIdx}_${qIdx}`;
        const pointersList = (q.keyPointers || []).map(p => `<li>${p}</li>`).join('');

        html += `
          <div class="interview-card" id="card-${qId}">
            <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 1rem;">
              <h4 class="interview-q-title">Q: ${q.question}</h4>
              <span class="skill-tag" style="background: rgba(139, 92, 246, 0.15); border-color: rgba(139, 92, 246, 0.3); color: #c4b5fd; font-weight: 700;">
                ${q.difficulty}
              </span>
            </div>

            <!-- Expandable Model Answer & Pointers -->
            <div style="margin: 0.75rem 0;">
              <button class="btn btn-outline btn-sm btn-toggle-answer" data-target="model-${qId}">
                <i class="fa-solid fa-eye"></i> View Model Answer & Tips
              </button>
            </div>

            <div id="model-${qId}" style="display: none; background: rgba(255,255,255,0.02); border-left: 3px solid var(--accent); padding: 1rem; border-radius: 0 var(--radius-sm) var(--radius-sm) 0; margin-top: 0.75rem;">
              <strong style="color: #c4b5fd; font-size: 0.82rem; text-transform: uppercase;">Key Pointers to Cover:</strong>
              <ul style="padding-left: 1.2rem; font-size: 0.85rem; color: var(--text-muted); margin: 0.35rem 0 0.85rem;">${pointersList}</ul>

              <strong style="color: #34d399; font-size: 0.82rem; text-transform: uppercase;">Sample Model Answer:</strong>
              <p style="font-size: 0.88rem; color: var(--text-main); margin-top: 0.3rem; line-height: 1.6;">${q.modelAnswer}</p>
            </div>

            <!-- Practice Your Answer Section -->
            <div class="practice-box">
              <label style="font-size: 0.82rem; font-weight: 700; color: var(--text-muted); display: flex; align-items: center; gap: 0.4rem; margin-bottom: 0.4rem;">
                <i class="fa-solid fa-pen-to-square" style="color: var(--primary);"></i> Practice Your Response:
              </label>
              <textarea class="textarea-field input-practice-ans" rows="3" placeholder="Type how you would answer this interview question..."></textarea>
              
              <div style="margin-top: 0.75rem; display: flex; justify-content: flex-end;">
                <button class="btn btn-primary btn-sm btn-eval-answer" data-qid="${qId}" data-qtext="${encodeURIComponent(q.question)}">
                  <i class="fa-solid fa-chart-simple"></i> Evaluate & Grade My Answer
                </button>
              </div>

              <!-- Output Container for AI evaluation -->
              <div id="eval-result-${qId}" class="evaluation-result" style="display: none;"></div>
            </div>
          </div>
        `;
      });

      html += `</div>`;
    });

    container.innerHTML = html;

    // Attach Toggle Answer Handlers
    document.querySelectorAll('.btn-toggle-answer').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const targetId = e.currentTarget.getAttribute('data-target');
        const box = document.getElementById(targetId);
        if (box) {
          const isHidden = box.style.display === 'none';
          box.style.display = isHidden ? 'block' : 'none';
          e.currentTarget.innerHTML = isHidden 
            ? '<i class="fa-solid fa-eye-slash"></i> Hide Model Answer' 
            : '<i class="fa-solid fa-eye"></i> View Model Answer & Tips';
        }
      });
    });

    // Attach Evaluate Handlers
    document.querySelectorAll('.btn-eval-answer').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const qId = e.currentTarget.getAttribute('data-qid');
        const questionText = decodeURIComponent(e.currentTarget.getAttribute('data-qtext'));
        const card = document.getElementById(`card-${qId}`);
        const textarea = card?.querySelector('.input-practice-ans');
        const answer = textarea ? textarea.value.trim() : '';

        if (!answer || answer.length < 15) {
          showToast('Please type a more comprehensive answer (at least 15 characters) before evaluating.', 'warning');
          return;
        }

        this.evaluateCandidateAnswer(qId, questionText, answer, e.currentTarget);
      });
    });
  },

  async evaluateCandidateAnswer(qId, question, answer, btnElement) {
    const originalHtml = btnElement.innerHTML;
    btnElement.disabled = true;
    btnElement.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Grading...';

    const resultBox = document.getElementById(`eval-result-${qId}`);

    try {
      const res = await fetch('/api/interview/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question, answer })
      });

      const json = await res.json();
      if (!res.ok) {
        if (json.isBudgetBlocked) {
          showToast('API Blocked: $5 Limit Reached! Switch to Local AI.', 'danger');
          if (window.ProviderManager) window.ProviderManager.fetchUsage();
          return;
        }
        throw new Error(json.error || 'Evaluation failed');
      }

      const evalData = json.data;
      if (resultBox) {
        resultBox.style.display = 'block';
        const score = evalData.scoreOutOf10 || 7;
        const scoreColor = score >= 8 ? '#34d399' : (score >= 6 ? '#fbbf24' : '#f87171');

        resultBox.innerHTML = `
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.75rem;">
            <div style="display: flex; align-items: center; gap: 0.6rem;">
              <span style="font-size: 1.5rem; font-weight: 800; color: ${scoreColor}; font-family: var(--font-heading);">${score}/10</span>
              <span style="font-weight: 700; color: #fff;">${evalData.verdict}</span>
            </div>
            <span style="font-size: 0.75rem; color: var(--primary); font-family: var(--font-mono);">AI Bar Raiser Feedback</span>
          </div>

          <div style="font-size: 0.85rem; margin-bottom: 0.5rem;">
            <strong style="color: #34d399;">Strengths:</strong>
            <ul style="padding-left: 1.2rem; color: var(--text-muted); margin: 0.2rem 0 0.5rem;">
              ${(evalData.strengths || []).map(s => `<li>${s}</li>`).join('')}
            </ul>
          </div>

          <div style="font-size: 0.85rem; margin-bottom: 0.75rem;">
            <strong style="color: #fbbf24;">Areas to Tighten:</strong>
            <ul style="padding-left: 1.2rem; color: var(--text-muted); margin: 0.2rem 0 0.5rem;">
              ${(evalData.areasToImprove || []).map(i => `<li>${i}</li>`).join('')}
            </ul>
          </div>

          <div style="background: rgba(15,23,42,0.8); border: 1px solid rgba(255,255,255,0.08); padding: 0.85rem; border-radius: var(--radius-sm); font-size: 0.85rem;">
            <strong style="color: var(--primary); display: block; margin-bottom: 0.3rem;">
              <i class="fa-solid fa-wand-magic-sparkles"></i> AI Refined Answer Draft:
            </strong>
            <p style="color: #e2e8f0; line-height: 1.5;">${evalData.enhancedAnswerDraft}</p>
          </div>
        `;
      }

      showToast(`Answer evaluated! Score: ${evalData.scoreOutOf10}/10`, 'success');
      if (window.ProviderManager) window.ProviderManager.fetchUsage();
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      btnElement.disabled = false;
      btnElement.innerHTML = originalHtml;
    }
  }
};

document.addEventListener('DOMContentLoaded', () => InterviewManager.init());
