import express from 'express';
import path from 'path';
import fs from 'fs/promises';
import cors from 'cors';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));

async function getOfflineDatabase() {
  try {
    const data = await fs.readFile(path.join(__dirname, 'kana-responses.json'), 'utf-8');
    return JSON.parse(data);
  } catch (e) {
    console.error('Error loading kana-responses.json:', e);
    return null;
  }
}

// Terminal API Endpoint
app.post('/api/kana', async (req, res) => {
  const { message } = req.body;
  const db = await getOfflineDatabase();

  if (!message || !db) {
    return res.json({
      reasoning: 'No query or DB unavailable',
      intent: 'GENERAL_CHAT_RESPONSE',
      emotion: 'happy',
      glow_color: '#FF9900',
      speech: 'Kon-Kana~!'
    });
  }

  const query = String(message).toLowerCase();
  
  // Search intent_rules if available, else fallback
  const rules = db.intent_rules || [];
  const matchedRule = rules.find(rule => 
    rule.keywords && rule.keywords.some(kw => query.includes(kw.toLowerCase()))
  );

  if (matchedRule) {
    return res.json(matchedRule);
  }

  // Fallback
  res.json({
    reasoning: 'Fallback response triggered.',
    intent: 'GENERAL_CHAT_FALLBACK',
    emotion: 'playful',
    glow_color: '#FF9900',
    speech: `Did someone say "${message.split(' ')[0]}"? Sounds like a job for explosion magic! 💥`
  });
});

// Single-page application route fallback
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`\n💥 Kana Terminal Server active at http://localhost:${PORT}`);
});