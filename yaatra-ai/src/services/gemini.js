import { parseTrip as fallbackParse } from '../utils/parseTrip.js';

const API_KEY = import.meta.env.VITE_GEMINI_API_KEY;
const BASE = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent';

async function callGemini(prompt) {
  const res = await fetch(`${BASE}?key=${API_KEY}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.2 },
    }),
  });
  if (!res.ok) throw new Error(`Gemini ${res.status}`);
  const data = await res.json();
  return data.candidates?.[0]?.content?.parts?.[0]?.text || '';
}

function extractJSON(text) {
  // Strip ```json fences
  const stripped = text.replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();
  // Find first { or [ in the string
  const start = stripped.search(/[{[]/);
  if (start === -1) throw new Error('No JSON found');
  return JSON.parse(stripped.slice(start));
}

export async function parseTrip(input) {
  const prompt = `Parse this travel query into JSON. Return ONLY valid JSON, no markdown fences, no explanation.
Query: "${input}"
JSON schema: { "destination": string, "budget": number (INR), "mode": "bike"|"car"|"bus"|"train"|"flight", "type": "solo"|"couple"|"family"|"friends", "days": number }
If days not mentioned, infer from budget and distance (default 2).
If source not mentioned, leave it out.`;

  try {
    const text = await callGemini(prompt);
    return extractJSON(text);
  } catch {
    return fallbackParse(input);
  }
}

export async function splitBudget(budget, days, mode) {
  const prompt = `Split a travel budget of ₹${budget} for ${days} day(s) by ${mode} into categories.
Return ONLY valid JSON: { "petrol": number, "stay": number, "food": number, "buffer": number }
The four values must sum EXACTLY to ${budget}.
No markdown, no explanation.`;

  try {
    const text = await callGemini(prompt);
    const split = extractJSON(text);
    // Normalize to ensure exact sum
    const total = (split.petrol || 0) + (split.stay || 0) + (split.food || 0) + (split.buffer || 0);
    if (total !== budget && total > 0) {
      const ratio = budget / total;
      split.petrol = Math.round(split.petrol * ratio);
      split.stay = Math.round(split.stay * ratio);
      split.food = Math.round(split.food * ratio);
      split.buffer = budget - split.petrol - split.stay - split.food;
    }
    return split;
  } catch {
    // Fallback distribution
    const petrol = mode === 'bike' ? Math.round(budget * 0.2) : Math.round(budget * 0.25);
    const stay   = Math.round(budget * 0.4);
    const food   = Math.round(budget * 0.25);
    const buffer = budget - petrol - stay - food;
    return { petrol, stay, food, buffer };
  }
}

export async function safetyTips(destination, type, mode) {
  const prompt = `Give 4 concise safety tips for a ${type} traveller going to ${destination} by ${mode}.
Return ONLY a JSON array of strings. No markdown, no explanation.
Example: ["Tip one.", "Tip two.", "Tip three.", "Tip four."]`;

  try {
    const text = await callGemini(prompt);
    const tips = extractJSON(text);
    return Array.isArray(tips) ? tips.slice(0, 4) : [];
  } catch {
    return [
      `Keep your vehicle documents and ID ready.`,
      `Share your live location with a trusted contact.`,
      `Carry basic first aid and emergency cash.`,
      `Check road conditions and weather before departure.`,
    ];
  }
}
