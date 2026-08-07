require('dotenv').config();
const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());

// Load system meta-prompt on server start
let systemPromptConfig = {};
try {
  const promptPath = path.join(__dirname, 'astra-prompt.json');
  systemPromptConfig = JSON.parse(fs.readFileSync(promptPath, 'utf8'));
  console.log('✅ Loaded astra-prompt.json successfully.');
} catch (err) {
  console.warn('⚠️ Warning: Could not load astra-prompt.json:', err.message);
}

// -------------------------------------------------------------
// 1. GEMINI API ROUTE DEFINITION
// -------------------------------------------------------------
app.post('/api/astra', async (req, res) => {
  const { message } = req.body;
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    console.error("❌ GEMINI_API_KEY is missing in .env file.");
    return res.status(500).json({ error: 'GEMINI_API_KEY is not configured in .env' });
  }

    // Change 'gemini-2.0-flash' to 'gemini-2.0-flash-lite'
   const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent?key=${apiKey}`;

  const payload = {
    systemInstruction: {
      parts: [{ text: typeof systemPromptConfig === 'string' ? systemPromptConfig : JSON.stringify(systemPromptConfig) }]
    },
    contents: [
      {
        role: 'user',
        parts: [{ text: message || 'Kon-Astra~!' }]
      }
    ],
    generationConfig: {
      responseMimeType: 'application/json',
      temperature: 0.7
    }
  };

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const data = await response.json();

    if (!response.ok) {
      console.error("❌ Gemini API Response Error:", data);
      return res.status(response.status).json({ 
        error: data.error?.message || 'Gemini API Error',
        status: response.status 
      });
    }

    if (data.candidates && data.candidates[0]?.content?.parts[0]?.text) {
      const rawText = data.candidates[0].content.parts[0].text;
      try {
        const parsedResponse = JSON.parse(rawText);
        return res.json(parsedResponse);
      } catch (parseErr) {
        console.error("⚠️ Failed to parse response content as JSON:", rawText);
        return res.status(500).json({ error: "Model returned invalid JSON structure.", raw: rawText });
      }
    }

    res.status(500).json({ error: 'Invalid payload structure from Gemini', raw: data });
  } catch (err) {
    console.error('❌ Server Internal Error:', err);
    res.status(500).json({ error: err.message });
  }
});

// -------------------------------------------------------------
// 2. SERVE STATIC FRONTEND FILES
// -------------------------------------------------------------
app.use(express.static(path.join(__dirname, '.')));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`🚀 Astra Terminal Server running on http://localhost:${PORT}`));