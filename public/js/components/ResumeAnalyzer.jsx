const sampleResumes = {
  fullstack: `ALEX MORGAN
alex.morgan@email.dev | (555) 234-5678 | San Francisco, CA | github.com/alexm-dev | linkedin.com/in/alexmorgan

PROFESSIONAL SUMMARY
Senior Full Stack Engineer with 5+ years of production experience architecting web applications, decoupled microservices, and reactive user interfaces using React, Node.js, Express, PostgreSQL, and Supabase. Scaled high-throughput platforms to 150k monthly active users while maintaining 99.98% service uptime.

CORE TECHNICAL COMPETENCIES
• Frontend Stack: React 18/19, TypeScript, Next.js, Redux Toolkit, Tailwind CSS, HTML5, CSS3
• Backend & APIs: Node.js, Express, REST APIs, GraphQL, Microservices Architecture, WebSockets
• Database & Cloud: PostgreSQL, Supabase, Redis Caching, Docker, AWS (S3, ECS, Lambda), Git, CI/CD

PROFESSIONAL EXPERIENCE
Senior Full Stack Developer | FinTech Platform Solutions | 2022 - Present
• Engineered a real-time portfolio management dashboard using React, TypeScript, and Node.js with Supabase PostgreSQL.
• Configured Redis caching for high-frequency ledger requests, reducing median API latency by 42%.
• Implemented Row Level Security (RLS) policies and composite indices in Supabase, preventing data leakage across multi-tenant accounts.
• Containerized backend services with Docker and set up automated GitHub Actions deployment pipelines.

Software Engineer | CloudScale Systems | 2020 - 2022
• Developed 18 REST endpoints in Node.js and PostgreSQL supporting customer analytics.
• Built modular, accessible component libraries with React and modern CSS design systems.
• Participated in daily Agile/Scrum standups and mentored junior engineers on test coverage and code review standards.

EDUCATION & CERTIFICATIONS
• B.S. in Computer Science | University of California, Berkeley
• AWS Certified Solutions Architect – Associate (2023)`,

  aiml: `PRIYA SHARMA
priya.sharma@aiml.io | (555) 987-6543 | New York, NY | github.com/priyasharma-ai

PROFESSIONAL SUMMARY
Applied AI & Machine Learning Engineer specializing in Generative AI, Large Language Models (LLMs), RAG pipelines, and high-performance Python services. Hands-on experience integrating Anthropic Claude API, vector search (pgvector, Pinecone), and deploying scalable inference backends with FastAPI and Docker.

CORE TECHNICAL SKILLS
• AI Frameworks: PyTorch, LangChain, LlamaIndex, Scikit-learn, Hugging Face
• Generative AI: Claude API, Prompt Engineering, RAG Architecture, Token Cost Optimization, Evals
• Backend & Data: Python, FastAPI, Node.js, Docker, PostgreSQL, Supabase, Redis
• DevOps: Git, MLflow, Linux, GitHub Actions CI/CD`,

  cloud: `MARCUS VANCE
marcus.vance@cloudops.net | Seattle, WA | github.com/marcusvance-ops

PROFESSIONAL SUMMARY
DevOps & Cloud Platform Engineer with 5+ years building immutable cloud infrastructure, automating CI/CD pipelines, and maintaining 99.99% system reliability across AWS environments. Expert in Kubernetes, Docker, Terraform, and Linux observability.`
};

const ResumeAnalyzer = ({ resumeText, setResumeText, analysisData, setAnalysisData, onTabChange, refreshUsage, showToast }) => {
  const [loading, setLoading] = React.useState(false);
  const [dragOver, setDragOver] = React.useState(false);
  const fileInputRef = React.useRef(null);

  const handleLoadSample = (key) => {
    const text = sampleResumes[key];
    if (text) {
      setResumeText(text);
      showToast(`Loaded ${key.toUpperCase()} sample resume. Click 'Analyze Resume with AI'!`, 'info');
    }
  };

  const handleFileUpload = async (file) => {
    if (!file) return;

    if (file.type === 'application/pdf' || file.name.endsWith('.pdf')) {
      showToast('Extracting PDF text via client-side PDF.js...', 'info');
      try {
        if (!window.pdfjsLib) throw new Error('PDF.js library is loading');
        const arrayBuffer = await file.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
        let fullText = '';
        for (let i = 1; i <= pdf.numPages; i++) {
          const page = await pdf.getPage(i);
          const textContent = await page.getTextContent();
          fullText += textContent.items.map(item => item.str).join(' ') + '\n\n';
        }
        if (fullText.trim().length > 20) {
          setResumeText(fullText);
          showToast(`Extracted readable text from ${file.name}`, 'success');
        } else {
          showToast('Could not extract text. The PDF might be scanned or image-based.', 'warning');
        }
      } catch (err) {
        showToast('PDF extraction error: ' + err.message, 'danger');
      }
    } else {
      const reader = new FileReader();
      reader.onload = (e) => {
        setResumeText(e.target.result);
        showToast(`Loaded file: ${file.name}`, 'success');
      };
      reader.readAsText(file);
    }
  };

  const handleAnalyze = async () => {
    if (!resumeText || resumeText.trim().length < 30) {
      showToast('Please provide resume content with at least 30 characters.', 'warning');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/resume/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resumeText })
      });

      const json = await res.json();
      if (!res.ok) {
        if (json.isBudgetBlocked) {
          showToast('API Blocked: $5 Budget Cap reached! Switch to Claude Haiku or Sandbox Mode.', 'danger');
          refreshUsage();
          return;
        }
        throw new Error(json.error || 'Failed to analyze resume');
      }

      setAnalysisData(json.data);
      showToast('Resume ATS diagnostic complete & synced!', 'success');
      refreshUsage();
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      setLoading(false);
    }
  };

  // Compile extracted unique skills
  const allSkills = analysisData?.skillsCategorized
    ? [
        ...(analysisData.skillsCategorized.frontend || []),
        ...(analysisData.skillsCategorized.backend || []),
        ...(analysisData.skillsCategorized.databaseCloud || []),
        ...(analysisData.skillsCategorized.other || [])
      ]
    : [];

  return (
    <div className="grid-2">
      {/* Left Column: Upload & Input Card */}
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">
              <i className="fa-solid fa-file-arrow-up" style={{ color: 'var(--primary)' }}></i> Upload or Paste Resume
            </h2>
            <p className="card-subtitle">PDF.js extraction + ATS Keyword Diagnostic Engine</p>
          </div>
        </div>

        {/* Drag & Drop Zone */}
        <div 
          className={`upload-zone ${dragOver ? 'dragover' : ''}`}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            if (e.dataTransfer.files?.[0]) handleFileUpload(e.dataTransfer.files[0]);
          }}
          onClick={() => fileInputRef.current?.click()}
        >
          <i className="fa-solid fa-cloud-arrow-up upload-icon"></i>
          <h4 style={{ color: '#fff', marginBottom: '0.35rem' }}>Drag & drop your Resume PDF / Text</h4>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
            Instant client-side PDF extraction via PDF.js
          </p>
          <input 
            type="file" 
            ref={fileInputRef} 
            accept=".pdf,.txt" 
            style={{ display: 'none' }} 
            onChange={(e) => handleFileUpload(e.target.files?.[0])}
          />
          <button className="btn btn-primary btn-sm" type="button" onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }}>
            <i className="fa-solid fa-folder-open"></i> Browse Files
          </button>
        </div>

        {/* Pre-loaded Sample Resumes */}
        <div className="sample-pills">
          <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600 }}>Quick Samples:</span>
          <button className="sample-pill-btn" onClick={() => handleLoadSample('fullstack')}>
            🚀 Full Stack (React/Node/Supabase)
          </button>
          <button className="sample-pill-btn" onClick={() => handleLoadSample('aiml')}>
            🧠 AI & LLM Specialist
          </button>
          <button className="sample-pill-btn" onClick={() => handleLoadSample('cloud')}>
            ☁️ Cloud DevOps
          </button>
        </div>

        {/* Text Area */}
        <div style={{ marginTop: '1.25rem' }}>
          <label style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '0.4rem', display: 'block' }}>
            Resume Text Content:
          </label>
          <textarea 
            className="textarea-field" 
            rows="8" 
            value={resumeText} 
            onChange={(e) => setResumeText(e.target.value)}
            placeholder="Paste raw resume text here or load a sample above..."
          />
        </div>

        {/* Action Buttons */}
        <div style={{ marginTop: '1.25rem', display: 'flex', gap: '0.75rem' }}>
          <button className="btn btn-primary" style={{ flex: 1 }} onClick={handleAnalyze} disabled={loading}>
            {loading ? (
              <><i className="fa-solid fa-spinner fa-spin"></i> Analyzing with Claude...</>
            ) : (
              <><i className="fa-solid fa-wand-magic-sparkles"></i> Analyze Resume with AI</>
            )}
          </button>
          <button className="btn btn-outline" onClick={() => setResumeText('')}>Clear</button>
        </div>
      </div>

      {/* Right Column: Diagnostic Results Card */}
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">
              <i className="fa-solid fa-square-poll-vertical" style={{ color: 'var(--accent)' }}></i> ATS Diagnostic Report
            </h2>
            <p className="card-subtitle">
              {analysisData ? 'Scoring & Competencies Analyzed' : 'Waiting for resume submission...'}
            </p>
          </div>
        </div>

        {!analysisData ? (
          <div style={{ textAlign: 'center', padding: '3.5rem 1rem' }}>
            <i className="fa-solid fa-file-magnifying-glass" style={{ fontSize: '3rem', color: 'var(--text-sub)', marginBottom: '1rem' }}></i>
            <h3 style={{ color: 'var(--text-muted)', fontSize: '1.1rem' }}>No Resume Analyzed Yet</h3>
            <p style={{ fontSize: '0.88rem', color: 'var(--text-sub)', maxWidth: '360px', margin: '0.5rem auto 1.5rem' }}>
              Upload your resume or click one of the quick samples on the left, then hit "Analyze Resume with AI".
            </p>
            <button className="btn btn-outline btn-sm" onClick={() => handleLoadSample('fullstack')}>
              Load Demo Resume Now
            </button>
          </div>
        ) : (
          <div>
            {/* ATS Score Radial Box */}
            <div className="ats-score-box">
              <div className="score-circle">
                <span className="score-number">{analysisData.atsScore || 85}</span>
                <span className="score-out">Score</span>
              </div>
              <div>
                <h3 style={{ color: '#fff', fontFamily: 'var(--font-heading)', fontSize: '1.2rem' }}>
                  {analysisData.detectedTitle || 'Full Stack Engineer'}
                </h3>
                <p style={{ color: analysisData.atsScore >= 80 ? '#34d399' : '#fbbf24', fontWeight: 700, fontSize: '0.9rem', marginTop: '0.2rem' }}>
                  {analysisData.atsRating}
                </p>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.4rem', lineHeight: 1.5 }}>
                  {analysisData.summary}
                </p>
              </div>
            </div>

            {/* Extracted Skills */}
            <div style={{ marginTop: '1.5rem' }}>
              <h4 style={{ fontSize: '0.85rem', textTransform: 'uppercase', color: 'var(--text-muted)', letterSpacing: '0.05em', marginBottom: '0.6rem' }}>
                Extracted Competencies
              </h4>
              <div style={{ display: 'flex', flexWrap: 'wrap' }}>
                {allSkills.map((s, idx) => (
                  <span key={idx} className={`skill-tag ${idx < 5 ? 'highlight' : ''}`}>{s}</span>
                ))}
              </div>
            </div>

            {/* Strengths & Improvements */}
            <div className="grid-2" style={{ marginTop: '1.5rem', gap: '1rem' }}>
              <div style={{ background: 'rgba(16, 185, 129, 0.05)', border: '1px solid rgba(16, 185, 129, 0.2)', borderRadius: 'var(--radius-md)', padding: '1.2rem' }}>
                <h4 style={{ color: '#34d399', fontSize: '0.92rem', marginBottom: '0.6rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <i className="fa-solid fa-circle-check"></i> Key Strengths
                </h4>
                <ul className="analysis-list">
                  {(analysisData.strengths || []).map((str, i) => (
                    <li key={i}>{str}</li>
                  ))}
                </ul>
              </div>

              <div style={{ background: 'rgba(245, 158, 11, 0.05)', border: '1px solid rgba(245, 158, 11, 0.2)', borderRadius: 'var(--radius-md)', padding: '1.2rem' }}>
                <h4 style={{ color: '#fbbf24', fontSize: '0.92rem', marginBottom: '0.6rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <i className="fa-solid fa-bolt"></i> High-Priority Improvements
                </h4>
                <ul className="analysis-list warnings">
                  {(analysisData.improvements || []).map((imp, i) => (
                    <li key={i}>{imp}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Next Steps Buttons */}
            <div style={{ marginTop: '1.5rem', display: 'flex', gap: '0.75rem' }}>
              <button className="btn btn-accent btn-sm" onClick={() => onTabChange('tab-matcher')}>
                <i className="fa-solid fa-arrow-right"></i> Match Against Active Jobs
              </button>
              <button className="btn btn-outline btn-sm" onClick={() => onTabChange('tab-chat')}>
                <i className="fa-solid fa-comment-dots"></i> Ask AI Assistant to Rewrite Bullets
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
