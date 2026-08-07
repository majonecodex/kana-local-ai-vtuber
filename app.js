/**
 * Astra Yao Inter-Knot Terminal Engine
 */

// Global State
let offlineDatabase = [];

// DOM Element References
const elements = {
  avatar: document.getElementById('astra-avatar'),
  speechBubble: document.getElementById('speech-bubble'),
  innerThought: document.getElementById('inner-thought'),
  chatBox: document.getElementById('chat-box'),
  terminalCard: document.getElementById('terminal-card'),
  userInput: document.getElementById('user-input'),
  sendBtn: document.getElementById('send-btn'),
  headpatBtn: document.getElementById('headpat-btn'),
  sfxHeadpat: document.getElementById('sfx-headpat'),
  sfxReaction: document.getElementById('sfx-reaction'),

  // Moderation Sound References
  sfxBanned: document.getElementById('sfx-banned'),
  sfxRejected: document.getElementById('sfx-rejected'),
  sfxBlocked: document.getElementById('sfx-blocked'),

  patCount: document.getElementById('headpat-count'),
  intentTag: document.getElementById('tele-intent'),
  glowTag: document.getElementById('tele-glow')
};

// 1. Initialize Application
document.addEventListener('DOMContentLoaded', async () => {
  await loadOfflineDatabase();
  setupEventListeners();
});

/**
 * Load local JSON dataset for offline fallback
 */
async function loadOfflineDatabase() {
  try {
    const responsesRes = await fetch('./astra-responses.json');
    offlineDatabase = await responsesRes.json();
    console.log(`✅ Offline Database Loaded (${offlineDatabase.length} entries).`);
  } catch (err) {
    console.error("⚠️ Could not load offline database:", err);
  }
}

/**
 * Set up user interface event triggers
 */
function setupEventListeners() {
  // Send Button Click
  if (elements.sendBtn) {
    elements.sendBtn.addEventListener('click', handleUserSendMessage);
  }

  // Enter Key Press
  if (elements.userInput) {
    elements.userInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') handleUserSendMessage();
    });
  }

  // Headpat Button / Avatar Click
  if (elements.headpatBtn) {
    elements.headpatBtn.addEventListener('click', handleHeadpatInteraction);
  }
  if (elements.avatar) {
    elements.avatar.addEventListener('click', handleHeadpatInteraction);
  }

  // Quick Tag Pill Click
  document.querySelectorAll('.pill').forEach(pill => {
    pill.addEventListener('click', () => {
      const query = pill.getAttribute('data-query');
      if (query && elements.userInput) {
        elements.userInput.value = `#${query}`;
        handleUserSendMessage();
      }
    });
  });
}

/**
 * Process user chat message
 */
async function handleUserSendMessage() {
  const query = elements.userInput.value.trim();
  if (!query) return;

  // Clear input field & show thinking indicator
  elements.userInput.value = '';
  if (elements.speechBubble) elements.speechBubble.innerText = "Thinking... ✨";

  // Request response from Express proxy server
  const responseData = await sendToAstraServer(query);
  updateAstraTerminalUI(responseData, true);
}

/**
 * Send query to Express proxy server (/api/astra)
 */
async function sendToAstraServer(userMessage) {
  try {
    const res = await fetch('/api/astra', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: userMessage })
    });

    if (!res.ok) throw new Error(`Server returned status ${res.status}`);

    const astraData = await res.json();
    return astraData;
  } catch (err) {
    console.warn("Backend API unavailable or failed. Using offline dataset fallback.", err);
    return matchOfflineResponse(userMessage);
  }
}

/**
 * Handle Headpat/Poke Interaction
 */
function handleHeadpatInteraction() {
  // Play Headpat SFX
  if (elements.sfxHeadpat) {
    elements.sfxHeadpat.currentTime = 0;
    elements.sfxHeadpat.play().catch(() => {});
  }

  // Increment PATS counter
  if (elements.patCount) {
    elements.patCount.innerText = parseInt(elements.patCount.innerText || '0') + 1;
  }

  // Swap avatar to animated GIF
  if (elements.avatar) {
    elements.avatar.src = `./emotion/headpat-astra.gif`;
  }

  // Match headpat response from offline database
  const responseData = matchOfflineResponse("headpat");
  updateAstraTerminalUI(responseData, false);

  // Reset avatar back to standard PNG sprite after GIF animation
  setTimeout(() => {
    if (elements.avatar && responseData.emotion) {
      elements.avatar.src = `./emotion/${responseData.emotion}.png`;
    }
  }, 2500);
}

/**
 * Match query against offline local JSON database
 */
function matchOfflineResponse(userQuery) {
  const query = userQuery.toLowerCase();

  const match = offlineDatabase.find(item => 
    item.query_trigger && query.includes(item.query_trigger.toLowerCase())
  );

  return match || offlineDatabase[0] || {
    reasoning: "Stream chat is moving so fast! Let's keep the energy up!",
    intent: "GENERAL_CHAT_RESPONSE",
    emotion: "cheerful",
    glow_color: "#00F0FF",
    speech: "Kon-Astra~! Thanks for tuning into today's Inter-Knot broadcast, Starlets!",
    simulated_chat: [
      "starlet_01: ASTRA YAO BEST IDOL! ✨",
      "mod_bot: 🤖 Welcome to the stream, Proxy!"
    ]
  };
}

/**
 * Update DOM elements with parsed response data
 */
function updateAstraTerminalUI(data, isChatResponse = true) {
  if (!data) return;

  // 🎵 PLAY INTENT-BASED REACTION SOUNDS
  if (isChatResponse) {
    const currentIntent = (data.intent || '').toUpperCase();

    const playSFX = (audioEl) => {
      if (!audioEl) return;
      audioEl.currentTime = 0;
      audioEl.play().catch(err => console.warn("Audio playback blocked by browser.", err));
    };

    switch (currentIntent) {
      case 'REJECT_INAPPROPRIATE_CONTENT':
        playSFX(elements.sfxBanned);
        break;

      case 'DECLINE_ROMANTIC_ADVANCE':
        // 💖 Triggers "./sfx/i-love-i-love-her.mp3"
        playSFX(elements.sfxRejected);
        break;

      case 'REPORT_AND_BLOCK':
        playSFX(elements.sfxBlocked);
        break;

      default:
        const goofyEmotions = ['goofy', 'surprised', 'teasing', 'confused', 'playful', 'shocked'];
        if (goofyEmotions.includes((data.emotion || '').toLowerCase())) {
          playSFX(elements.sfxReaction);
        }
        break;
    }
  }

  // 1. Update Sprite Image (unless playing headpat GIF)
  if (elements.avatar && data.emotion && !elements.avatar.src.includes('headpat-astra.gif')) {
    elements.avatar.src = `./emotion/${data.emotion}.png`;
    elements.avatar.alt = `Astra Yao (${data.emotion})`;
  }

  // 2. Update Telemetry Header
  if (elements.intentTag && data.intent) elements.intentTag.innerText = data.intent;
  if (elements.glowTag && data.glow_color) elements.glowTag.innerText = data.glow_color;

  // 3. Update Speech Bubble & Inner Thought
  if (elements.speechBubble && data.speech) {
    elements.speechBubble.innerText = data.speech;
  }
  
  if (elements.innerThought && data.reasoning) {
    elements.innerThought.innerText = `[Inner Thought]: ${data.reasoning}`;
  }

  // 4. Update Glow & Border Accent
  if (elements.terminalCard && data.glow_color) {
    elements.terminalCard.style.borderColor = data.glow_color;
    elements.terminalCard.style.boxShadow = `0 0 20px ${data.glow_color}44`;
  }

  // 5. Render Simulated Stream Chat Box (Max 8 messages limit)
  if (elements.chatBox && Array.isArray(data.simulated_chat)) {
    data.simulated_chat.forEach(msg => {
      const li = document.createElement('li');
      li.className = 'chat-line';
      li.innerText = msg;
      elements.chatBox.appendChild(li);
    });

    const MAX_CHAT_LIMIT = 8;
    while (elements.chatBox.children.length > MAX_CHAT_LIMIT) {
      elements.chatBox.removeChild(elements.chatBox.firstChild);
    }

    elements.chatBox.scrollTop = elements.chatBox.scrollHeight;
  }
}