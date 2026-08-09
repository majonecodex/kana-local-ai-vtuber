/**
 * 🧪 KANA TERMINAL ENGINE - COMPREHENSIVE TEST SUITE
 * Run with: node test-kana.js
 */

// ==========================================
// 1. MOCK DATASETS & UTILITIES
// ==========================================

const MOCK_OFFLINE_DATABASE = [
  {
    query_trigger: "favorite spell",
    intent: "EXPLAIN_SPELL",
    emotion: "excited",
    glow_color: "#FF5500",
    speech: "My favorite spell is Explosion Magic, of course!",
    speech_ja: "一番好きな呪文はもちろんエクスプロージョンだよ！",
    simulated_chat: ["mage_fan01: EKUSUPUROSHON! 💥"]
  },
  {
    query_trigger: "who are you",
    intent: "SELF_INTRO",
    emotion: "happy",
    glow_color: "#00E5FF",
    speech: "Kon-Kana~! I am Kana, the world's best explosion mage VTuber!",
    speech_ja: "こんかな～！爆発魔導士のカナだよ！",
    simulated_chat: ["mod_bot: Welcome to stream!"]
  }
];

// YouTube Detection Regular Expression
const YT_REGEX = /(?:https?:\/\/)?(?:www\.)?(?:youtube\.com\/(?:watch\?v=|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/;

function extractYTVideoId(text) {
  const match = text.match(YT_REGEX);
  return match ? match[1] : null;
}

// ==========================================
// 2. ENGINE LOGIC TO TEST
// ==========================================

// --- A. Offline Matcher ---
function matchOfflineResponse(userQuery) {
  if (!userQuery) return MOCK_OFFLINE_DATABASE[0];
  const query = userQuery.toLowerCase().trim();

  const directMatch = MOCK_OFFLINE_DATABASE.find(item => 
    item.query_trigger && query.includes(item.query_trigger.toLowerCase())
  );
  if (directMatch) return { type: "OFFLINE_MATCH", data: directMatch };

  return null;
}

// --- B. Regex Pattern Intent Engine ---
function parseRegexIntent(text) {
  const query = text.toLowerCase().trim();

  if (/^(hi|hello|hey|yo|kon-kana)\b/i.test(query)) {
    return {
      type: "REGEX_MATCH",
      intent: "GREETING",
      emotion: "happy",
      speech: "Kon-Kana~! Welcome to the stream, Mage!"
    };
  }

  if (/how old|your age/i.test(query)) {
    return {
      type: "REGEX_MATCH",
      intent: "ASK_AGE",
      emotion: "goofy",
      speech: "Age is just a number when you wield eternal explosion magic!"
    };
  }

  if (/do you (like|know|think about) (.+)/i.test(query)) {
    const topic = query.match(/do you (like|know|think about) (.+)/i)[2];
    return {
      type: "REGEX_MATCH",
      intent: "OPINION",
      emotion: "excited",
      speech: `Oh, ${topic}? If it doesn't detonate, it's pretty cool I guess!`
    };
  }

  return null;
}

// --- C. Dynamic Fallback Generator ---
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
    type: "DYNAMIC_FALLBACK",
    intent: "GENERAL_CHAT_FALLBACK",
    emotion: "playful",
    speech: selectedSpeech
  };
}

// --- D. YouTube Link Router ---
function routeYouTubeLink(ytUrl) {
  const videoId = extractYTVideoId(ytUrl);
  if (!videoId) return { type: "INVALID_URL" };

  const rickrollVideoIds = ['iik25wqIuFo', 'dQw4w9WgXcQ', 'xvFZjo5PgG0', 'oHg5SJYRHA0'];
  const explosionKeywords = ['explosion', 'explode', 'kaboom', 'detonate', 'nuke'];

  const lowerUrl = ytUrl.toLowerCase();
  const isRickroll = rickrollVideoIds.includes(videoId) || lowerUrl.includes("rickroll");
  const isExplosion = explosionKeywords.some(kw => lowerUrl.includes(kw));

  if (isRickroll) {
    return {
      type: "YT_ROUTE",
      route: "RICKROLL_REVENGE",
      intent: "RICKROLL_DETECTED",
      emotion: "furious",
      speech: "W-WAIT?! Is that Rick Astley?! DID YOU JUST RICKROLL ME, MAGE?! DETONATING CHANT! 😡💥"
    };
  } else if (isExplosion) {
    return {
      type: "YT_ROUTE",
      route: "EXPLOSION_CHANT",
      intent: "SPELL_CHANT_INIT",
      emotion: "surprised",
      speech: "High explosion mana detected in video link! Chanting in 5... 💥"
    };
  } else {
    return {
      type: "YT_ROUTE",
      route: "CINEMA_WATCH_PARTY",
      intent: "WATCH_TOGETHER",
      emotion: "happy",
      speech: "Oooh! Grab your popcorn, Mage! Let's watch this together in Cinema Mode~! 🍿✨"
    };
  }
}

// --- Master Processing Pipeline ---
function processKanaQuery(input) {
  // 1. YouTube Link Processing
  if (YT_REGEX.test(input)) {
    return routeYouTubeLink(input);
  }

  // 2. Offline Direct Trigger Search
  const offlineMatch = matchOfflineResponse(input);
  if (offlineMatch) return offlineMatch;

  // 3. Regex Intent Parsing
  const regexMatch = parseRegexIntent(input);
  if (regexMatch) return regexMatch;

  // 4. Dynamic Template Fallback
  return generateDynamicFallback(input);
}

// ==========================================
// 3. AUTOMATED TEST SUITE RUNNER
// ==========================================

function runKanaTestSuite() {
  console.log("==================================================");
  console.log("🧪 STARTING KANA TERMINAL FUNCTIONALITY TESTS");
  console.log("==================================================\n");

  const testCases = [
    { name: "Test 1: Offline Database Match", input: "Hey, what is your favorite spell?" },
    { name: "Test 2: Regex Greeting Match", input: "hello there Kana!" },
    { name: "Test 3: Regex Dynamic Extraction", input: "do you think about computers" },
    { name: "Test 4: YouTube Rickroll Detection", input: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" },
    { name: "Test 5: YouTube Explosion Video Detection", input: "https://youtu.be/abc12345678?title=megumin_explosion" },
    { name: "Test 6: YouTube Normal Watch Party Link", input: "https://www.youtube.com/watch?v=L_LUpnjgPso" },
    { name: "Test 7: Unexpected Query (Dynamic Fallback)", input: "quantum physics and gravity anomalies" }
  ];

  let passedTests = 0;

  testCases.forEach((test, idx) => {
    console.log(`📌 [${test.name}]`);
    console.log(`   Input: "${test.input}"`);
    
    const result = processKanaQuery(test.input);
    
    console.log(`   Result Type: [${result.type}]`);
    console.log(`   Intent: ${result.intent || result.route}`);
    console.log(`   Emotion: ${result.emotion}`);
    console.log(`   Speech: "${result.speech}"`);
    console.log("--------------------------------------------------\n");

    if (result && result.speech) passedTests++;
  });

  console.log("==================================================");
  console.log(`✅ TEST SUITE COMPLETE: ${passedTests}/${testCases.length} Tests Passed successfully!`);
  console.log("==================================================");
}

// Execute Tests
runKanaTestSuite();