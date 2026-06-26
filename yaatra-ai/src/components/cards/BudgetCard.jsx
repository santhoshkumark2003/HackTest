const TRANSPORT_LABEL = {
  bus:   { label: 'Tickets', icon: '🎟️' },
  train: { label: 'Tickets', icon: '🎟️' },
  bike:  { label: 'Fuel',    icon: '⛽' },
  car:   { label: 'Fuel',    icon: '⛽' },
};

function getCategories(mode) {
  const t = TRANSPORT_LABEL[mode] || { label: 'Transport', icon: '🚌' };
  return [
    { key: 'petrol', label: t.label, icon: t.icon, color: 'bg-saffron-500' },
    { key: 'stay',   label: 'Stay',  icon: '🏨',   color: 'bg-teal-600'    },
    { key: 'food',   label: 'Food',  icon: '🍽️',   color: 'bg-orange-400'  },
    { key: 'buffer', label: 'Buffer',icon: '🛡️',   color: 'bg-stone-400'   },
  ];
}

function fmt(n) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);
}

import CardError from './CardError.jsx';

export default function BudgetCard({ data, loading, error, budget, mode }) {
  const CATEGORIES = getCategories(mode);
  if (loading) return (
    <div className="bg-white border border-mist rounded-xl p-5">
      <div className="flex items-center gap-3 mb-4">
        <div className="skeleton w-9 h-9 rounded-full" />
        <div className="skeleton h-5 w-28" />
      </div>
      <div className="skeleton h-6 w-full mb-3" />
      <div className="space-y-3">
        {[1,2,3,4].map(i => <div key={i} className="skeleton h-10 w-full" />)}
      </div>
    </div>
  );

  if (error) return <CardError icon="💰" title="Budget" error={error} />;

  const total = (data.petrol || 0) + (data.stay || 0) + (data.food || 0) + (data.buffer || 0);

  return (
    <div className="bg-white border border-mist rounded-xl p-5 fade-in-up">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <span className="text-2xl">💰</span>
          <span className="font-bold text-ink text-base">Budget</span>
        </div>
        <span className="font-bold text-saffron-600 text-lg">{fmt(budget || total)}</span>
      </div>

      {/* Stacked progress bar */}
      <div className="flex h-3 rounded-full overflow-hidden mb-4 gap-0.5">
        {CATEGORIES.map(cat => {
          const pct = total > 0 ? (data[cat.key] / total) * 100 : 0;
          return (
            <div
              key={cat.key}
              className={`${cat.color} transition-all duration-700`}
              style={{ width: `${pct}%` }}
              title={`${cat.label}: ${fmt(data[cat.key])}`}
            />
          );
        })}
      </div>

      {/* Breakdown rows */}
      <div className="space-y-2">
        {CATEGORIES.map(cat => {
          const amt = data[cat.key] || 0;
          const pct = total > 0 ? Math.round((amt / total) * 100) : 0;
          return (
            <div key={cat.key} className="flex items-center gap-3">
              <span className="text-base w-6 text-center">{cat.icon}</span>
              <div className="flex-1 min-w-0">
                <div className="flex justify-between items-center mb-1">
                  <span className="text-sm text-ink font-medium">{cat.label}</span>
                  <span className="text-sm font-bold text-ink">{fmt(amt)}</span>
                </div>
                <div className="h-1.5 rounded-full bg-mist overflow-hidden">
                  <div
                    className={`h-full ${cat.color} rounded-full transition-all duration-700`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
              <span className="text-xs text-stone-400 w-8 text-right font-variant-numeric tabular-nums">{pct}%</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
