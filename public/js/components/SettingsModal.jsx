const SettingsModal = ({ isOpen, onClose, usage, refreshUsage, showToast }) => {
  const [selectedModel, setSelectedModel] = React.useState(usage?.activeModel || 'claude-3-5-sonnet-20241022');
  const [selectedMode, setSelectedMode] = React.useState(usage?.executionMode || 'live');
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    if (usage) {
      setSelectedModel(usage.activeModel || 'claude-3-5-sonnet-20241022');
      setSelectedMode(usage.executionMode || 'live');
    }
  }, [usage, isOpen]);

  if (!isOpen) return null;

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/config/model', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          modelId: selectedModel,
          executionMode: selectedMode
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update configuration');

      await refreshUsage();
      showToast(data.message, 'success');
      onClose();
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-overlay active">
      <div className="modal-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.3rem', color: '#fff' }}>
            <i className="fa-solid fa-sliders" style={{ color: 'var(--primary)' }}></i> AI Model & API Switcher
          </h3>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: '1.4rem', cursor: 'pointer' }}>
            &times;
          </button>
        </div>

        {/* 1. Claude Model Switcher */}
        <div style={{ marginBottom: '1.5rem' }}>
          <label style={{ fontSize: '0.82rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', display: 'block', marginBottom: '0.6rem' }}>
            Select Claude Model:
          </label>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
            {/* Claude 3.5 Sonnet */}
            <div 
              className="card"
              style={{
                padding: '0.85rem 1.1rem',
                cursor: 'pointer',
                borderColor: selectedModel === 'claude-3-5-sonnet-20241022' ? 'var(--primary)' : 'var(--bg-card-border)',
                background: selectedModel === 'claude-3-5-sonnet-20241022' ? 'rgba(6, 182, 212, 0.1)' : 'transparent'
              }}
              onClick={() => setSelectedModel('claude-3-5-sonnet-20241022')}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ color: '#fff' }}>Claude 3.5 Sonnet</strong>
                <span className="skill-tag highlight">Recommended</span>
              </div>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                State-of-the-art reasoning • $3.00/1M input • $15.00/1M output
              </p>
            </div>

            {/* Claude 3 Haiku */}
            <div 
              className="card"
              style={{
                padding: '0.85rem 1.1rem',
                cursor: 'pointer',
                borderColor: selectedModel === 'claude-3-haiku-20240307' ? 'var(--primary)' : 'var(--bg-card-border)',
                background: selectedModel === 'claude-3-haiku-20240307' ? 'rgba(6, 182, 212, 0.1)' : 'transparent'
              }}
              onClick={() => setSelectedModel('claude-3-haiku-20240307')}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ color: '#fff' }}>Claude 3 Haiku</strong>
                <span className="skill-tag" style={{ color: '#34d399', borderColor: 'rgba(16, 185, 129, 0.3)' }}>12x Cheaper</span>
              </div>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                Ultra fast & low-cost • $0.25/1M input • $1.25/1M output (Saves $5 Budget!)
              </p>
            </div>

            {/* Claude 3 Opus */}
            <div 
              className="card"
              style={{
                padding: '0.85rem 1.1rem',
                cursor: 'pointer',
                borderColor: selectedModel === 'claude-3-opus-20240229' ? 'var(--primary)' : 'var(--bg-card-border)',
                background: selectedModel === 'claude-3-opus-20240229' ? 'rgba(6, 182, 212, 0.1)' : 'transparent'
              }}
              onClick={() => setSelectedModel('claude-3-opus-20240229')}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ color: '#fff' }}>Claude 3 Opus</strong>
                <span className="skill-tag">Deep Architecture</span>
              </div>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                Comprehensive analysis • $15.00/1M input • $75.00/1M output
              </p>
            </div>
          </div>
        </div>

        {/* 2. Execution Mode Switcher (Live vs Sandbox) */}
        <div style={{ marginBottom: '1.5rem' }}>
          <label style={{ fontSize: '0.82rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', display: 'block', marginBottom: '0.6rem' }}>
            API Execution Mode:
          </label>
          <div className="grid-2" style={{ gap: '0.75rem' }}>
            <div 
              className="card"
              style={{
                padding: '0.85rem',
                cursor: 'pointer',
                borderColor: selectedMode === 'live' ? 'var(--primary)' : 'var(--bg-card-border)',
                background: selectedMode === 'live' ? 'rgba(6, 182, 212, 0.08)' : 'transparent'
              }}
              onClick={() => setSelectedMode('live')}
            >
              <strong style={{ color: '#fff', display: 'block' }}>⚡ Live Paid API</strong>
              <p style={{ fontSize: '0.75rem', color: '#38bdf8', marginTop: '0.2rem' }}>
                Uses paid key from .env file
              </p>
            </div>

            <div 
              className="card"
              style={{
                padding: '0.85rem',
                cursor: 'pointer',
                borderColor: selectedMode === 'sandbox' ? 'var(--accent)' : 'var(--bg-card-border)',
                background: selectedMode === 'sandbox' ? 'rgba(139, 92, 246, 0.08)' : 'transparent'
              }}
              onClick={() => setSelectedMode('sandbox')}
            >
              <strong style={{ color: '#fff', display: 'block' }}>🧪 Sandbox Mode</strong>
              <p style={{ fontSize: '0.75rem', color: '#c4b5fd', marginTop: '0.2rem' }}>
                Simulated calls, 0 credit burn
              </p>
            </div>
          </div>
        </div>

        {/* 3. Security & Environment Status Info */}
        <div style={{ background: 'rgba(255, 255, 255, 0.03)', borderRadius: 'var(--radius-md)', padding: '0.9rem', marginBottom: '1.5rem', border: '1px solid var(--bg-card-border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.3rem' }}>
            <i className="fa-solid fa-shield-halved" style={{ color: '#34d399' }}></i>
            <strong style={{ fontSize: '0.85rem', color: '#fff' }}>Environment & Secret Security (.env)</strong>
          </div>
          <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
            • <strong>ANTHROPIC_API_KEY:</strong> {usage?.hasApiKey ? '✅ Loaded securely from .env (Hidden from client files)' : '⚠️ Pending in .env (Add to enable live API)'}<br />
            • <strong>SUPABASE_URL:</strong> {usage?.supabaseConfigured ? '✅ Cloud Connected' : 'ℹ️ Local Cache Mode (Add to .env to sync with Supabase)'}<br />
            • <strong>Budget Protection:</strong> Hard stop active at ${(usage?.budgetLimit || 5).toFixed(2)}
          </p>
        </div>

        {/* Modal Footer */}
        <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end', borderTop: '1px solid var(--bg-card-border)', paddingTop: '1rem' }}>
          <button className="btn btn-outline" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
            {saving ? <i className="fa-solid fa-spinner fa-spin"></i> : 'Save & Apply'}
          </button>
        </div>
      </div>
    </div>
  );
};
