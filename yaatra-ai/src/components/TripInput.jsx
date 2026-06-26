import { useState } from 'react';

const EXAMPLES = [
  'Ooty, ₹5000, solo, bike',
  'Kodaikanal, ₹8000, couple, car',
  'Pondicherry, ₹3000, friends, bike',
  'Munnar, ₹12000, family, car',
];

export default function TripInput({ onSearch, loading }) {
  const [value, setValue] = useState('');
  const [exIdx, setExIdx] = useState(0);

  function handleSubmit() {
    const q = value.trim();
    if (!q || loading) return;
    onSearch(q);
  }

  function handleExample(ex) {
    setValue(ex);
    onSearch(ex);
  }

  return (
    <div className="w-full max-w-2xl mx-auto">
      {/* Search bar */}
      <div className="relative">
        <div className="flex items-center bg-white border-2 border-saffron-300 rounded-2xl shadow-lg focus-within:border-saffron-500 transition-colors overflow-hidden">
          <span className="pl-4 text-xl flex-shrink-0">🧭</span>
          <input
            type="text"
            value={value}
            onChange={e => setValue(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleSubmit()}
            placeholder={`Try: "${EXAMPLES[exIdx]}"`}
            className="flex-1 px-3 py-4 text-base text-ink placeholder-stone-400 bg-transparent outline-none"
            disabled={loading}
          />
          <button
            onClick={handleSubmit}
            disabled={!value.trim() || loading}
            className="m-2 px-5 py-2.5 bg-saffron-600 hover:bg-saffron-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold rounded-xl transition-colors text-sm flex items-center gap-2 flex-shrink-0"
          >
            {loading ? (
              <>
                <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
                </svg>
                Planning…
              </>
            ) : (
              <>Plan Trip →</>
            )}
          </button>
        </div>
      </div>

      {/* Example chips */}
      <div className="flex flex-wrap gap-2 mt-3 justify-center">
        {EXAMPLES.map((ex, i) => (
          <button
            key={i}
            onClick={() => handleExample(ex)}
            disabled={loading}
            className="text-xs px-3 py-1.5 bg-white border border-mist text-stone-500 rounded-full hover:border-saffron-300 hover:text-saffron-700 transition-colors disabled:opacity-50"
          >
            {ex}
          </button>
        ))}
      </div>
    </div>
  );
}
