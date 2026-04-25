const chatBox = document.getElementById('chatBox');
const chatForm = document.getElementById('chatForm');
const topicInput = document.getElementById('topicInput');
const stanceInput = document.getElementById('stanceInput');
const styleInput = document.getElementById('styleInput');
const messageInput = document.getElementById('messageInput');
const sendBtn = document.getElementById('sendBtn');
const bubbleTemplate = document.getElementById('bubbleTemplate');

function addBubble(role, text = '') {
  const node = bubbleTemplate.content.firstElementChild.cloneNode(true);
  node.classList.add(role);
  node.querySelector('.role-tag').textContent = role === 'user' ? 'Kamu' : 'AI Ngotot';
  node.querySelector('.bubble-text').textContent = text;
  chatBox.appendChild(node);
  chatBox.scrollTop = chatBox.scrollHeight;
  return node.querySelector('.bubble-text');
}

function addNotice(text) {
  const bubble = addBubble('ai', text);
  bubble.classList.add('notice');
}

async function streamDebate(payload, onToken) {
  const response = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  if (!response.ok || !response.body) {
    throw new Error('Server tidak merespons normal.');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffered = '';

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;

    buffered += decoder.decode(value, { stream: true });
    const events = buffered.split('\n\n');
    buffered = events.pop() || '';

    for (const event of events) {
      const clean = event.trim();
      if (!clean.startsWith('data:')) continue;

      const payloadRaw = clean.slice(5).trim();
      if (!payloadRaw) continue;

      const data = JSON.parse(payloadRaw);
      if (data.error) throw new Error(data.error);
      if (data.token) onToken(data.token);
    }
  }
}

chatForm.addEventListener('submit', async event => {
  event.preventDefault();

  const topic = topicInput.value.trim();
  const stance = stanceInput.value;
  const styleHint = styleInput.value.trim();
  const message = messageInput.value.trim();

  if (!topic || !message) {
    addNotice('Topik dan pesan wajib diisi dulu. Biar debatnya valid.');
    return;
  }

  addBubble('user', message);
  messageInput.value = '';

  const aiBubble = addBubble('ai', '');
  sendBtn.disabled = true;
  sendBtn.textContent = 'Lagi adu mulut...';

  try {
    await streamDebate({ topic, stance, styleHint, message }, token => {
      aiBubble.textContent += token;
      chatBox.scrollTop = chatBox.scrollHeight;
    });

    if (!aiBubble.textContent.trim()) {
      aiBubble.textContent = 'AI lagi kehabisan napas, coba kirim ulang ya.';
      aiBubble.classList.add('notice');
    }
  } catch (error) {
    aiBubble.textContent = `Error: ${error.message}`;
    aiBubble.classList.add('notice');
  } finally {
    sendBtn.disabled = false;
    sendBtn.textContent = 'Gas Debat';
    messageInput.focus();
  }
});

addNotice('Mulai dengan isi topik debat, lalu hantam AI dengan argumen pertamamu 👊');
