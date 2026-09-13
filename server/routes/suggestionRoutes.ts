import { Router, Request, Response } from 'express';
import { Type, ThinkingLevel } from '@google/genai';
import { getGeminiClient } from '../services/gemini';
import { db } from '../db';
import { generateSuggestionsSchema } from '../../src/schemas/validation';

export const suggestionRouter = Router();

// AI evening activity suggestions generator via Gemini Flash
suggestionRouter.post('/suggestions/generate', async (req: Request, res: Response) => {
  const validation = generateSuggestionsSchema.safeParse(req.body);
  if (!validation.success) {
    const firstError = validation.error.issues[0]?.message || 'Invalid input query';
    return res.status(400).json({ error: firstError, details: validation.error.issues });
  }

  const { category, city, vibe, scope } = validation.data;

  const targetScope = scope || 'city';
  const targetCategory = category || 'movies';
  const targetCity = city || 'New York';
  const targetVibe = vibe || 'chill';

  const ai = getGeminiClient();

  if (ai) {
    try {
      let scopeInstructions = '';
      if (targetScope === 'home') {
        scopeInstructions = `CRITICAL CONSTRAINT: The user is STAYING AT HOME tonight (Scope: At Home).
STRICTLY FORBIDDEN: Do NOT suggest live music gigs, live concerts, bars, clubs, public restaurants, theater venues, or going out.
Instead, suggest immersive, fun, and relaxing at-home experiences (e.g. cozy blanket forts, cooking handmade pasta or skillet pizza from scratch, complete vinyl record listening in the dark, DIY craft mocktails, cooperative gaming, book sprints, or balcony stargazing).
The 'venueOrPlace' field MUST be a home space like "Living Room Fort", "Kitchen Island", "Cozy Reading Armchair", "Balcony by Starlight", "Bedroom Studio", "Listening Nook", or "Bath & Candles".`;
      } else if (targetScope === 'worldwide') {
        scopeInstructions = `The user is looking for Worldwide ideas (universal, global shared evening experiences accessible from anywhere across the globe).
Focus on global trends, worldwide livestreams (Boiler Room, Cercle, Tiny Desk), international recipes to cook tonight, global anime simulcasts, dark sky celestial watches (meteor showers, ISS transits), or online tournaments (blitz chess, Jackbox).
The 'venueOrPlace' field can be "Worldwide Stream", "Kitchen Anywhere", "Open Sky Worldwide", or "Discord Party".`;
      } else {
        scopeInstructions = `The user is exploring their city (${targetCity}) for tonight.
Suggest specific real or plausible place names in ${targetCity} (like underground jazz clubs, indie concerts, speakeasies, ramen counters, artisanal pizzerias, indie cinemas, rooftop bars, comedy clubs).`;
      }

      const prompt = `You are the evening activity planner for "tonight", an app helping people find what to do tonight.
Generate 4 distinct, trendy, specific evening suggestions for:
Scope: ${targetScope}
Category: ${targetCategory}
City: ${targetCity}
Vibe: ${targetVibe}

${scopeInstructions}

Keep descriptions concise, engaging, and under 120 characters.`;

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            description: 'List of evening activity suggestions',
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING, description: 'Snappy title of activity' },
                venueOrPlace: { type: Type.STRING, description: 'Venue, place, theater, or home spot' },
                type: { type: Type.STRING, description: 'movie, place, or activity' },
                vibe: { type: Type.STRING, description: 'chill, social, energetic, romantic, or solo' },
                description: { type: Type.STRING, description: 'Why it is great for tonight' },
                badge: { type: Type.STRING, description: 'Short badge like Trending, Local Pick, or Hidden Gem' },
              },
              required: ['title', 'venueOrPlace', 'type', 'vibe', 'description'],
            },
          },
        },
      });

      if (response.text) {
        const parsed = JSON.parse(response.text);
        const suggestions = parsed.map((item: any, idx: number) => ({
          id: `gemini-sug-${Date.now()}-${idx}`,
          category: targetCategory,
          title: item.title,
          venueOrPlace: item.venueOrPlace,
          type: item.type === 'movie' || item.type === 'place' ? item.type : 'activity',
          vibe: item.vibe || targetVibe,
          description: item.description,
          badge: item.badge || (targetScope === 'home' ? 'Cozy Home Pick' : 'Tonight AI Pick'),
        }));

        return res.json({ suggestions, source: 'gemini' });
      }
    } catch (err: any) {
      console.warn('Gemini API call failed or timed out, returning fallback:', err?.message || err);
    }
  }

  res.json({ suggestions: [], source: 'fallback' });
});

// Push notification test simulation
suggestionRouter.post('/notifications/test', (req: Request, res: Response) => {
  const city = (req.body.city as string) || 'your city';

  res.json({
    notification: {
      title: "What's the move tonight? 🌙",
      body: `3 activity slots are open for tonight. See what others are doing in ${city} or lock in your plans!`,
      icon: '/favicon.ico',
      badge: '/favicon.ico',
      tag: 'tonight-reminder',
      data: { url: '/' },
      timestamp: Date.now(),
    },
  });
});

// Trending stats
suggestionRouter.get('/stats', (req: Request, res: Response) => {
  const city = (req.query.city as string) || 'New York';
  const region = (req.query.region as string) || 'New York';

  const cityCount = db.activities.filter((a) => a.city.toLowerCase() === city.toLowerCase()).length;
  const regionCount = db.activities.filter(
    (a) => a.region.toLowerCase() === region.toLowerCase() || a.city.toLowerCase() === city.toLowerCase()
  ).length;
  const worldwideCount = db.activities.length;

  res.json({
    cityCount,
    regionCount,
    worldwideCount,
    trendingMood: 'Chill & Social',
  });
});
