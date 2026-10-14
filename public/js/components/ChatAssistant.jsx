const ChatAssistant = ({ resumeText, usage, refreshUsage, showToast }) => {
  const [messages, setMessages] = React.useState([
    {
      role: 'assistant',
      text: 'Hello! I am your **CareerPilot AI Career Coach** powered by your React + Node.js + Supabase stack. I have full context of your uploaded resume. Ask me how to optimize bullet points, prepare for system design questions, or inspect how our **$5 budget protection** safeguards your API spending!',
      meta: 'Just now • Context-Aware'
    }
  ]);
  const [inputText, setInputText] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const messagesEndRef = React.useRef(null);

  React.useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleSend = async (customPrompt = null) => {
    const textToSend = (customPrompt || inputText).trim();
    if (!textToSend || loading) return;

    setInputText('');
    const newMsgList = [...messages, { role: 'user', text: textToSend, meta: 'You' }];
    setMessages(newMsgList);
    setLoading(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: textToSend, resumeText })
      });

      const json = await res.json();
      if (!res.ok) {
        if (json.isBudgetBlocked) {
          setMessages(prev => [
            ...prev,
            {
              role: 'assistant',
              text: '⚠️ **Budget Hard Stop Enforced**: You have reached the $5.00 limit. All paid Claude API calls are currently blocked to prevent unexpected charges. Switch to **Claude 3 Haiku** or Sandbox Mode in settings to continue testing!',
              meta: 'Budget Protection Active'
            }
          ]);
          refreshUsage();
          return;
        }
        throw new Error(json.error || 'Failed to get AI response');
      }

      const reply = typeof json.data === 'string' ? json.data : JSON.stringify(json.data);
      const usageMeta = json.usage 
        ? `${json.usage.totalTokens} tokens ($${json.usage.cost.toFixed(6)})`
        : 'Live Claude 3.5';

      setMessages(prev => [
        ...prev,
        {
          role: 'assistant',
          text: reply,
          meta: `${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • ${usageMeta}`
        }
      ]);
      refreshUsage();
    } catch (err) {
      setMessages(prev => [
        ...prev,
        { role: 'assistant', text: `❌ Error: ${err.message}`, meta: 'Error' }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const formatText = (txt) => {
    return txt
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\n\n/g, '<br><br>')
      .replace(/\n•/g, '<br>•')
      .replace(/\n\d\./g, '<br>•');
  };

  return (
    <div className="chat-container">
      {/* Header */}
      <div className="chat-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{ width: '38px', height: '38px', borderRadius: '50%', background: 'linear-gradient(135deg, var(--primary), var(--accent))', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>
            <i className="fa-solid fa-robot"></i>
          </div>
          <div>
            <h3 style={{ fontSize: '1rem', color: '#fff', fontFamily: 'var(--font-heading)' }}>
              CareerPilot AI Advisor
            </h3>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              Model: {usage?.models?.[usage?.activeModel]?.name || 'Claude 3.5 Sonnet'} ({usage?.executionMode?.toUpperCase()} Mode)
            </p>
          </div>
        </div>

        <button className="btn btn-outline btn-sm" onClick={() => setMessages([])}>
          <i className="fa-solid fa-trash-can"></i> Clear Chat
        </button>
      </div>

      {/* Messages Scroll View */}
      <div className="chat-messages">
        {messages.map((m, idx) => (
          <div key={idx} className={`chat-bubble ${m.role}`}>
            <span dangerouslySetInnerHTML={{ __html: formatText(m.text) }}></span>
            <div className="chat-meta">
              <i className="fa-solid fa-clock"></i> {m.meta}
            </div>
          </div>
        ))}
        {loading && (
          <div className="chat-bubble assistant">
            <i className="fa-solid fa-spinner fa-spin"></i> Formulating response with Claude API...
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Prompt Suggestions */}
      <div className="chat-suggestions">
        <button className="suggestion-chip" onClick={() => handleSend('How do I make my resume pass ATS filters for a Senior React/Node role?')}>
          🎯 Pass ATS Filters
        </button>
        <button className="suggestion-chip" onClick={() => handleSend('Write a 30-sec elevator pitch highlighting React, Node, and Supabase.')}>
          🎙️ 30-sec Elevator Pitch
        </button>
        <button className="suggestion-chip" onClick={() => handleSend('Explain how the $5 budget limit is calculated in CareerPilot.')}>
          💰 Explain $5 Budget Formula
        </button>
        <button className="suggestion-chip" onClick={() => handleSend('How does Supabase handle PostgreSQL Row-Level Security in a multi-tenant app?')}>
          ⚡ Supabase Architecture Tips
        </button>
      </div>

      {/* Input Bar */}
      <div className="chat-input-bar">
        <input 
          type="text" 
          className="input-field" 
          placeholder="Ask anything about your resume, system design, or token cost..."
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleSend();
            }
          }}
        />
        <button className="btn btn-primary" onClick={() => handleSend()} disabled={loading}>
          <i className="fa-solid fa-paper-plane"></i> Send
        </button>
      </div>
    </div>
  );
};
