/**
 * CareerPilot AI - Resume Intelligence & ATS Scoring (resume.js)
 * High-speed PDF Parsing, ATS Diagnostic Engine & Categorization
 */

const sampleResumes = {
  fullstack: `ALEX MORGAN
alex.morgan@email.dev | (555) 234-5678 | San Francisco, CA | github.com/alexm-dev | linkedin.com/in/alexmorgan

PROFESSIONAL SUMMARY
Results-driven Full Stack Software Engineer with 4+ years of experience designing, developing, and deploying resilient web applications. Proven track record in TypeScript, React, Node.js, Express, and PostgreSQL. Spearheaded microservice migration reducing API latency by 35% and scaled platforms to 150k monthly active users.

CORE TECHNICAL SKILLS
• Languages: JavaScript (ES6+), TypeScript, Python, SQL, HTML5, CSS3
• Frontend: React, Next.js, Redux Toolkit, Tailwind CSS, Responsive Web Design
• Backend & APIs: Node.js, Express, REST APIs, GraphQL, Microservices Architecture
• Databases & Cloud: PostgreSQL, MongoDB, Redis, Docker, AWS (S3, ECS, Lambda), Git, CI/CD

PROFESSIONAL EXPERIENCE
Senior Full Stack Developer | FinFlow Technologies | 2022 - Present
• Architected dynamic transaction processing dashboard using React, TypeScript, and Node.js microservices.
• Integrated Redis caching for hot accounts, slashing database query load by 45% during peak hours.
• Containerized backend applications using Docker and set up automated GitHub Actions CI/CD pipelines.
• Mentored 4 junior engineers on clean architecture, unit testing, and code review standards.

Software Engineer | CloudSphere Solutions | 2020 - 2022
• Developed RESTful endpoints in Node.js and PostgreSQL supporting real-time data analytics.
• Built customer-facing responsive UI components with React and modern CSS design systems.
• Collaborated in cross-functional Agile/Scrum sprints delivering 14 major feature releases on schedule.

EDUCATION & CERTIFICATIONS
• B.S. in Computer Science | University of California, Berkeley
• AWS Certified Solutions Architect – Associate (2023)`,

  aiml: `PRIYA SHARMA
priya.sharma@aiml.io | (555) 987-6543 | New York, NY | github.com/priyasharma-ai | huggingface.co/priyasharma

PROFESSIONAL SUMMARY
Machine Learning & Applied AI Engineer specializing in Generative AI, Large Language Models (LLMs), RAG pipelines, and high-performance Python services. Hands-on experience fine-tuning transformer models, implementing vector search (Pinecone, ChromaDB), and deploying scalable inference backends with FastAPI and Docker.

CORE TECHNICAL SKILLS
• AI & ML Frameworks: PyTorch, Hugging Face Transformers, LangChain, LlamaIndex, Scikit-learn
• Generative AI: Claude API, OpenAI API, Prompt Engineering, RAG Architecture, Fine-Tuning, Evals
• Backend & Infrastructure: Python, FastAPI, Docker, PostgreSQL, Vector DBs, Redis, AWS SageMaker
• Tooling: Git, MLflow, Weights & Biases, Linux, CI/CD Pipelines

PROFESSIONAL EXPERIENCE
AI Solutions Engineer | CogniWave Systems | 2022 - Present
• Designed an enterprise RAG knowledge assistant using LangChain, Claude API, and pgvector, serving 25k daily queries with 94% retrieval accuracy.
• Engineered token cost optimization middleware and caching layers, cutting monthly LLM API expenditures by 42%.
• Built automated prompt evaluation pipelines testing latency, hallucination rates, and semantic relevance.

Machine Learning Engineer | DataCore Labs | 2021 - 2022
• Trained and deployed computer vision and NLP models on AWS SageMaker with Docker containerization.
• Implemented feature extraction pipelines in Python processing 4TB of unstructured text datasets.

EDUCATION
• M.S. in Artificial Intelligence | Carnegie Mellon University`,

  cloud: `MARCUS VANCE
marcus.vance@cloudops.net | Seattle, WA | github.com/marcusvance-ops

PROFESSIONAL SUMMARY
DevOps & Cloud Platform Engineer with 5+ years building immutable cloud infrastructure, automating CI/CD pipelines, and maintaining 99.99% system reliability across multi-region AWS environments. Expert in Kubernetes, Docker, Terraform, and Linux observability.

CORE TECHNICAL SKILLS
• Cloud & Orchestration: AWS, Kubernetes (EKS), Docker, Terraform, Helm
• CI/CD & Automation: GitHub Actions, Jenkins, ArgoCD, Bash, Python
• Monitoring & Observability: Prometheus, Grafana, Datadog, ELK Stack
• Systems & Security: Linux Administration, IAM, Networking (VPC, DNS, TLS)`
};

const ResumeManager = {
  currentText: '',
  analysisData: null,

  init() {
    this.bindEvents();
    // Default load Full Stack sample so user can immediately experiment
    this.loadSample('fullstack');
  },

  bindEvents() {
    const fileInput = document.getElementById('resume-file-input');
    const dropZone = document.getElementById('drop-zone');
    const btnBrowse = document.getElementById('btn-browse-file');
    const btnAnalyze = document.getElementById('btn-analyze-resume');
    const btnClear = document.getElementById('btn-clear-resume');
    const btnQuickSample = document.getElementById('btn-quick-sample-load');
    const textInput = document.getElementById('resume-text-input');

    // Sample buttons
    document.querySelectorAll('.sample-pill-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const sampleKey = e.target.getAttribute('data-sample');
        this.loadSample(sampleKey);
      });
    });

    btnBrowse?.addEventListener('click', () => fileInput?.click());
    btnQuickSample?.addEventListener('click', () => this.loadSample('fullstack'));

    // File input change
    fileInput?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (file) this.handleFile(file);
    });

    // Drag and drop
    dropZone?.addEventListener('dragover', (e) => {
      e.preventDefault();
      dropZone.classList.add('dragover');
    });

    dropZone?.addEventListener('dragleave', () => dropZone.classList.remove('dragover'));

    dropZone?.addEventListener('drop', (e) => {
      e.preventDefault();
      dropZone.classList.remove('dragover');
      const file = e.dataTransfer?.files?.[0];
      if (file) this.handleFile(file);
    });

    // Clear
    btnClear?.addEventListener('click', () => {
      if (textInput) textInput.value = '';
      this.currentText = '';
      window.careerPilotResumeText = '';
      showToast('Resume cleared', 'info');
    });

    // Analyze button
    btnAnalyze?.addEventListener('click', () => this.analyzeResume());

    // Contextual buttons inside results
    document.getElementById('btn-go-match-jobs')?.addEventListener('click', () => {
      document.querySelector('[data-tab="tab-matcher"]')?.click();
      if (window.JobMatcherManager) window.JobMatcherManager.runJobMatch();
    });

    document.getElementById('btn-ask-ai-resume')?.addEventListener('click', () => {
      document.querySelector('[data-tab="tab-chat"]')?.click();
      const chatInput = document.getElementById('chat-input-text');
      if (chatInput) {
        chatInput.value = 'Review my resume strengths and rewrite my bullet points using the Google X-Y-Z formula for maximum impact.';
        chatInput.focus();
      }
    });
  },

  loadSample(key) {
    const text = sampleResumes[key];
    if (text) {
      const textInput = document.getElementById('resume-text-input');
      if (textInput) textInput.value = text;
      this.currentText = text;
      window.careerPilotResumeText = text;
      showToast(`Loaded ${key.toUpperCase()} sample resume. Click 'Analyze Resume with AI'!`, 'info');
    }
  },

  async handleFile(file) {
    if (file.type === 'application/pdf' || file.name.endsWith('.pdf')) {
      showToast('Extracting text from PDF via PDF.js...', 'info');
      try {
        const text = await this.extractTextFromPdf(file);
        if (text && text.trim().length > 20) {
          const textInput = document.getElementById('resume-text-input');
          if (textInput) textInput.value = text;
          this.currentText = text;
          window.careerPilotResumeText = text;
          showToast(`Successfully extracted text from ${file.name}`, 'success');
        } else {
          showToast('Could not extract readable text from PDF. It may be scanned or image-only.', 'warning');
        }
      } catch (err) {
        showToast('PDF parsing error: ' + err.message, 'danger');
      }
    } else {
      // Plain text or markdown
      const reader = new FileReader();
      reader.onload = (e) => {
        const content = e.target?.result;
        const textInput = document.getElementById('resume-text-input');
        if (textInput) textInput.value = content;
        this.currentText = content;
        window.careerPilotResumeText = content;
        showToast(`Loaded file: ${file.name}`, 'success');
      };
      reader.readAsText(file);
    }
  },

  async extractTextFromPdf(file) {
    if (!window.pdfjsLib) {
      throw new Error('PDF.js library is not loaded');
    }
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    let fullText = '';
    
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      const pageText = textContent.items.map(item => item.str).join(' ');
      fullText += pageText + '\n\n';
    }
    return fullText;
  },

  async analyzeResume() {
    const textInput = document.getElementById('resume-text-input');
    const resumeText = textInput ? textInput.value.trim() : '';

    if (!resumeText || resumeText.length < 30) {
      showToast('Please upload or paste resume content with at least 30 characters.', 'warning');
      return;
    }

    this.currentText = resumeText;
    window.careerPilotResumeText = resumeText;

    const btnAnalyze = document.getElementById('btn-analyze-resume');
    const subLabel = document.getElementById('analysis-status-sub');
    if (btnAnalyze) {
      btnAnalyze.disabled = true;
      btnAnalyze.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Analyzing with AI...';
    }
    if (subLabel) subLabel.textContent = 'Contacting AI Provider & Calculating ATS Metrics...';

    try {
      const res = await fetch('/api/resume/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resumeText })
      });

      const responseJson = await res.json();

      if (!res.ok) {
        if (responseJson.isBudgetBlocked) {
          showToast('API Blocked: $5 Budget Reached! Please switch to Local AI (Ollama).', 'danger');
          ProviderManager.fetchUsage();
          return;
        }
        throw new Error(responseJson.error || 'Failed to analyze resume');
      }

      this.analysisData = responseJson.data;
      this.renderAnalysis(this.analysisData);
      showToast('Resume ATS diagnostic complete!', 'success');

      // Refresh telemetry
      if (window.ProviderManager) window.ProviderManager.fetchUsage();
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      if (btnAnalyze) {
        btnAnalyze.disabled = false;
        btnAnalyze.innerHTML = '<i class="fa-solid fa-wand-magic-sparkles"></i> <span>Analyze Resume with AI</span>';
      }
      if (subLabel) subLabel.textContent = 'Analysis Complete';
    }
  },

  renderAnalysis(data) {
    const placeholder = document.getElementById('resume-placeholder-state');
    const content = document.getElementById('resume-analysis-content');
    if (placeholder) placeholder.style.display = 'none';
    if (content) content.style.display = 'block';

    // ATS Score
    const scoreNum = document.getElementById('ats-score-num');
    const ratingBadge = document.getElementById('ats-rating-badge');
    const detectedRole = document.getElementById('candidate-detected-role');
    const summaryText = document.getElementById('candidate-summary-text');

    if (scoreNum) this.animateScore(scoreNum, data.atsScore || 85);
    if (ratingBadge) {
      ratingBadge.textContent = data.atsRating || 'Strong ATS Match';
      ratingBadge.style.color = (data.atsScore >= 80) ? '#34d399' : ((data.atsScore >= 65) ? '#fbbf24' : '#f87171');
    }
    if (detectedRole) detectedRole.textContent = data.detectedTitle || 'Software Engineer';
    if (summaryText) summaryText.textContent = data.summary || '';

    // Skills pills
    const skillsContainer = document.getElementById('skills-pills-container');
    if (skillsContainer) {
      const allSkills = [
        ...(data.skillsCategorized?.frontend || []),
        ...(data.skillsCategorized?.backend || []),
        ...(data.skillsCategorized?.databaseCloud || []),
        ...(data.skillsCategorized?.other || [])
      ];

      const uniqueSkills = [...new Set(allSkills)];
      if (uniqueSkills.length === 0) {
        skillsContainer.innerHTML = '<span class="skill-tag">JavaScript</span><span class="skill-tag">React</span><span class="skill-tag">Node.js</span><span class="skill-tag">Git</span>';
      } else {
        skillsContainer.innerHTML = uniqueSkills.map((s, idx) => `
          <span class="skill-tag ${idx < 5 ? 'highlight' : ''}">${s}</span>
        `).join('');
      }
    }

    // Strengths
    const strengthsList = document.getElementById('strengths-list');
    if (strengthsList && data.strengths) {
      strengthsList.innerHTML = data.strengths.map(s => `<li>${s}</li>`).join('');
    }

    // Improvements
    const improvementsList = document.getElementById('improvements-list');
    if (improvementsList && data.improvements) {
      improvementsList.innerHTML = data.improvements.map(i => `<li>${i}</li>`).join('');
    }
  },

  animateScore(element, targetScore) {
    let current = 0;
    const duration = 1000;
    const stepTime = 20;
    const increment = targetScore / (duration / stepTime);

    const timer = setInterval(() => {
      current += increment;
      if (current >= targetScore) {
        element.textContent = targetScore;
        clearInterval(timer);
      } else {
        element.textContent = Math.floor(current);
      }
    }, stepTime);
  }
};

document.addEventListener('DOMContentLoaded', () => ResumeManager.init());
