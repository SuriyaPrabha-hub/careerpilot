import React, { useState, useRef } from 'react';
import { 
  UploadCloud, 
  FileText, 
  Sparkles, 
  CheckCircle2, 
  AlertCircle, 
  RotateCcw, 
  ArrowRight, 
  MessageSquare,
  Award,
  Layers
} from 'lucide-react';

export const ResumeAnalyzer = ({ resumeText, setResumeText, analysisData, setAnalysisData, onTabChange, refreshUsage, showToast }) => {
  const [loading, setLoading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef(null);

  const handleFileUpload = async (file) => {
    if (!file) return;

    if (file.type === 'application/pdf' || file.name.endsWith('.pdf')) {
      showToast('Extracting text from PDF via PDF.js...', 'info');
      try {
        if (!window.pdfjsLib) throw new Error('PDF.js library is loading');
        const arrayBuffer = await file.arrayBuffer();
        const pdf = await window.pdfjsLib.getDocument({ data: arrayBuffer }).promise;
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
          showToast('Could not extract readable text from PDF. It may be scanned or image-based.', 'warning');
        }
      } catch (err) {
        showToast('PDF extraction error: ' + err.message, 'danger');
      }
    } else {
      const reader = new FileReader();
      reader.onload = (e) => {
        setResumeText(e.target?.result);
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
      showToast('Resume ATS diagnostic complete & synced to Supabase!', 'success');
      refreshUsage();
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      setLoading(false);
    }
  };

  const allSkills = analysisData?.skillsCategorized
    ? [
        ...(analysisData.skillsCategorized.frontend || []),
        ...(analysisData.skillsCategorized.backend || []),
        ...(analysisData.skillsCategorized.databaseCloud || []),
        ...(analysisData.skillsCategorized.other || [])
      ]
    : [];

  return (
    <div>
      <div className="page-header">
        <div className="page-title-grp">
          <h1>Resume Intelligence & ATS Diagnostic Engine</h1>
          <p>Extract core competencies, evaluate formatting, and optimize keyword density for top engineering roles.</p>
        </div>
      </div>

      <div className="grid-2">
        {/* Left Column: Input Card */}
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">
                <UploadCloud size={20} color="var(--accent-blue-violet)" />
                Upload or Paste Resume
              </h2>
              <p className="card-subtitle">Supports PDF, DOCX text, and plain text formats</p>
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
            <UploadCloud size={36} className="upload-icon" />
            <h4 style={{ color: 'var(--navy-900)', marginBottom: '0.35rem', fontWeight: 700 }}>
              Drag & drop your Resume PDF / Text
            </h4>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
              Instant client-side PDF text extraction via PDF.js
            </p>
            <input 
              type="file" 
              ref={fileInputRef} 
              accept=".pdf,.txt" 
              style={{ display: 'none' }} 
              onChange={(e) => handleFileUpload(e.target.files?.[0])}
            />
            <button className="btn btn-primary btn-sm" type="button" onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }}>
              Browse File from Computer
            </button>
          </div>

          {/* Resume Text Input */}
          <div style={{ marginTop: '1.25rem' }}>
            <label style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '0.4rem', display: 'block' }}>
              Resume Raw Content:
            </label>
            <textarea 
              className="textarea-field" 
              rows="8" 
              value={resumeText} 
              onChange={(e) => setResumeText(e.target.value)}
              placeholder="Paste raw resume text here, or drag & drop / browse your resume file above..."
            />
          </div>

          <div style={{ marginTop: '1.25rem', display: 'flex', gap: '0.75rem' }}>
            <button className="btn btn-primary" style={{ flex: 1 }} onClick={handleAnalyze} disabled={loading}>
              {loading ? (
                <><RotateCcw size={16} className="fa-spin" /> Analyzing with Claude API...</>
              ) : (
                <><Sparkles size={16} /> Analyze Resume with AI</>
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
                <Award size={20} color="var(--accent-violet)" />
                ATS Diagnostic Report
              </h2>
              <p className="card-subtitle">
                {analysisData ? 'Scoring & Competencies Analyzed' : 'Waiting for resume submission...'}
              </p>
            </div>
          </div>

          {!analysisData ? (
            <div style={{ textAlign: 'center', padding: '3.5rem 1rem' }}>
              <FileText size={48} color="var(--border-hover)" style={{ margin: '0 auto 1rem' }} />
              <h3 style={{ color: 'var(--text-muted)', fontSize: '1.1rem' }}>No Resume Analyzed Yet</h3>
              <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', maxWidth: '360px', margin: '0.5rem auto 1.5rem' }}>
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
                  <span className="score-number">{analysisData.atsScore || 88}</span>
                  <span className="score-out">Score</span>
                </div>
                <div>
                  <h3 style={{ color: 'var(--navy-900)', fontFamily: 'var(--font-heading)', fontSize: '1.2rem', fontWeight: 800 }}>
                    {analysisData.detectedTitle || 'Full Stack Engineer'}
                  </h3>
                  <p style={{ color: analysisData.atsScore >= 80 ? 'var(--emerald-500)' : 'var(--amber-500)', fontWeight: 700, fontSize: '0.88rem', marginTop: '0.2rem' }}>
                    {analysisData.atsRating}
                  </p>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.4rem', lineHeight: 1.5 }}>
                    {analysisData.summary}
                  </p>
                </div>
              </div>

              {/* Extracted Skills */}
              <div style={{ marginTop: '1.5rem' }}>
                <h4 style={{ fontSize: '0.82rem', textTransform: 'uppercase', color: 'var(--text-muted)', letterSpacing: '0.05em', marginBottom: '0.6rem', fontWeight: 700 }}>
                  Extracted Core Competencies
                </h4>
                <div style={{ display: 'flex', flexWrap: 'wrap' }}>
                  {allSkills.map((s, idx) => (
                    <span key={idx} className={`skill-tag ${idx < 5 ? 'highlight' : ''}`}>{s}</span>
                  ))}
                </div>
              </div>

              {/* Strengths & Improvements */}
              <div className="grid-2" style={{ marginTop: '1.5rem', gap: '1rem' }}>
                <div style={{ background: 'var(--emerald-50)', border: '1px solid var(--emerald-border)', borderRadius: 'var(--radius-md)', padding: '1.2rem' }}>
                  <h4 style={{ color: 'var(--emerald-500)', fontSize: '0.92rem', marginBottom: '0.6rem', display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: 700 }}>
                    <CheckCircle2 size={16} /> Key Strengths
                  </h4>
                  <ul className="analysis-list">
                    {(analysisData.strengths || []).map((str, i) => (
                      <li key={i}>{str}</li>
                    ))}
                  </ul>
                </div>

                <div style={{ background: 'var(--amber-50)', border: '1px solid var(--amber-border)', borderRadius: 'var(--radius-md)', padding: '1.2rem' }}>
                  <h4 style={{ color: 'var(--amber-500)', fontSize: '0.92rem', marginBottom: '0.6rem', display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: 700 }}>
                    <AlertCircle size={16} /> High-Priority Improvements
                  </h4>
                  <ul className="analysis-list warnings">
                    {(analysisData.improvements || []).map((imp, i) => (
                      <li key={i}>{imp}</li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Next Steps Buttons */}
              <div style={{ marginTop: '1.5rem', display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                <button className="btn btn-accent btn-sm" onClick={() => onTabChange('tab-matcher')}>
                  <span>Match Against Active Jobs</span>
                  <ArrowRight size={15} />
                </button>
                <button className="btn btn-outline btn-sm" onClick={() => onTabChange('tab-chat')}>
                  <MessageSquare size={15} />
                  <span>Ask AI Assistant to Rewrite Bullets</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
