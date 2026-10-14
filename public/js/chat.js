/**
 * CareerPilot AI - Career Assistant Chatbot (chat.js)
 * Real-time Conversational Career Coach with Resume Context & Live Token Costing
 */

const ChatManager = {
  messages: [],

  init() {
    this.bindEvents();
  },

  bindEvents() {
    const btnSend = document.getElementById('btn-send-chat');
    const input = document.getElementById('chat-input-text');
    const btnClear = document.getElementById('btn-clear-chat');

    btnSend?.addEventListener('click', () => this.sendMessage());

    input?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        this.sendMessage();
      }
    });

    btnClear?.addEventListener('click', () => this.clearChat());

    // Preset suggestion chips
    document.querySelectorAll('.suggestion-chip').forEach(chip => {
      chip.addEventListener('click', (e) => {
        const prompt = e.currentTarget.getAttribute('data-prompt');
        if (input && prompt) {
          input.value = prompt;
          this.sendMessage();
        }
      });
    });
  },

  async sendMessage() {
    const input = document.getElementById('chat-input-text');
    const message = input ? input.value.trim() : '';
    if (!message) return;

    input.value = '';
    const messagesBox = document.getElementById('chat-messages-box');

    // 1. Append User Message
    this.appendMessage('user', message);

    // 2. Append Assistant Loading Bubble
    const loadingId = 'loading_' + Date.now();
    const loadingBubble = document.createElement('div');
    loadingBubble.className = 'chat-bubble assistant';
    loadingBubble.id = loadingId;
    loadingBubble.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> CareerPilot is formulating response...';
    messagesBox.appendChild(loadingBubble);
    messagesBox.scrollTop = messagesBox.scrollHeight;

    const resumeText = window.careerPilotResumeText || '';

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, resumeText })
      });

      const json = await res.json();
      document.getElementById(loadingId)?.remove();

      if (!res.ok) {
        if (json.isBudgetBlocked) {
          this.appendMessage('assistant', `⚠️ **Budget Protection Blocked**: Total API spending has reached your $5.00 limit. Claude calls are paused to save costs. Please switch to **Local AI (Ollama)** in Settings to continue chatting for free!`);
          if (window.ProviderManager) window.ProviderManager.fetchUsage();
          return;
        }
        throw new Error(json.error || 'Failed to generate response');
      }

      const replyText = typeof json.data === 'string' ? json.data : (json.data?.reply || JSON.stringify(json.data));
      this.appendMessage('assistant', replyText, json.usage);

      if (window.ProviderManager) window.ProviderManager.fetchUsage();
    } catch (err) {
      document.getElementById(loadingId)?.remove();
      this.appendMessage('assistant', `❌ Error: ${err.message}`);
    }
  },

  appendMessage(role, text, usage = null) {
    const messagesBox = document.getElementById('chat-messages-box');
    if (!messagesBox) return;

    const bubble = document.createElement('div');
    bubble.className = `chat-bubble ${role}`;

    // Format simple markdown bold and bullets
    let formattedText = text
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\n\n/g, '<br><br>')
      .replace(/\n•/g, '<br>•')
      .replace(/\n\d\./g, '<br>•');

    let metaHtml = '';
    if (role === 'assistant') {
      const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const costBadge = usage ? ` • <span style="color: #38bdf8; font-family: var(--font-mono);">${usage.totalTokens} tokens ($${usage.cost.toFixed(6)})</span>` : '';
      metaHtml = `
        <div class="chat-meta">
          <i class="fa-solid fa-clock"></i> ${timeStr}${costBadge}
        </div>
      `;
    }

    bubble.innerHTML = formattedText + metaHtml;
    messagesBox.appendChild(bubble);
    messagesBox.scrollTop = messagesBox.scrollHeight;
  },

  clearChat() {
    const messagesBox = document.getElementById('chat-messages-box');
    if (!messagesBox) return;
    messagesBox.innerHTML = `
      <div class="chat-bubble assistant">
        Chat cleared! Feel free to ask any career, resume, or API cost optimization questions.
        <div class="chat-meta">
          <i class="fa-solid fa-clock"></i> Just now
        </div>
      </div>
    `;
    showToast('Chat history cleared', 'info');
  }
};

document.addEventListener('DOMContentLoaded', () => ChatManager.init());
