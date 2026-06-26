// Regex fallback parser — used when Gemini returns malformed JSON
export function parseTrip(input) {
  const text = input.toLowerCase();

  const budgetMatch = input.match(/[₹rs\.]*\s*(\d[\d,]*)/i);
  const budget = budgetMatch ? parseInt(budgetMatch[1].replace(/,/g, ''), 10) : 5000;

  const modes = ['bike', 'car', 'bus', 'train', 'flight', 'auto'];
  const mode = modes.find(m => text.includes(m)) || 'car';

  const types = ['solo', 'couple', 'family', 'friends', 'group'];
  const type = types.find(t => text.includes(t)) || 'solo';

  const daysMatch = input.match(/(\d+)\s*(?:day|days|night|nights)/i);
  const days = daysMatch ? parseInt(daysMatch[1], 10) : 2;

  // Extract destination — first capitalized word-group not matching known keywords
  const skipWords = new Set([...modes, ...types, 'rs', 'inr', 'budget', 'trip', 'travel', 'visit', 'day', 'days', 'night', 'nights']);
  const words = input.split(/[,\s]+/).filter(w => w.length > 2);
  const destination = words.find(w => {
    const lower = w.toLowerCase().replace(/[₹\d,]/g, '');
    return lower && !skipWords.has(lower) && isNaN(Number(w.replace(/[₹,]/g, '')));
  }) || 'Ooty';

  return { destination, budget, mode, type, days };
}
