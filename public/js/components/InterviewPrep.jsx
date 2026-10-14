const InterviewPrep = ({ resumeText, refreshUsage, showToast }) => {
  const [loading, setLoading] = React.useState(false);
  const [questionsData, setQuestionsData] = React.useState(null);
  const [visibleAnswers, setVisibleAnswers] = React.useState({});
  const [candidateAnswers, setCandidateAnswers] = React.useState({});
  const [evaluations, setEvaluations] = React.useState({});
  const [gradingQid, setGradingQid] = React.useState(null);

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

  React.useEffect(() => {
    fetchQuestions();
  }, []);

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

  return (
    <div>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-header">
          <div>
            <h2 className="card-title">
              <i className="fa-solid fa-headset" style={{ color: 'var(--primary)' }}></i> AI Tailored Interview Simulator
            </h2>
            <p className="card-subtitle">
              Targeted technical, system design, and STAR behavioral questions customized for React + Node + Supabase full-stack engineers.
            </p>
          </div>
          <button className="btn btn-primary btn-sm" onClick={fetchQuestions} disabled={loading}>
            {loading ? <i className="fa-solid fa-spinner fa-spin"></i> : <><i className="fa-solid fa-arrows-rotate"></i> Generate Fresh Questions</>}
          </button>
        </div>
      </div>

      {/* Questions by Category */}
      {(!questionsData || !questionsData.categories) ? (
        <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
          <i className="fa-solid fa-spinner fa-spin" style={{ fontSize: '2rem', color: 'var(--primary)', marginBottom: '1rem' }}></i>
          <p style={{ color: 'var(--text-muted)' }}>Generating customized interview rehearsal questions...</p>
        </div>
      ) : (
        <div>
          {questionsData.categories.map((cat, catIdx) => (
            <div key={catIdx} style={{ marginBottom: '2rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '1rem' }}>
                <div style={{ width: '32px', height: '32px', borderRadius: 'var(--radius-sm)', background: 'rgba(6, 182, 212, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--primary)' }}>
                  <i className={`fa-solid fa-${cat.icon || 'circle-question'}`}></i>
                </div>
                <h3 style={{ color: '#fff', fontFamily: 'var(--font-heading)', fontSize: '1.15rem' }}>{cat.type}</h3>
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
                      <span className="skill-tag" style={{ background: 'rgba(139, 92, 246, 0.15)', borderColor: 'rgba(139, 92, 246, 0.3)', color: '#c4b5fd', fontWeight: 700 }}>
                        {q.difficulty}
                      </span>
                    </div>

                    {/* View Model Answer Toggle */}
                    <div style={{ margin: '0.75rem 0' }}>
                      <button className="btn btn-outline btn-sm" onClick={() => toggleAnswer(qid)}>
                        <i className={`fa-solid ${isAnswerOpen ? 'fa-eye-slash' : 'fa-eye'}`}></i>
                        <span>{isAnswerOpen ? 'Hide Model Answer' : 'View Model Answer & Tips'}</span>
                      </button>
                    </div>

                    {isAnswerOpen && (
                      <div style={{ background: 'rgba(255,255,255,0.02)', borderLeft: '3px solid var(--accent)', padding: '1rem', borderRadius: '0 var(--radius-sm) var(--radius-sm) 0', marginTop: '0.75rem' }}>
                        <strong style={{ color: '#c4b5fd', fontSize: '0.82rem', textTransform: 'uppercase' }}>Key Pointers:</strong>
                        <ul style={{ paddingLeft: '1.2rem', fontSize: '0.85rem', color: 'var(--text-muted)', margin: '0.35rem 0 0.85rem' }}>
                          {(q.keyPointers || []).map((p, pi) => (
                            <li key={pi}>{p}</li>
                          ))}
                        </ul>

                        <strong style={{ color: '#34d399', fontSize: '0.82rem', textTransform: 'uppercase' }}>Expert Model Answer:</strong>
                        <p style={{ fontSize: '0.88rem', color: 'var(--text-main)', marginTop: '0.3rem', lineHeight: 1.6 }}>
                          {q.modelAnswer}
                        </p>
                      </div>
                    )}

                    {/* Interactive Practice Response Box */}
                    <div className="practice-box">
                      <label style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.4rem' }}>
                        <i className="fa-solid fa-pen-to-square" style={{ color: 'var(--primary)' }}></i> Practice Your Response:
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
                            <><i className="fa-solid fa-spinner fa-spin"></i> Grading...</>
                          ) : (
                            <><i className="fa-solid fa-chart-simple"></i> Evaluate & Grade My Answer</>
                          )}
                        </button>
                      </div>

                      {/* AI Evaluation Box */}
                      {evalResult && (
                        <div className="evaluation-result">
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                              <span style={{ fontSize: '1.5rem', fontWeight: 800, color: evalResult.scoreOutOf10 >= 8 ? '#34d399' : (evalResult.scoreOutOf10 >= 6 ? '#fbbf24' : '#f87171'), fontFamily: 'var(--font-heading)' }}>
                                {evalResult.scoreOutOf10}/10
                              </span>
                              <span style={{ fontWeight: 700, color: '#fff' }}>{evalResult.verdict}</span>
                            </div>
                            <span style={{ fontSize: '0.75rem', color: 'var(--primary)', fontFamily: 'var(--font-mono)' }}>
                              AI Bar Raiser Feedback
                            </span>
                          </div>

                          <div style={{ fontSize: '0.85rem', marginBottom: '0.5rem' }}>
                            <strong style={{ color: '#34d399' }}>Strengths:</strong>
                            <ul style={{ paddingLeft: '1.2rem', color: 'var(--text-muted)', margin: '0.2rem 0 0.5rem' }}>
                              {(evalResult.strengths || []).map((s, si) => (
                                <li key={si}>{s}</li>
                              ))}
                            </ul>
                          </div>

                          <div style={{ fontSize: '0.85rem', marginBottom: '0.75rem' }}>
                            <strong style={{ color: '#fbbf24' }}>Areas to Tighten:</strong>
                            <ul style={{ paddingLeft: '1.2rem', color: 'var(--text-muted)', margin: '0.2rem 0 0.5rem' }}>
                              {(evalResult.areasToImprove || []).map((imp, ii) => (
                                <li key={ii}>{imp}</li>
                              ))}
                            </ul>
                          </div>

                          <div style={{ background: 'rgba(15,23,42,0.8)', border: '1px solid rgba(255,255,255,0.08)', padding: '0.85rem', borderRadius: 'var(--radius-sm)', fontSize: '0.85rem' }}>
                            <strong style={{ color: 'var(--primary)', display: 'block', marginBottom: '0.3rem' }}>
                              <i className="fa-solid fa-wand-magic-sparkles"></i> AI Refined Answer Draft:
                            </strong>
                            <p style={{ color: '#e2e8f0', lineHeight: 1.5 }}>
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
