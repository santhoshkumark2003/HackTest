import fetch from 'node-fetch';

// km/l averages; 0 means no personal fuel (ticket-based)
const MILEAGE    = { bike: 40, car: 15, bus: 0, train: 0 };
const FUEL_PRICE = 105; // ₹ per litre (India petrol avg)

// ── AI provider: Groq (fast, free) preferred; falls back to Gemini if AIza key ──

async function callGroq(prompt) {
  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type':  'application/json',
      'Authorization': `Bearer ${process.env.GROQ_API_KEY}`,
    },
    body: JSON.stringify({
      model:       'llama-3.1-8b-instant',
      messages:    [{ role: 'user', content: prompt }],
      temperature: 0.2,
    }),
  });
  if (!res.ok) throw new Error(`Groq ${res.status}: ${await res.text()}`);
  const data = await res.json();
  return data.choices?.[0]?.message?.content || '';
}

async function callGemini(prompt) {
  const BASE = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent';
  const res = await fetch(`${BASE}?key=${process.env.GEMINI_API_KEY}`, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents:         [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.2 },
    }),
  });
  if (!res.ok) throw new Error(`Gemini ${res.status}: ${await res.text()}`);
  const data = await res.json();
  return data.candidates?.[0]?.content?.parts?.[0]?.text || '';
}

// Auto-pick: Groq if key present, else Gemini if AIza key, else throw
export async function callAI(prompt) {
  if (process.env.GROQ_API_KEY?.startsWith('gsk_')) return callGroq(prompt);
  if (process.env.GEMINI_API_KEY?.startsWith('AIza')) return callGemini(prompt);
  throw new Error('No valid AI key. Add GROQ_API_KEY (gsk_...) or GEMINI_API_KEY (AIza...) to .env');
}

function extractJSON(text) {
  const stripped = text.replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();
  const start = stripped.search(/[{[]/);
  if (start === -1) throw new Error('No JSON in AI response');
  return JSON.parse(stripped.slice(start));
}

function calcFuel(mode, distanceKm) {
  const mileage = MILEAGE[mode] || 0;
  if (mileage > 0 && distanceKm > 0) {
    return Math.round((distanceKm / mileage) * FUEL_PRICE);
  }
  return 0;
}

function fallbackBudget(budget, mode, distanceKm = 0) {
  let petrol = calcFuel(mode, distanceKm);
  if (petrol === 0) {
    petrol = Math.round(budget * (mode === 'bus' || mode === 'train' ? 0.16 : 0.20));
  }
  petrol = Math.min(petrol, Math.round(budget * 0.45));
  const rem  = budget - petrol;
  const stay = Math.round(rem * 0.55);
  const food = Math.round(rem * 0.30);
  return { petrol, stay, food, buffer: budget - petrol - stay - food };
}

export async function splitBudget(budget, days, mode, distanceKm = 0) {
  const mileage    = MILEAGE[mode] || 0;
  const fuelActual = calcFuel(mode, distanceKm);
  const fuelHint   = fuelActual > 0
    ? `Actual fuel = ₹${fuelActual} (${distanceKm}km ÷ ${mileage}km/l × ₹${FUEL_PRICE}/l). Use this exact value for "petrol".`
    : (mode === 'bus' || mode === 'train')
      ? `"petrol" = ticket cost for ${mode} travel — estimate from the budget.`
      : `No route distance — estimate fuel from budget percentage.`;

  // If calculated fuel > 45% of budget, cap it so other categories aren't zero
  const petrolFixed = fuelActual > 0 ? Math.min(fuelActual, Math.round(budget * 0.45)) : null;
  const remaining   = petrolFixed != null ? budget - petrolFixed : budget;
  const petrolLine  = petrolFixed != null
    ? `Set "petrol" = ${petrolFixed} (fuel/ticket cost${fuelActual > petrolFixed ? `, capped from calculated ₹${fuelActual} to fit budget` : ''}).`
    : fuelHint;

  try {
    const text = await callAI(
      `Split a travel budget of ₹${budget} for ${days} day(s) travelling by ${mode}.\n${petrolLine}\nDistribute the remaining ₹${remaining} across stay, food, and buffer — prioritise stay first, then food, keep a small buffer.\nReturn ONLY valid JSON: { "petrol": number, "stay": number, "food": number, "buffer": number }\nValues must sum EXACTLY to ${budget}. food and buffer must be > 0. No markdown.`
    );
    const split = extractJSON(text);
    const total = (split.petrol||0) + (split.stay||0) + (split.food||0) + (split.buffer||0);
    if (total !== budget && total > 0) {
      const r = budget / total;
      split.petrol = Math.round(split.petrol * r);
      split.stay   = Math.round(split.stay   * r);
      split.food   = Math.round(split.food   * r);
      split.buffer = budget - split.petrol - split.stay - split.food;
    }
    return split;
  } catch {
    return fallbackBudget(budget, mode, distanceKm);
  }
}

const FALLBACK_TIPS = {
  solo:    ['Share your itinerary with someone you trust.', 'Keep emergency contacts saved offline.', 'Stay in well-lit, populated areas after dark.', 'Carry a portable charger and a physical map backup.'],
  couple:  ['Keep copies of IDs and travel documents.', 'Agree on a meeting point in case you get separated.', 'Avoid displaying valuables in crowded areas.', 'Check local emergency numbers before you arrive.'],
  family:  ['Designate a meeting point for kids if separated.', 'Carry a basic first-aid kit at all times.', 'Keep hydrated and carry snacks for children.', 'Register with your hotel\'s emergency contact list.'],
  friends: ['Assign a group leader for emergencies.', 'Use a buddy system in busy tourist spots.', 'Share the trip plan with someone back home.', 'Carry a group first-aid kit and emergency cash.'],
};

export async function safetyTips(destination, type, mode) {
  try {
    const text = await callAI(
      `Give 4 concise safety tips for a ${type} traveller going to ${destination} by ${mode}.\nReturn ONLY a JSON array of strings. No markdown.`
    );
    const tips = extractJSON(text);
    return Array.isArray(tips) ? tips.slice(0, 4) : (FALLBACK_TIPS[type] || FALLBACK_TIPS.solo);
  } catch {
    return FALLBACK_TIPS[type] || FALLBACK_TIPS.solo;
  }
}
