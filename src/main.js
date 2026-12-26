import { AiConnect } from '@tensorpass/aiconnect';

const siteKey = import.meta.env.VITE_TENSORPASS_KEY;
const client = new AiConnect({ siteKey });

const messagesEl = document.getElementById('messages');
const form = document.getElementById('chat-form');
const input = document.getElementById('prompt');
const sendBtn = document.getElementById('send-btn');

// Optional status/auth bar (created if you don't add one in index.html)
const statusBar = document.createElement('div');
statusBar.style.cssText = 'font-size:0.85rem;color:#444;margin-bottom:0.75rem;display:flex;gap:0.5rem;flex-wrap:wrap;align-items:center;';
messagesEl.parentNode.insertBefore(statusBar, messagesEl);

const history = [];

function appendMessage(role, text, metaText = '') {
  const div = document.createElement('div');
  div.className = `msg ${role}`;
  div.textContent = text;
  if (metaText) {
    const meta = document.createElement('div');
    meta.className = 'meta';
    meta.textContent = metaText;
    div.appendChild(meta);
  }
  messagesEl.appendChild(div);
  messagesEl.scrollTop = messagesEl.scrollHeight;
  return div;
}

function renderStatus(state = client.state) {
  statusBar.innerHTML = '';

  const label = document.createElement('span');
  if (state.status === 'connected') {
    const source = state.account ? `web (${state.account})` : (state.providerName || 'wallet');
    label.textContent = `Connected via ${source}${state.model ? ` · ${state.model}` : ''}`;
  } else if (state.status === 'error') {
    label.textContent = `Connection error: ${state.message || state.code || 'unknown'}`;
  } else {
    label.textContent = `Status: ${state.status}`;
  }
  statusBar.appendChild(label);

  if (state.status !== 'connected') {
    const connectBtn = document.createElement('button');
    connectBtn.type = 'button';
    connectBtn.textContent = 'Connect Wallet';
    connectBtn.addEventListener('click', () => client.connect());
    statusBar.appendChild(connectBtn);

    for (const account of client.webAccounts || []) {
      const signInBtn = document.createElement('button');
      signInBtn.type = 'button';
      signInBtn.textContent = `Sign in: ${account}`;
      signInBtn.addEventListener('click', () => client.signIn(account));
      statusBar.appendChild(signInBtn);
    }
  } else if (state.account) {
    const signOutBtn = document.createElement('button');
    signOutBtn.type = 'button';
    signOutBtn.textContent = 'Sign out';
    signOutBtn.addEventListener('click', () => client.signOut());
    statusBar.appendChild(signOutBtn);
  }
}

client.subscribe(renderStatus);
renderStatus();

async function ensureConnected() {
  if (client.state.status === 'connected') return client.state;

  // Try wallet approval first if not already in a web account
  if (client.state.status === 'disconnected' || client.state.status === 'checking') {
    await client.connect();
  }

  // Waits for wallet approval or an active web-account sign-in to settle
  return client.connected();
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const question = input.value.trim();
  if (!question) return;

  input.value = '';
  sendBtn.disabled = true;
  appendMessage('user', question);

  const aiMsgEl = appendMessage('ai', 'Connecting to your AI wallet...');

  try {
    const conn = await ensureConnected();

    const res = await client.fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: conn.model || 'gpt-4o-mini',
        messages: [
          { role: 'system', content: 'You are a helpful assistant for this website.' },
          ...history,
          { role: 'user', content: question },
        ],
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Request failed (${res.status}): ${errText}`);
    }

    const data = await res.json();
    const answer = data?.choices?.[0]?.message?.content ?? '';
    const provider = conn.account
      ? `Answered by your ${conn.account} web account`
      : conn.providerName
        ? `Answered by your ${conn.providerName} account`
        : '';

    aiMsgEl.textContent = answer || '(No response text)';
    if (provider) {
      const meta = document.createElement('div');
      meta.className = 'meta';
      meta.textContent = provider;
      aiMsgEl.appendChild(meta);
    }

    history.push({ role: 'user', content: question });
    history.push({ role: 'assistant', content: answer });
  } catch (err) {
    console.error('Chat error:', err);
    aiMsgEl.textContent = `Error: ${err?.code || err?.message || 'Could not complete chat request.'}`;
  } finally {
    sendBtn.disabled = false;
    input.focus();
  }
});