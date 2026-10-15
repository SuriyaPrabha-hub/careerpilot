import React, { useState, useEffect } from 'react';
import { 
  Mic, 
  RotateCcw, 
  Eye, 
  EyeOff, 
  PenTool, 
  Sparkles, 
  CheckCircle2, 
  AlertCircle, 
  Award,
  Layers,
  Server,
  Users
} from 'lucide-react';

export const InterviewPrep = ({ resumeText, refreshUsage, showToast }) => {
  const [loading, setLoading] = useState(false);
  const [questionsData, setQuestionsData] = useState(null);
  const [visibleAnswers, setVisibleAnswers] = useState({});
  const [candidateAnswers, setCandidateAnswers] = useState({});
  const [evaluations, setEvaluations] = useState({});
  const [gradingQid, setGradingQid] = useState(null);

  const fetchQuestions = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/interview/prep', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resumeText, targetRole: 'Senior Full Stack Engineer (React/Node/Supabase)' })
      });

      const json = await res.json();
      if (!res.ok) {
        if (json.isBudgetBlocked) {
          showToast('Blocked: $5 Limit Reached! Switch to Haiku or Sandbox.', 'danger');
          refreshUsage();
          return;
        }
        throw new Error(json.error || 'Failed to generate interview prep');
      }

      setQuestionsData(json.data);
      showToast('Tailored interview questions generated!', 'success');
      refreshUsage();
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (resumeText && resumeText.trim().length > 30) {
      fetchQuestions();
    }
  }, [resumeText]);

  const toggleAnswer = (qid) => {
    setVisibleAnswers(prev => ({ ...prev, [qid]: !prev[qid] }));
  };

  const handleEvaluate = async (qid, question) => {
    const answer = candidateAnswers[qid]?.trim();
    if (!answer || answer.length < 15) {
      showToast('Please type a more comprehensive answer (at least 15 characters) before evaluating.', 'warning');
      return;
    }

    setGradingQid(qid);
    try {
      const res = await fetch('/api/interview/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question,
          answer,
          targetRole: 'Senior Full Stack Engineer (React/Node/Supabase)'
        })
      });

      const json = await res.json();
      if (!res.ok) {
        if (json.isBudgetBlocked) {
          showToast('Blocked: $5 Limit Reached! Switch to Haiku or Sandbox.', 'danger');
          refreshUsage();
          return;
        }
        throw new Error(json.error || 'Evaluation failed');
      }

      setEvaluations(prev => ({ ...prev, [qid]: json.data }));
      showToast(`Answer evaluated! Score: ${json.data?.scoreOutOf10}/10 (Saved to Supabase)`, 'success');
      refreshUsage();
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      setGradingQid(null);
    }
  };

  const getCategoryIcon = (type = '') => {
    if (type.includes('Technical')) return <Layers size={18} color="var(--accent-blue-violet)" />;
    if (type.includes('System')) return <Server size={18} color="var(--cyan-500)" />;
    return <Users size={18} color="var(--accent-violet)" />;
  };

  return (
    <div>
      <div className="page-header">
        <div className="page-title-grp">
          <h1>AI Tailored Interview Simulation & Evaluator</h1>
          <p>Rehearse system design, concurrency, and STAR leadership questions tailored to your experience with real-time AI scoring.</p>
        </div>

        <button className="btn btn-primary btn-sm" onClick={fetchQuestions} disabled={loading}>
          {loading ? (
            <><RotateCcw size={15} className="fa-spin" /> Generating...</>
          ) : (
            <><RotateCcw size={15} /> Generate Fresh Questions</>
          )}
        </button>
      </div>

      {(!questionsData || !questionsData.categories) ? (
        <div className="card" style={{ textAlign: 'center', padding: '3.5rem' }}>
          {loading ? (
            <>
              <RotateCcw size={36} className="fa-spin" style={{ color: 'var(--accent-blue-violet)', margin: '0 auto 1rem' }} />
              <p style={{ color: 'var(--text-muted)' }}>Generating customized interview rehearsal questions...</p>
            </>
          ) : (
            <>
              <Mic size={40} color="var(--border-hover)" style={{ margin: '0 auto 1rem' }} />
              <h3 style={{ color: 'var(--text-muted)' }}>No Interview Questions Generated Yet</h3>
              <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', margin: '0.5rem 0 1.5rem' }}>
                Upload a resume or click below to generate behavioral, technical, and system design interview questions.
              </p>
              <button className="btn btn-primary btn-sm" onClick={fetchQuestions}>
                Generate Tailored Questions
              </button>
            </>
          )}
        </div>
      ) : (
        <div>
          {questionsData.categories.map((cat, catIdx) => (
            <div key={catIdx} style={{ marginBottom: '2.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '1.25rem' }}>
                <div style={{ width: '34px', height: '34px', borderRadius: 'var(--radius-md)', background: 'var(--accent-light)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {getCategoryIcon(cat.type)}
                </div>
                <h3 style={{ color: 'var(--navy-900)', fontFamily: 'var(--font-heading)', fontSize: '1.25rem', fontWeight: 800 }}>
                  {cat.type}
                </h3>
              </div>

              {(cat.questions || []).map((q, qIdx) => {
                const qid = `q_${catIdx}_${qIdx}`;
                const isAnswerOpen = visibleAnswers[qid];
                const evalResult = evaluations[qid];
                const isGrading = gradingQid === qid;

                return (
                  <div key={qid} className="interview-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem' }}>
                      <h4 className="interview-q-title">Q: {q.question}</h4>
                      <span className="skill-tag" style={{ background: 'var(--accent-light)', borderColor: 'var(--accent-border)', color: 'var(--accent-hover)', fontWeight: 700 }}>
                        {q.difficulty}
                      </span>
                    </div>

                    {/* View Model Answer Toggle */}
                    <div style={{ margin: '0.75rem 0' }}>
                      <button className="btn btn-outline btn-sm" onClick={() => toggleAnswer(qid)}>
                        {isAnswerOpen ? <EyeOff size={15} /> : <Eye size={15} />}
                        <span>{isAnswerOpen ? 'Hide Model Answer' : 'View Model Answer & Key Tips'}</span>
                      </button>
                    </div>

                    {isAnswerOpen && (
                      <div style={{ background: 'var(--bg-canvas)', borderLeft: '3px solid var(--accent-blue-violet)', padding: '1.1rem', borderRadius: '0 var(--radius-sm) var(--radius-sm) 0', marginTop: '0.75rem' }}>
                        <strong style={{ color: 'var(--navy-900)', fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Key Pointers:</strong>
                        <ul style={{ paddingLeft: '1.2rem', fontSize: '0.85rem', color: 'var(--text-secondary)', margin: '0.35rem 0 0.85rem' }}>
                          {(q.keyPointers || []).map((p, pi) => (
                            <li key={pi}>{p}</li>
                          ))}
                        </ul>

                        <strong style={{ color: 'var(--emerald-500)', fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Staff-Level Model Answer:</strong>
                        <p style={{ fontSize: '0.88rem', color: 'var(--text-primary)', marginTop: '0.3rem', lineHeight: 1.6 }}>
                          {q.modelAnswer}
                        </p>
                      </div>
                    )}

                    {/* Practice Response Area */}
                    <div className="practice-box">
                      <label style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.4rem' }}>
                        <PenTool size={14} color="var(--accent-blue-violet)" />
                        <span>Practice Your Response:</span>
                      </label>
                      <textarea 
                        className="textarea-field" 
                        rows="3" 
                        placeholder="Type how you would respond to this technical or behavioral question..."
                        value={candidateAnswers[qid] || ''}
                        onChange={(e) => setCandidateAnswers(prev => ({ ...prev, [qid]: e.target.value }))}
                      />

                      <div style={{ marginTop: '0.75rem', display: 'flex', justifyContent: 'flex-end' }}>
                        <button 
                          className="btn btn-primary btn-sm" 
                          onClick={() => handleEvaluate(qid, q.question)}
                          disabled={isGrading}
                        >
                          {isGrading ? (
                            <><RotateCcw size={15} className="fa-spin" /> Evaluating...</>
                          ) : (
                            <><Sparkles size={15} /> Evaluate & Grade My Answer</>
                          )}
                        </button>
                      </div>

                      {/* AI Evaluation Box */}
                      {evalResult && (
                        <div className="evaluation-result">
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                              <span style={{ fontSize: '1.6rem', fontWeight: 800, color: evalResult.scoreOutOf10 >= 8 ? 'var(--emerald-500)' : (evalResult.scoreOutOf10 >= 6 ? 'var(--amber-500)' : 'var(--rose-500)'), fontFamily: 'var(--font-heading)' }}>
                                {evalResult.scoreOutOf10}/10
                              </span>
                              <span style={{ fontWeight: 800, color: 'var(--navy-900)' }}>{evalResult.verdict}</span>
                            </div>
                            <span style={{ fontSize: '0.75rem', color: 'var(--accent-hover)', fontFamily: 'var(--font-mono)', fontWeight: 700 }}>
                              AI Bar Raiser Feedback
                            </span>
                          </div>

                          <div style={{ fontSize: '0.85rem', marginBottom: '0.5rem' }}>
                            <strong style={{ color: 'var(--emerald-500)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                              <CheckCircle2 size={15} /> Strengths:
                            </strong>
                            <ul style={{ paddingLeft: '1.4rem', color: 'var(--text-secondary)', margin: '0.2rem 0 0.5rem' }}>
                              {(evalResult.strengths || []).map((s, si) => (
                                <li key={si}>{s}</li>
                              ))}
                            </ul>
                          </div>

                          <div style={{ fontSize: '0.85rem', marginBottom: '0.75rem' }}>
                            <strong style={{ color: 'var(--amber-500)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                              <AlertCircle size={15} /> Areas to Tighten:
                            </strong>
                            <ul style={{ paddingLeft: '1.4rem', color: 'var(--text-secondary)', margin: '0.2rem 0 0.5rem' }}>
                              {(evalResult.areasToImprove || []).map((imp, ii) => (
                                <li key={ii}>{imp}</li>
                              ))}
                            </ul>
                          </div>

                          <div style={{ background: 'var(--bg-canvas)', border: '1px solid var(--border-light)', padding: '0.9rem', borderRadius: 'var(--radius-sm)', fontSize: '0.85rem' }}>
                            <strong style={{ color: 'var(--accent-blue-violet)', display: 'flex', alignItems: 'center', gap: '0.35rem', marginBottom: '0.3rem' }}>
                              <Award size={15} /> AI Refined Answer Draft:
                            </strong>
                            <p style={{ color: 'var(--text-primary)', lineHeight: 1.6 }}>
                              {evalResult.enhancedAnswerDraft}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
