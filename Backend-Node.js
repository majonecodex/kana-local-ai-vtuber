// Express endpoint receiving a YouTube URL from the user
app.post('/api/generate-kana-reactions', async (req, res) => {
  const { youtubeUrl } = req.body;

  const prompt = `
    Watch this YouTube video and generate a reaction commentary script for Kana, an enthusiastic explosion mage.
    Return ONLY a raw JSON array of objects with the following keys:
    - timestamp: in MM:SS format
    - emotion: choosing from [happy, excited, curious, surprised, shocked, thinking, playful, angry]
    - text: Kana's short in-character dialogue (1-2 sentences)

    Focus on high-energy or funny moments in the video.
  `;

  try {
    // Send YouTube URL directly to Gemini Flash
    const response = await geminiModel.generateContent([
      prompt,
      { fileData: { fileUri: youtubeUrl, mimeType: 'video/mp4' } }
    ]);

    const reactionScript = JSON.parse(response.response.text());
    res.json({ success: true, reactions: reactionScript });
  } catch (error) {
    res.status(500).json({ error: 'Failed to generate reaction script' });
  }
});