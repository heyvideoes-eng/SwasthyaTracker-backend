import { Router } from 'express';
import { logger } from '../services/logger';

const router = Router();

router.post('/', async (req, res) => {
  try {
    const { messages } = req.body;
    
    // Validate we have messages and an API key
    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: 'Invalid or missing messages payload.' });
    }

    if (!process.env.ANTHROPIC_API_KEY) {
      return res.status(500).json({ error: 'Anthropic API key is missing from environment. Add ANTHROPIC_API_KEY to your .env file.' });
    }

    // Direct REST API fetch to Claude (Anthropic Messages API)
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
        'content-type': 'application/json'
      },
      body: JSON.stringify({
        model: 'claude-3-haiku-20240307', // fast, instant responses
        max_tokens: 1024,
        messages: messages,
        system: "You are the SwasthyaTracker AI assistant. Your goal is to provide concise, instant health tracking advice. Keep responses extremely helpful, empathetic, and under 3 sentences for instant reading."
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      logger.error(`Anthropic API error: ${response.status} ${errorText}`);
      return res.status(response.status).json({ error: 'Failed to fetch AI response' });
    }

    const data = await response.json();
    return res.json({ response: (data as any).content[0].text });
  } catch (error) {
    logger.error(`Error querying Anthropic API: ${error}`);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

export default router;
