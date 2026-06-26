const FRIENDLY = {
  'REQUEST_DENIED':        'API key missing or not enabled. Add your Google Maps key to the backend .env',
  '403':                   'API key missing. Add your Gemini key to the backend .env',
  'ZERO_RESULTS':          'No results found for this location',
  'NOT_FOUND':             'Location not found — try a nearby city',
  'OVER_QUERY_LIMIT':      'API quota exceeded — try again in a moment',
  'Failed to fetch':       'Cannot reach the backend — make sure yaatra-backend is running',
  '401':                   'Invalid API key — check your .env file',
};

function toFriendly(error) {
  if (!error) return 'Something went wrong';
  for (const [key, msg] of Object.entries(FRIENDLY)) {
    if (error.includes(key)) return msg;
  }
  return 'Could not load this section — check backend logs';
}

export default function CardError({ icon, title, error }) {
  return (
    <div className="bg-white border border-mist rounded-xl p-5">
      <div className="flex items-center gap-2 mb-3">
        <span className="text-2xl">{icon}</span>
        <span className="font-bold text-ink">{title}</span>
      </div>
      <div className="flex items-start gap-2 bg-red-50 border border-red-100 rounded-lg p-3">
        <span className="text-red-400 flex-shrink-0 mt-0.5">⚠️</span>
        <p className="text-xs text-red-600 leading-relaxed">{toFriendly(error)}</p>
      </div>
    </div>
  );
}
