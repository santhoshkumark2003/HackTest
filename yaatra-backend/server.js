import 'dotenv/config';
import express from 'express';
import cors    from 'cors';
import { splitBudget, safetyTips } from './services/gemini.js';
import { getRoute, getPetrolStations, getLodging, getRestaurants, getNearestHospital } from './services/maps.js';
import { getForecast } from './services/weather.js';

const app  = express();
const PORT = process.env.PORT || 3001;

app.use(cors({ origin: /^http:\/\/localhost:\d+$/ }));
app.use(express.json());

// ─── CONVERSATION FLOW ────────────────────────────────────────────────────────
// Each step returns: { message, quickReplies?, nextStep, field? }

const STEPS = {
  destination: {
    ask: () => ({
      message: "Hey! 👋 I'm Yaatra — your AI travel companion.\n\nWhere are you planning to go?",
      quickReplies: ['Ooty', 'Kodaikanal', 'Munnar', 'Pondicherry'],
      nextStep: 'days',
      field: 'destination',
    }),
    validate: (v) => {
      const word = v.trim().toLowerCase().replace(/[^a-z]/g, '');
      const notAPlace = new Set([
        'hi','hello','hey','hii','hiii','helo','hai','yo','sup','hola','namaste','vanakkam',
        'ok','okay','k','yes','no','nope','yep','yeah','nah','sure','fine','alright',
        'thanks','thank','bye','good','bad','nice','cool','wow','lol','haha','hmm',
        'test','testing','start','begin','go','help','what','who','how','why','when','where',
        'great','nice','awesome','sure','please','bro','da','anna','bhai','sir','mam',
      ]);
      if (notAPlace.has(word)) return false;
      if (v.trim().length < 3) return false;
      return true;
    },
    error: "That doesn't look like a destination 😅\n\nTry a city or place — like Ooty, Kodaikanal, Manali, or Goa!",
  },
  days: {
    ask: (state) => ({
      message: `${state.destination} — great choice! 🏔️\n\nHow many days are you planning to travel?`,
      quickReplies: ['1 day', '2 days', '3 days', '5 days'],
      nextStep: 'budget',
      field: 'days',
    }),
    parse: (v) => { const n = parseInt(v); return isNaN(n) ? null : n; },
    validate: (v) => parseInt(v) > 0,
    error: "Please enter a number of days (e.g. 2 or 3 days)",
  },
  budget: {
    ask: (state) => ({
      message: `${state.days} day${state.days > 1 ? 's' : ''} — nice! 🗓️\n\nWhat's your total budget? (in ₹)\n\nYou can type like: 4000, 4k, 10k, 1.5L`,
      quickReplies: ['₹3000', '₹5000', '₹8000', '₹15000'],
      nextStep: 'mode',
      field: 'budget',
    }),
    parse: (v) => {
      const s = v.replace(/[₹,\s]/g, '').toLowerCase();
      const n = parseFloat(s);
      if (isNaN(n) || n <= 0) return null;
      if (s.endsWith('l') || s.includes('lakh') || s.includes('lac')) return Math.round(n * 100000);
      if (s.endsWith('k')) return Math.round(n * 1000);
      return Math.round(n);
    },
    validate: (v) => {
      const s = v.replace(/[₹,\s]/g, '').toLowerCase();
      const n = parseFloat(s);
      return !isNaN(n) && n > 0;
    },
    error: "Please enter a budget amount (e.g. ₹5000, 4k, 10k, 1.5L)",
  },
  mode: {
    ask: (state) => ({
      message: `₹${state.budget?.toLocaleString('en-IN')} budget — got it! 💰\n\nHow are you travelling?`,
      quickReplies: ['🏍️ Bike', '🚗 Car', '🚌 Bus', '🚂 Train'],
      nextStep: 'type',
      field: 'mode',
    }),
    parse: (v) => v.toLowerCase().replace(/[^a-z]/g, '').replace('🏍️','bike').replace('🚗','car').replace('🚌','bus').replace('🚂','train'),
    validate: (v) => ['bike','car','bus','train','flight'].some(m => v.toLowerCase().includes(m)),
    error: "Choose: bike, car, bus, or train",
  },
  type: {
    ask: (state) => ({
      message: `${state.mode} trip — perfect! 🛣️\n\nWho's travelling?`,
      quickReplies: ['👤 Solo', '💑 Couple', '👨‍👩‍👧 Family', '👫 Friends'],
      nextStep: 'confirm',
      field: 'type',
    }),
    parse: (v) => {
      const l = v.toLowerCase();
      if (l.includes('solo') || l.includes('alone')) return 'solo';
      if (l.includes('couple'))  return 'couple';
      if (l.includes('family'))  return 'family';
      if (l.includes('friend'))  return 'friends';
      return 'solo';
    },
    validate: () => true,
    error: "",
  },
};

// POST /api/chat — one turn of the conversation
app.post('/api/chat', (req, res) => {
  const { step, userMessage, state = {} } = req.body;

  // First message — kick off with destination question
  if (!step || step === 'start') {
    const { message, quickReplies } = STEPS.destination.ask();
    return res.json({ message, quickReplies, nextStep: 'destination', state: {} });
  }

  const current = STEPS[step];
  if (!current) return res.status(400).json({ error: 'Unknown step' });

  // Validate user input
  if (!current.validate(userMessage)) {
    return res.json({
      message:      current.ask(state).message + '\n\n⚠️ ' + current.error,
      quickReplies: current.ask(state).quickReplies,
      nextStep:     step,
      state,
    });
  }

  // Parse and save field
  const parsed = current.parse ? current.parse(userMessage) : userMessage.trim();
  const newState = { ...state, [current.ask(state).field]: parsed };

  const nextStep = current.ask(state).nextStep;

  // All fields collected — send confirmation + trigger plan
  if (nextStep === 'confirm') {
    return res.json({
      message: `Perfect! Here's your trip summary:\n\n📍 ${newState.destination}\n📅 ${newState.days} day${newState.days > 1 ? 's' : ''}\n💰 ₹${newState.budget?.toLocaleString('en-IN')}\n🚗 ${newState.mode}\n👤 ${newState.type}\n\nLet me plan your trip now! 🗺️`,
      nextStep: 'planning',
      state:    newState,
      readyToPlan: true,
    });
  }

  // Next question — nextStep must be the step that will PROCESS the user's next answer
  const next = STEPS[nextStep].ask(newState);
  return res.json({ ...next, nextStep, state: newState });
});

// POST /api/plan — full trip planning (runs all 6 data fetches in parallel)
app.post('/api/plan', async (req, res) => {
  const { destination, budget, mode, type, days, source } = req.body;

  if (!destination || !budget || !mode) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  const origin = source || 'Chennai';

  // Phase 1: get route first — budget needs the real distance for fuel calculation
  let routeResult;
  let distanceKm = 0;
  try {
    const route    = await getRoute(origin, destination, mode);
    const stations = await getPetrolStations(route.polyline);
    const parsed   = parseFloat(route.distance); // "558 km" → 558
    if (!isNaN(parsed)) distanceKm = parsed;
    routeResult = { status: 'fulfilled', value: { route, stations } };
  } catch (e) {
    routeResult = { status: 'rejected', reason: e };
  }

  // Phase 2: remaining 5 in parallel; budget now uses real distanceKm
  const [weatherResult, stayResult, foodResult, budgetResult, safetyResult] =
    await Promise.allSettled([
      getForecast(destination),
      getLodging(destination, budget, days || 1),
      getRestaurants(destination),
      splitBudget(budget, days || 2, mode, distanceKm),
      (async () => {
        const [tips, hospitals] = await Promise.all([
          safetyTips(destination, type, mode),
          getNearestHospital(destination),
        ]);
        return { tips, hospitals };
      })(),
    ]);

  function settle(r, key) {
    if (r.status === 'fulfilled') return { data: r.value, error: null };
    console.error(`[${key}] failed:`, r.reason?.message);
    return { data: null, error: r.reason?.message || 'Failed to load' };
  }

  const budgetSettled = settle(budgetResult, 'budget');

  // Budget analysis: warn if fuel cost is disproportionately high
  let budgetAlert = null;
  if (budgetSettled.data && distanceKm > 0) {
    const { petrol } = budgetSettled.data;
    const pct = Math.round((petrol / budget) * 100);
    if (pct >= 50) {
      budgetAlert = `⚠️ Fuel alone (₹${petrol.toLocaleString('en-IN')}) is ${pct}% of your ₹${budget.toLocaleString('en-IN')} budget for a ${distanceKm} km trip. Consider increasing your budget or taking a bus/train to save costs.`;
    } else if (pct >= 35) {
      budgetAlert = `💡 Fuel costs ₹${petrol.toLocaleString('en-IN')} (${pct}% of budget) for ${distanceKm} km. Plan stays and food carefully to stay within ₹${budget.toLocaleString('en-IN')}.`;
    }
  }

  res.json({
    route:       settle(routeResult,   'route'),
    weather:     settle(weatherResult, 'weather'),
    stay:        settle(stayResult,    'stay'),
    food:        settle(foodResult,    'food'),
    budget:      budgetSettled,
    safety:      settle(safetyResult,  'safety'),
    budgetAlert,
  });
});

app.listen(PORT, () => {
  console.log(`🚀 Yaatra backend running on http://localhost:${PORT}`);
});
