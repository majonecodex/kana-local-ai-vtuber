/**
 * Kana Inter-Knot Terminal Engine (client-side)
 */

// Storage Configuration
const STORAGE_KEY = 'kana_chat_history';
const MAX_HISTORY = 10;

// Global State
let offlineDatabase = null;
let chatHistory = [];
let isVoiceMuted = false;
let idleTimer = null;
let lastActivityTime = Date.now();
const IDLE_TIMEOUT_MS = 25000;
let watchCommentaryInterval = null;

const YT_REGEX = /(?:https?:\/\/)?(?:www\.)?(?:youtube\.com\/(?:watch\?v=|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/;

// DOM references
const elements = {
  avatar: document.getElementById('astra-avatar'),
  speechBubble: document.getElementById('speech-bubble'),
  innerThought: document.getElementById('inner-thought'),
  chatBox: document.getElementById('chat-box'),
  terminalCard: document.getElementById('terminal-card'),
  userInput: document.getElementById('user-input'),
  sendBtn: document.getElementById('send-btn'),
  headpatBtn: document.getElementById('headpat-btn'),
  clearBtn: document.getElementById('clear-memory-btn'),
  voiceToggleBtn: document.getElementById('voice-toggle-btn'),
  sfxHeadpat: document.getElementById('sfx-headpat'),
  sfxReaction: document.getElementById('sfx-reaction'),
  sfxExplosion: document.getElementById('sfx-explosion'),
  sfxBanned: document.getElementById('sfx-banned'),
  sfxRejected: document.getElementById('sfx-rejected'),
  sfxBlocked: document.getElementById('sfx-blocked'),
  patCount: document.getElementById('headpat-count'),
  intentTag: document.getElementById('tele-intent'),
  glowTag: document.getElementById('tele-glow')
};

// Vibration helper
function triggerVibration(pattern = 50) {
  if (navigator && 'vibrate' in navigator) navigator.vibrate(pattern);
}

// Megumin-Style Mushroom Cloud & Screen-Shake Explosive Magic VFX Engine
function triggerExplosion(centerX = window.innerWidth / 2, centerY = window.innerHeight / 2) {
  triggerVibration([60, 30, 60]);

  // Play Audio SFX
  try {
    if (elements.sfxExplosion) {
      elements.sfxExplosion.currentTime = 0;
      elements.sfxExplosion.play().catch(() => {});
    }
  } catch (e) {}

  // Create overlay canvas if it doesn't already exist
  let canvas = document.getElementById('vfx-explosion-canvas');
  if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.id = 'vfx-explosion-canvas';
    canvas.style.position = 'fixed';
    canvas.style.top = '0';
    canvas.style.left = '0';
    canvas.style.width = '100vw';
    canvas.style.height = '100vh';
    canvas.style.pointerEvents = 'none';
    canvas.style.zIndex = '9999';
    document.body.appendChild(canvas);
  }

  const ctx = canvas.getContext('2d');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  // VFX State Variables
  const shockwaves = [];
  const particles = [];
  let flashAlpha = 1.0;
  let shakeIntensity = 25;

  // Shockwave Ring Class
  class Shockwave {
    constructor(x, y) {
      this.x = x;
      this.y = y;
      this.radius = 1;
      this.maxRadius = Math.max(canvas.width, canvas.height) * 0.6;
      this.opacity = 1;
      this.speed = 25;
    }

    update() {
      this.radius += this.speed;
      this.opacity = 1 - (this.radius / this.maxRadius);
    }

    draw() {
      ctx.save();
      ctx.beginPath();
      ctx.arc(this.x, this.y, Math.max(0, this.radius), 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(255, 200, 100, ${Math.max(0, this.opacity)})`;
      ctx.lineWidth = 15;
      ctx.stroke();
      ctx.restore();
    }
  }

  // Particle Class with Mushroom Cap Bias and Smoke Transition
  class Particle {
    constructor(x, y, isCap = false) {
      this.x = x;
      this.y = y;
      
      const angle = isCap 
        ? (Math.PI * 1.1) + (Math.random() * Math.PI * 0.8) 
        : Math.random() * Math.PI * 2;
        
      const speed = isCap ? Math.random() * 12 + 4 : Math.random() * 18 + 2;
      
      this.vx = Math.cos(angle) * speed;
      this.vy = Math.sin(angle) * speed;
      this.radius = Math.random() * 25 + 15;
      this.maxLife = Math.random() * 40 + 40;
      this.life = this.maxLife;
      this.friction = 0.94;
      this.gravity = isCap ? -0.15 : 0.05;
    }

    update() {
      this.vx *= this.friction;
      this.vy *= this.friction;
      this.vy += this.gravity;
      this.x += this.vx;
      this.y += this.vy;
      this.radius += 0.6;
      this.life--;
    }

    draw() {
      const progress = 1 - (this.life / this.maxLife);
      ctx.save();
      ctx.beginPath();
      ctx.arc(this.x, this.y, Math.max(0, this.radius), 0, Math.PI * 2);

      let color;
      if (progress < 0.2) {
        color = `rgba(255, 255, 200, ${1 - progress})`;
      } else if (progress < 0.5) {
        color = `rgba(255, 120, 20, ${1 - progress})`;
      } else if (progress < 0.8) {
        color = `rgba(180, 40, 10, ${1 - progress})`;
      } else {
        color = `rgba(40, 35, 35, ${1 - progress})`;
      }

      ctx.fillStyle = color;
      ctx.fill();
      ctx.restore();
    }
  }

  // Populate Blast and Mushroom Cap Particles
  shockwaves.push(new Shockwave(centerX, centerY));

  for (let i = 0; i < 120; i++) {
    particles.push(new Particle(centerX, centerY, false));
  }

  for (let i = 0; i < 80; i++) {
    particles.push(new Particle(centerX, centerY - 10, true));
  }

  // Animation Loop
  function animate() {
    ctx.save();

    // Screen Shake Effect
    if (shakeIntensity > 0) {
      const dx = (Math.random() - 0.5) * shakeIntensity;
      const dy = (Math.random() - 0.5) * shakeIntensity;
      ctx.translate(dx, dy);
      shakeIntensity *= 0.9;
    }

    // Trail Fade Clear
    ctx.fillStyle = 'rgba(10, 10, 12, 0.25)';
    ctx.fillRect(-50, -50, canvas.width + 100, canvas.height + 100);

    // Additive Blending for Fiery Glow
    ctx.globalCompositeOperation = 'lighter';

    // Update & Draw Shockwaves
    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const sw = shockwaves[i];
      sw.update();
      sw.draw();
      if (sw.opacity <= 0) shockwaves.splice(i, 1);
    }

    // Update & Draw Particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.update();
      p.draw();
      if (p.life <= 0) particles.splice(i, 1);
    }

    ctx.globalCompositeOperation = 'source-over';

    // Flash Overlay
    if (flashAlpha > 0) {
      ctx.fillStyle = `rgba(255, 255, 240, ${flashAlpha})`;
      ctx.fillRect(-50, -50, canvas.width + 100, canvas.height + 100);
      flashAlpha -= 0.08;
    }

    ctx.restore();

    if (particles.length > 0 || shockwaves.length > 0 || flashAlpha > 0) {
      requestAnimationFrame(animate);
    } else {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }

  animate();
}

// Initialization
document.addEventListener('DOMContentLoaded', async () => {
  await loadOfflineDatabase(); 
  loadChatHistory(); 
  setupEventListeners(); 
  initVoiceSynthesis(); 
  startIdleCheckLoop();
});

// Voice Synthesis
let availableVoices = [];
function initVoiceSynthesis() { 
  if (!('speechSynthesis' in window)) return; 
  function load() { availableVoices = speechSynthesis.getVoices(); } 
  load(); 
  speechSynthesis.onvoiceschanged = load; 
}

async function speakKanaLine(text) { 
  if (isVoiceMuted || !text) return; 
  if ('speechSynthesis' in window) { 
    const u = new SpeechSynthesisUtterance(text); 
    u.lang = 'ja-JP'; 
    const v = availableVoices.find(v => v.lang && v.lang.startsWith('ja')) || availableVoices[0]; 
    if (v) u.voice = v; 
    try { speechSynthesis.cancel(); speechSynthesis.speak(u); } catch(e) {} 
  } 
}

// Offline DB and Storage
async function loadOfflineDatabase() { 
  try { 
    const res = await fetch('./kana-responses.json'); 
    offlineDatabase = await res.json(); 
  } catch(err) { 
    console.warn('Failed load offline DB', err); 
    offlineDatabase = null; 
  } 
}

function loadChatHistory() { 
  try { 
    const raw = localStorage.getItem(STORAGE_KEY); 
    if (raw) chatHistory = JSON.parse(raw); 
  } catch(e) { 
    chatHistory = []; 
  } 
}

function saveChatHistory(userMessage, kanaData) { 
  chatHistory.push({ timestamp: new Date().toISOString(), user: userMessage, kanaData }); 
  if (chatHistory.length > MAX_HISTORY) chatHistory = chatHistory.slice(-MAX_HISTORY); 
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(chatHistory)); } catch(e) {} 
}

function clearMemory() {
  localStorage.removeItem(STORAGE_KEY);
  chatHistory = [];
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  if (elements.chatBox) elements.chatBox.innerHTML = '';
  if (elements.speechBubble) elements.speechBubble.innerText = "Memory wiped! Who are you again, Mage?";
  if (elements.innerThought) elements.innerThought.innerText = '';
  if (elements.patCount) elements.patCount.innerText = '0';
  if (elements.avatar) elements.avatar.style.filter = 'none';
}

// Idle & Autonomous behaviors
function triggerAutonomousTalk() {
  const idlePrompts = [
    "Chat is so quiet... Are you guys meditating to recover mana? 🧙‍♀️",
    "Hmm... thinking about hot ramen right now... 🍜",
    "Should I practice casting another explosion spell while chat is quiet? 💥",
    "*Fidgets with spell catalyst wand* ...Anyone there? 🔮"
  ];

  const randomSpeech = idlePrompts[Math.floor(Math.random() * idlePrompts.length)];

  const autonomousData = {
    reasoning: "Chat inactive for 25 seconds. Initiating autonomous streamer thought.",
    intent: "AUTONOMOUS_IDLE_TALK",
    emotion: "playful",
    glow_color: "#FF9900",
    speech: randomSpeech,
    speech_ja: "チャットがおとなしいね…みんな魔力回復中なの？",
    simulated_chat: [
      "mage_fan01: Just lurking! 🍿",
      "mod_bot: Chat is peaceful."
    ]
  };

  updateKanaTerminalUI(autonomousData, false, true);
}

function resetIdleTimer() {
  lastActivityTime = Date.now();
}

function startIdleCheckLoop() {
  if (idleTimer) clearInterval(idleTimer);

  idleTimer = setInterval(() => {
    const cinemaModal = document.getElementById('cinema-modal');
    const isCinemaActive = cinemaModal && !cinemaModal.classList.contains('hidden-cinema');

    if (!isCinemaActive && (Date.now() - lastActivityTime >= IDLE_TIMEOUT_MS)) {
      triggerAutonomousTalk();
      resetIdleTimer();
    }
  }, 5000);
}

// Event Listeners Setup
function setupEventListeners() {
  if (elements.sendBtn) {
    elements.sendBtn.addEventListener('click', handleUserSendMessage);
  }

  if (elements.userInput) {
    elements.userInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') handleUserSendMessage();
      else resetIdleTimer();
    });
  }

  const cinemaInput = document.getElementById('cinema-user-input');
  if (cinemaInput) {
    cinemaInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') handleCinemaSendMessage();
    });
  }

  if (elements.headpatBtn) {
    elements.headpatBtn.addEventListener('click', handleHeadpatInteraction);
  }

  if (elements.avatar) {
    elements.avatar.addEventListener('click', handleHeadpatInteraction);
  }

  if (elements.clearBtn) {
    elements.clearBtn.addEventListener('click', clearMemory);
  }

  if (elements.voiceToggleBtn) {
    elements.voiceToggleBtn.addEventListener('click', () => {
      isVoiceMuted = !isVoiceMuted;
      elements.voiceToggleBtn.innerText = isVoiceMuted ? "🔇 Voice: OFF" : "🔊 Voice: ON";
      if (isVoiceMuted && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    });
  }

  document.querySelectorAll('.pill').forEach(pill => {
    pill.addEventListener('click', () => {
      triggerVibration(30);
      const query = pill.getAttribute('data-query');
      
      if (query === 'mad') {
        if (elements.sfxExplosion) {
          elements.sfxExplosion.currentTime = 0;
          elements.sfxExplosion.play().catch(() => {});
        }
        const avatarRect = elements.avatar ? elements.avatar.getBoundingClientRect() : null;
        const x = avatarRect ? avatarRect.left + avatarRect.width / 2 : window.innerWidth / 2;
        const y = avatarRect ? avatarRect.top + avatarRect.height / 2 : window.innerHeight / 2;
        triggerExplosion(x, y);
      }

      if (query && elements.userInput) {
        elements.userInput.value = `#${query}`;
        handleUserSendMessage();
      }
    });
  });
}

// YouTube Link Verification and Helpers
function isYTLink(text) {
  return YT_REGEX.test(text);
}

function extractYTVideoId(text) {
  const match = text.match(YT_REGEX);
  return match ? match[1] : null;
}

async function processYouTubeVideo(ytUrl) {
  const videoId = extractYTVideoId(ytUrl);
  const cleanUrl = videoId ? `https://youtu.be/${videoId}` : ytUrl;

  if (elements.speechBubble) {
    elements.speechBubble.innerText = "Analyzing video link mana signature... 🔍";
  }

  let videoTitle = "";

  try {
    const oembedRes = await fetch(`https://www.youtube.com/oembed?url=${encodeURIComponent(cleanUrl)}&format=json`);
    if (oembedRes.ok) {
      const metadata = await oembedRes.json();
      videoTitle = metadata.title || "";
    }
  } catch (err) {
    console.warn("Could not fetch YouTube metadata offline, fallback to link check:", err);
  }

  const rickrollVideoIds = ['iik25wqIuFo', 'dQw4w9WgXcQ', 'xvFZjo5PgG0', 'oHg5SJYRHA0'];
  const rickrollKeywords = ['rickroll', 'rick roll', 'rick', 'astley', 'never gonna give you up'];
  const explosionKeywords = [
    'explosion', 'explode', 'kaboom', 'detonate', 'nuke', 
    'bomb', 'megumin', 'blast', 'bazooka', 'kablow', 'grenade', 
    'dynamite', 'c4', 'detonation', 'tnt', 'burst'
  ];

  const fullText = `${ytUrl} ${videoTitle}`.toLowerCase();
  const isRickroll = rickrollVideoIds.includes(videoId) || rickrollKeywords.some(kw => fullText.includes(kw));
  const isExplosive = explosionKeywords.some(kw => fullText.includes(kw));

  if (isRickroll) {
    triggerRickrollExplosionCountdown(cleanUrl, videoTitle);
  } else if (isExplosive) {
    triggerExplosionCountdown(cleanUrl, videoTitle);
  } else {
    watchVideoTogether(cleanUrl);
  }
}

function triggerExplosionCountdown(ytUrl, videoTitle = "") {
  let count = 5;

  const initData = {
    reasoning: `Detected high explosion mana in video "${videoTitle || 'link'}"! Initiating chant!`,
    intent: "SPELL_CHANT_INIT",
    emotion: "surprised",
    glow_color: "#FF8800",
    speech: videoTitle 
      ? `O-Ooh?! "${videoTitle}"?! High explosion mana detected! Stand back, Mages... Chanting in 5...` 
      : "O-Ooh?! An explosion video spell?! Stand back, Mages... Chanting spell core in 5...",
    speech_ja: "えっ！？爆発動画の呪文？！みんな、離れて！",
    simulated_chat: [
      `mage_fan01: HIGH MANA EXPLOSION VIDEO DETECTED! 💥`,
      `mod_bot: ⚠️ Target verified.`
    ]
  };

  updateKanaTerminalUI(initData, false, true);

  const timer = setInterval(() => {
    count--;

    if (count > 0) {
      const tickData = {
        reasoning: `Chanting explosion spell... T-minus ${count} seconds!`,
        intent: `COUNTDOWN_${count}`,
        emotion: "surprised",
        glow_color: count === 1 ? "#FF0055" : "#FF4400",
        speech: `Chanting spell... ${count}! 💥`,
        speech_ja: `${count}！`,
        simulated_chat: [`mage_fan01: COUNTDOWN: ${count}! 🔥`]
      };

      updateKanaTerminalUI(tickData, false, true);
    } else {
      clearInterval(timer);

      if (elements.sfxExplosion) {
        elements.sfxExplosion.currentTime = 0;
        elements.sfxExplosion.play().catch(err => console.warn("Audio blocked:", err));
      }

      const avatarRect = elements.avatar ? elements.avatar.getBoundingClientRect() : null;
      const x = avatarRect ? avatarRect.left + avatarRect.width / 2 : window.innerWidth / 2;
      const y = avatarRect ? avatarRect.top + avatarRect.height / 2 : window.innerHeight / 2;
      triggerExplosion(x, y);

      const kaboomData = {
        reasoning: "Explosion video chant complete! Maximum mana release!",
        intent: "EXPLOSION_SPELL",
        emotion: "shocked",
        glow_color: "#FF0000",
        speech: "KABOOOOM! 💥 EKUSUPUROSHON! What an epic explosion video!",
        speech_ja: "エクスプロージョン！！💥 最高の爆発動画だったよ！",
        simulated_chat: [
          "mage_fan01: KABOOOOOM! BEST VIDEO EVER 💥💥💥",
          "mod_bot: ⚠️ Mana core cooling down."
        ]
      };

      saveChatHistory(`[YouTube Explosion Link]: ${ytUrl}`, kaboomData);
      updateKanaTerminalUI(kaboomData, false, true);
    }
  }, 1000);
}

function triggerRickrollExplosionCountdown(ytUrl, videoTitle = "") {
  let count = 6;

  const initData = {
    reasoning: `DETECTED RICKROLL! Video [${videoTitle || ytUrl}]! Outrage sequence initiated!`,
    intent: "RICKROLL_DETECTED",
    emotion: "shocked",
    glow_color: "#FF0033",
    speech: "W-WAIT?! Is that Rick Astley?! DID YOU JUST RICKROLL ME, MAGE?! DETONATING CHANT IN 5...!! 😡💥",
    speech_ja: "ちょっと待って？！リックロール？！騙したなー！爆発させてやる！",
    simulated_chat: [
      `mage_fan01: KANA GOT RICKROLLED LMAO 🕺💥`,
      `mod_bot: ⚠️ CRITICAL ANGER MANA LEVEL!`
    ]
  };

  updateKanaTerminalUI(initData, false, true);

  const timer = setInterval(() => {
    count--;

    if (count > 0) {
      const tickData = {
        reasoning: `Chanting rage spell... T-minus ${count} seconds!`,
        intent: `COUNTDOWN_${count}`,
        emotion: "angry",
        glow_color: count === 1 ? "#FF0000" : "#FF2200",
        speech: `NEVER GONNA GIVE YOU UP?! TAKE THIS... ${count}! 💥`,
        speech_ja: `${count}！`,
        simulated_chat: [`mage_fan01: KABOOM IN ${count}! 🔥`]
      };

      updateKanaTerminalUI(tickData, false, true);
    } else {
      clearInterval(timer);

      if (elements.sfxExplosion) {
        elements.sfxExplosion.currentTime = 0;
        elements.sfxExplosion.play().catch(err => console.warn("Audio blocked:", err));
      }

      const avatarRect = elements.avatar ? elements.avatar.getBoundingClientRect() : null;
      const x = avatarRect ? avatarRect.left + avatarRect.width / 2 : window.innerWidth / 2;
      const y = avatarRect ? avatarRect.top + avatarRect.height / 2 : window.innerHeight / 2;
      triggerExplosion(x, y);

      const kaboomData = {
        reasoning: "Rickroll revenge explosion executed!",
        intent: "EXPLOSION_SPELL",
        emotion: "furious",
        glow_color: "#FF0000",
        speech: "EKUSUPUROSHON! 💥 DON'T EVER RICKROLL AN EXPLOSION MAGE AGAIN! 💥🔥",
        speech_ja: "エクスプロージョン！！💥 もう二度と騙すなー！",
        simulated_chat: [
          "mage_fan01: RIP RICK ASTLEY 💥💥💥",
          "mod_bot: ⚠️ Rickroll threat eliminated."
        ]
      };

      saveChatHistory(`[Rickroll Link]: ${ytUrl}`, kaboomData);
      updateKanaTerminalUI(kaboomData, false, true);
    }
  }, 1000);
}

// User Message Handler
async function handleUserSendMessage() {
  const query = elements.userInput.value.trim();
  if (!query) return;

  resetIdleTimer();
  elements.userInput.value = '';

  if (isYTLink(query)) {
    processYouTubeVideo(query);
    return;
  }

  if (watchCommentaryInterval) {
    clearInterval(watchCommentaryInterval);
  }

  if (elements.speechBubble) elements.speechBubble.innerText = "Kana is thinking... 🤔";

  const cinemaModal = document.getElementById('cinema-modal');
  const isWatching = cinemaModal && !cinemaModal.classList.contains('hidden-cinema');

  const promptToSend = isWatching 
    ? `[Context: You are currently watching a video in Cinema Mode with the viewer]. The viewer says: "${query}"` 
    : query;

  const responseData = await sendToKanaServer(promptToSend);
  
  saveChatHistory(query, responseData);
  updateKanaTerminalUI(responseData, true, true);
}

// Cinema Mode & Watch Party Handlers
function watchVideoTogether(ytUrl) {
  const videoId = extractYTVideoId(ytUrl);
  if (!videoId) return;

  const embedUrl = `https://www.youtube.com/embed/${videoId}?autoplay=1`;
  const playerFrame = document.getElementById('youtube-player');
  const cinemaModal = document.getElementById('cinema-modal');

  if (playerFrame && cinemaModal) {
    playerFrame.src = embedUrl;
    cinemaModal.classList.remove('hidden-cinema');
  }

  if (watchCommentaryInterval) clearInterval(watchCommentaryInterval);

  const liveCommentaryPool = [
    { speech: "Oooh! Look at that part, Mage! So cool~! ✨", emotion: "happy", glow: "#00E5FF" },
    { speech: "Wait, wait, wait... what is happening right now?! 🤯", emotion: "surprised", glow: "#FF9900" },
    { speech: "Hehe! This stream watch party is awesome! 🍿", emotion: "happy", glow: "#00FF66" },
    { speech: "Whoa, did you see that move?! I want to cast a spell like that! 💥", emotion: "excited", glow: "#FF0055" }
  ];

  let commentaryIndex = 0;

  const watchingData = {
    reasoning: `Watching YouTube video [${videoId}] together with Mage!`,
    intent: "WATCH_TOGETHER",
    emotion: "happy",
    glow_color: "#00E5FF",
    speech: "Oooh! Grab your popcorn, Mage! Let's watch this together~! 🍿✨",
    speech_ja: "わーい！一緒に見ようね、魔導士さん！",
    simulated_chat: [
      "mage_fan01: MOVIE NIGHT WITH KANA! 🍿✨",
      "mod_bot: ℹ️ Stream watch party active."
    ]
  };

  updateKanaTerminalUI(watchingData, false, true);

  watchCommentaryInterval = setInterval(() => {
    const comment = liveCommentaryPool[commentaryIndex % liveCommentaryPool.length];
    commentaryIndex++;

    const reactionData = {
      reasoning: `Kana commenting on live video playback...`,
      intent: "WATCH_PARTY_COMMENTARY",
      emotion: comment.emotion,
      glow_color: comment.glow,
      speech: comment.speech,
      simulated_chat: [
        `mage_fan01: ${comment.speech.toUpperCase()} 😂`,
        `mod_bot: ℹ️ Stream watch party active.`
      ]
    };

    updateKanaTerminalUI(reactionData, false, true);
  }, 8000);
}

async function handleCinemaSendMessage() {
  const inputEl = document.getElementById('cinema-user-input');
  const cinemaChat = document.getElementById('cinema-chat-messages');
  if (!inputEl) return;

  const userQuery = inputEl.value.trim();
  if (!userQuery) return;

  resetIdleTimer();
  inputEl.value = '';

  if (cinemaChat) {
    const userMsgP = document.createElement('p');
    userMsgP.innerHTML = `<span>viewer_mage:</span> ${userQuery}`;
    cinemaChat.appendChild(userMsgP);
    cinemaChat.scrollTop = cinemaChat.scrollHeight;
  }

  if (watchCommentaryInterval) {
    clearInterval(watchCommentaryInterval);
  }

  const cinemaSpeech = document.getElementById('cinema-speech-bubble');
  if (cinemaSpeech) cinemaSpeech.innerText = "Kana is thinking... 🤔";

  try {
    const promptWithContext = `[Context: Watching YouTube video in Cinema Mode]. Viewer asks: "${userQuery}"`;
    const responseData = await sendToKanaServer(promptWithContext);

    updateKanaTerminalUI(responseData, true, true);
  } catch (err) {
    console.error("Error responding in Cinema Chat:", err);
  }
}

function closeCinema() {
  const cinemaModal = document.getElementById('cinema-modal');
  const playerFrame = document.getElementById('youtube-player');

  if (cinemaModal) cinemaModal.classList.add('hidden-cinema');
  if (playerFrame) playerFrame.src = "";

  if (watchCommentaryInterval) {
    clearInterval(watchCommentaryInterval);
    watchCommentaryInterval = null;
  }
}

// Regex Intent & Offline Matching
function parseRegexIntent(text) {
  const query = text.toLowerCase().trim();

  if (/^(hi|hello|hey|yo|kon-kana)\b/i.test(query)) {
    return {
      reasoning: "Detected viewer greeting.",
      intent: "GREETING",
      emotion: "happy",
      glow_color: "#00E5FF",
      speech: "Kon-Kana~! Welcome to the stream, Mage!",
      speech_ja: "こんかな～！配信へようこそ、魔導士さん！",
      simulated_chat: ["mage_fan01: KON-KANA~! 💥", "mod_bot: Welcome to chat!"]
    };
  }

  if (/how old|your age/i.test(query)) {
    return {
      reasoning: "Viewer asking about age.",
      intent: "ASK_AGE",
      emotion: "goofy",
      glow_color: "#FFB700",
      speech: "Age is just a number when you wield eternal explosion magic!",
      speech_ja: "爆発魔法に年齢なんて関係ないよ！",
      simulated_chat: ["mage_fan01: ETERNAL MAGE KANA 🔥"]
    };
  }

  if (/do you (like|know|think about) (.+)/i.test(query)) {
    const match = query.match(/do you (like|know|think about) (.+)/i);
    const topic = match ? match[2] : "that";
    return {
      reasoning: `Extracted intent topic: ${topic}`,
      intent: "OPINION",
      emotion: "excited",
      glow_color: "#FF5500",
      speech: `Oh, ${topic}? If it doesn't detonate, it's pretty cool I guess!`,
      speech_ja: `${topic}？爆発しないなら、まあ格好いいんじゃない！`,
      simulated_chat: [`mage_fan01: ${topic.toUpperCase()} IS CANON NOW LMAO`]
    };
  }

  return null;
}

function generateDynamicFallback(userMessage) {
  const words = userMessage.split(/\s+/).filter(w => w.length > 3);
  const keyword = words[Math.floor(Math.random() * words.length)] || "that";

  const templates = [
    `Did someone say ${keyword}? Sounds like a job for explosion magic! 💥`,
    `Hmm, ${keyword}? Interesting... but can it survive a fireball? 🔥`,
    `I don't have time to discuss ${keyword}, I'm busy managing the stream!`
  ];

  const selectedSpeech = templates[Math.floor(Math.random() * templates.length)];

  return {
    reasoning: `Generated dynamic template fallback using keyword: ${keyword}`,
    intent: "GENERAL_CHAT_FALLBACK",
    emotion: "playful",
    glow_color: "#FF9900",
    speech: selectedSpeech,
    speech_ja: "よく分からないけど、爆発魔法で吹き飛ばしちゃおう！",
    simulated_chat: [
      `mage_fan01: ${keyword.toUpperCase()} KABOOM! 💥`,
      "mod_bot: Chat moving fast."
    ]
  };
}

function matchOfflineResponse(userQuery) {
  if (!userQuery) return offlineDatabase?.[0] || null;
  const query = userQuery.toLowerCase().trim();

  if (offlineDatabase && Array.isArray(offlineDatabase)) {
    const directMatch = offlineDatabase.find(item => 
      item.query_trigger && query.includes(item.query_trigger.toLowerCase())
    );
    if (directMatch) {
      return {
        reasoning: directMatch.reasoning || `Matched direct trigger: ${directMatch.query_trigger}`,
        intent: directMatch.intent,
        emotion: directMatch.emotion,
        glow_color: directMatch.glow_color || "#00E5FF",
        speech: directMatch.speech,
        speech_ja: directMatch.speech_ja,
        simulated_chat: directMatch.simulated_chat || []
      };
    }

    const keywordMatch = offlineDatabase.find(item => 
      item.query_trigger && query.split(/\s+/).some(word => word === item.query_trigger.toLowerCase())
    );
    if (keywordMatch) {
      return {
        reasoning: keywordMatch.reasoning || `Matched keyword trigger: ${keywordMatch.query_trigger}`,
        intent: keywordMatch.intent,
        emotion: keywordMatch.emotion,
        glow_color: keywordMatch.glow_color || "#00E5FF",
        speech: keywordMatch.speech,
        speech_ja: keywordMatch.speech_ja,
        simulated_chat: keywordMatch.simulated_chat || []
      };
    }
  }

  const regexResult = parseRegexIntent(query);
  if (regexResult) return regexResult;

  return generateDynamicFallback(query);
}

async function sendToKanaServer(userMessage) {
  try {
    const res = await fetch('/api/kana', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: userMessage })
    });

    if (!res.ok) throw new Error(`Server status ${res.status}`);
    return await res.json();
  } catch (err) {
    console.warn("Backend local server unreachable. Performing in-browser match.", err);
    return matchOfflineResponse(userMessage);
  }
}

// Headpat Interaction Engine
function handleHeadpatInteraction() {
  triggerVibration([40, 50, 40]);
  resetIdleTimer();

  if (elements.sfxHeadpat) {
    elements.sfxHeadpat.currentTime = 0;
    elements.sfxHeadpat.play().catch(() => {});
  }

  const currentPats = parseInt(elements.patCount ? elements.patCount.innerText || '0' : '0') + 1;
  if (elements.patCount) {
    elements.patCount.innerText = currentPats;
  }

  const cycleStage = currentPats % 5;
  const glowColors = {
    1: '#FFB700',
    2: '#FF8800',
    3: '#FF4400',
    4: '#FF0055'
  };

  if (cycleStage === 0) {
    if (elements.avatar) elements.avatar.style.filter = 'none';

    if (elements.sfxExplosion) {
      elements.sfxExplosion.currentTime = 0;
      elements.sfxExplosion.play().catch(err => console.warn("Audio blocked by browser:", err));
    }

    const avatarRect = elements.avatar ? elements.avatar.getBoundingClientRect() : null;
    const x = avatarRect ? avatarRect.left + avatarRect.width / 2 : window.innerWidth / 2;
    const y = avatarRect ? avatarRect.top + avatarRect.height / 2 : window.innerHeight / 2;

    triggerExplosion(x, y);

    const kaboomData = {
      reasoning: `Overheating spell core detonation at tap #${currentPats}!`,
      intent: "EXPLOSION_SPELL",
      emotion: "shocked",
      glow_color: "#FF0000",
      speech: "KABOOOOM! 💥 T-Too many headpats, Mage! My mana core detonated!",
      speech_ja: "きゃー！なでなでしすぎだよ、魔導士さん！爆発しちゃう！",
      simulated_chat: [
        `mage_fan01: KANA DETONATED AT ${currentPats} PATS LOL 💥💥`,
        "mod_bot: ⚠️ Emergency cooling system activated."
      ]
    };

    saveChatHistory("[Overheated Headpat]", kaboomData);
    updateKanaTerminalUI(kaboomData, false, true);

  } else {
    const currentColor = glowColors[cycleStage] || '#FF9900';

    if (elements.avatar) {
      elements.avatar.src = `./emotion/pured-and-affectionated.gif`;

      const glowBlur = cycleStage * 15;
      elements.avatar.style.filter = `drop-shadow(0 0 ${glowBlur}px ${currentColor}) drop-shadow(0 0 ${Math.floor(glowBlur / 2)}px ${currentColor})`;
      elements.avatar.style.transition = 'filter 0.2s ease-in-out';
    }

    if (elements.glowTag) {
      elements.glowTag.innerText = currentColor;
    }

    const warningSpeeches = [
      "E-Eh? N-Nani? That feels nice, but be careful...",
      "W-Wait, Mage! My mana core is warming up!",
      "H-Hey! Stop! I'm reaching critical charge level!",
      "WARNING! CRITICAL OVERHEAT! ONE MORE TAP AND I'LL DETONATE!"
    ];

    const chargeData = {
      reasoning: `Mana core overheating... Cycle charge level ${cycleStage * 25}%`,
      intent: `CHARGE_STAGE_${cycleStage}`,
      emotion: cycleStage > 2 ? "surprised" : "happy",
      glow_color: currentColor,
      speech: warningSpeeches[cycleStage - 1],
      speech_ja: "あ、ちょっと！熱くなってきちゃった...！",
      simulated_chat: [
        `mage_fan01: Overheat level ${cycleStage}/5! 🔥`
      ]
    };

    saveChatHistory("[Headpat]", chargeData);
    updateKanaTerminalUI(chargeData, false, true);

    setTimeout(() => {
      if (elements.avatar && chargeData.emotion && !elements.avatar.src.includes('shocked')) {
        elements.avatar.src = `./emotion/${chargeData.emotion}.webp`;
      }
    }, 2000);
  }
}

// UI Rendering and Animation Loop
function renderSimulatedChat(messages) {
  if (!elements.chatBox || !Array.isArray(messages)) return;

  messages.forEach(msg => {
    const li = document.createElement('li');
    li.className = 'chat-line';
    li.innerText = msg;
    elements.chatBox.appendChild(li);
  });

  const MAX_CHAT_LIMIT = 12;
  while (elements.chatBox.children.length > MAX_CHAT_LIMIT) {
    elements.chatBox.removeChild(elements.chatBox.firstChild);
  }

  elements.chatBox.scrollTop = elements.chatBox.scrollHeight;
}

function updateKanaTerminalUI(data, isChatResponse = true, shouldSpeak = true) {
  if (!data) return;

  const currentIntent = (data.intent || '').toUpperCase();
  const currentEmotion = (data.emotion || '').toLowerCase();

  if (isChatResponse) {
    const playSFX = (audioEl) => {
      if (!audioEl) return;
      audioEl.currentTime = 0;
      audioEl.play().catch(err => console.warn("Audio playback blocked by browser.", err));
    };

    const explosiveIntents = ['REJECT_INAPPROPRIATE_CONTENT', 'REPORT_AND_BLOCK', 'EXPLOSION_SPELL'];
    const angryEmotions = ['angry', 'mad', 'shocked', 'furious'];

    if (explosiveIntents.includes(currentIntent) || angryEmotions.includes(currentEmotion)) {
      const avatarRect = elements.avatar ? elements.avatar.getBoundingClientRect() : null;
      const x = avatarRect ? avatarRect.left + avatarRect.width / 2 : window.innerWidth / 2;
      const y = avatarRect ? avatarRect.top + avatarRect.height / 2 : window.innerHeight / 2;

      playSFX(elements.sfxExplosion);
      triggerExplosion(x, y);
    }

    switch (currentIntent) {
      case 'REJECT_INAPPROPRIATE_CONTENT':
        playSFX(elements.sfxBanned);
        break;
      case 'DECLINE_ROMANTIC_ADVANCE':
        playSFX(elements.sfxRejected);
        break;
      case 'REPORT_AND_BLOCK':
        playSFX(elements.sfxBlocked);
        break;
      default:
        const goofyEmotions = ['goofy', 'surprised', 'teasing', 'confused', 'playful', 'shocked'];
        if (goofyEmotions.includes(currentEmotion)) {
          playSFX(elements.sfxReaction);
        }
        break;
    }
  }

  if (data.emotion && (!elements.avatar || !elements.avatar.src.includes('pured-and-affectionated.gif'))) {
    const avatarPath = `./emotion/${data.emotion}.webp`;

    if (elements.avatar) {
      elements.avatar.src = avatarPath;
      elements.avatar.alt = `Kana (${data.emotion})`;
      elements.avatar.onerror = () => {
        elements.avatar.src = './emotion/happy.webp';
        elements.avatar.onerror = null;
      };
    }

    const miniAvatar = document.getElementById('kana-mini-avatar');
    if (miniAvatar) {
      miniAvatar.src = avatarPath;
      miniAvatar.onerror = () => {
        miniAvatar.src = './emotion/happy.webp';
        miniAvatar.onerror = null;
      };
    }
  }

  if (elements.intentTag && data.intent) elements.intentTag.innerText = data.intent;
  if (elements.glowTag && data.glow_color) elements.glowTag.innerText = data.glow_color;

  if (data.speech) {
    if (elements.speechBubble) elements.speechBubble.innerText = data.speech;

    const cinemaSpeech = document.getElementById('cinema-speech-bubble');
    if (cinemaSpeech) cinemaSpeech.innerText = data.speech;
  }

  if (shouldSpeak) {
    speakKanaLine(data.speech_ja || data.speech);
  }
  
  if (elements.innerThought && data.reasoning) {
    elements.innerThought.innerText = `[Inner Thought]: ${data.reasoning}`;
  }

  if (elements.terminalCard && data.glow_color) {
    elements.terminalCard.style.borderColor = data.glow_color;
    elements.terminalCard.style.boxShadow = `0 0 20px ${data.glow_color}44`;
  }

  if (data.simulated_chat) {
    renderSimulatedChat(data.simulated_chat);

    const cinemaChat = document.getElementById('cinema-chat-messages');
    if (cinemaChat) {
      data.simulated_chat.forEach(msg => {
        const p = document.createElement('p');
        p.innerHTML = msg.includes(':') 
          ? `<span>${msg.split(':')[0]}:</span> ${msg.split(':').slice(1).join(':')}`
          : msg;
        cinemaChat.appendChild(p);
      });
      cinemaChat.scrollTop = cinemaChat.scrollHeight;
    }
  }
}

// Global Window Exports for HTML events
window.handleCinemaSendMessage = handleCinemaSendMessage;
window.closeCinema = closeCinema;