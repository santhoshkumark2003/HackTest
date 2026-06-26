const BASE = 'http://localhost:3001';

export async function sendChatMessage({ step, userMessage, state }) {
  const res = await fetch(`${BASE}/api/chat`, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify({ step, userMessage, state }),
  });
  if (!res.ok) throw new Error(`Chat API ${res.status}`);
  return res.json();
}

export async function planTrip({ destination, budget, mode, type, days, source }) {
  const res = await fetch(`${BASE}/api/plan`, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify({ destination, budget, mode, type, days, source }),
  });
  if (!res.ok) throw new Error(`Plan API ${res.status}`);
  return res.json();
}
