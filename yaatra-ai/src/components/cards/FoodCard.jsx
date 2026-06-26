const CUISINE_ICONS = {
  indian: '🍛', chinese: '🥡', italian: '🍕', mexican: '🌮',
  bakery: '🥐', cafe: '☕', fast_food: '🍔', bar: '🍺',
  default: '🍽️',
};

function cuisineIcon(types = []) {
  for (const t of types) {
    if (CUISINE_ICONS[t]) return CUISINE_ICONS[t];
  }
  return CUISINE_ICONS.default;
}

import CardError from './CardError.jsx';

export default function FoodCard({ data, loading, error }) {
  if (loading) return (
    <div className="bg-white border border-mist rounded-xl p-5">
      <div className="flex items-center gap-3 mb-4">
        <div className="skeleton w-9 h-9 rounded-full" />
        <div className="skeleton h-5 w-28" />
      </div>
      <div className="space-y-3">
        {[1,2,3,4].map(i => <div key={i} className="skeleton h-14 w-full" />)}
      </div>
    </div>
  );

  if (error) return <CardError icon="🍽️" title="Food Spots" error={error} />;

  return (
    <div className="bg-white border border-mist rounded-xl p-5 fade-in-up">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <span className="text-2xl">🍽️</span>
          <span className="font-bold text-ink text-base">Food Spots</span>
        </div>
        <span className="text-xs text-stone-400">Top rated</span>
      </div>

      <div className="space-y-1">
        {data.map((place, i) => (
          <div key={place.id || i} className="flex items-center gap-3 py-2.5 border-b border-mist last:border-0">
            <span className="text-xl w-8 text-center flex-shrink-0">{cuisineIcon(place.types)}</span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-ink truncate">{place.name}</p>
              <p className="text-xs text-stone-400 truncate">{place.address}</p>
            </div>
            <div className="text-right flex-shrink-0">
              {place.rating ? (
                <span className="flex items-center gap-0.5 text-saffron-600 font-bold text-sm">
                  {place.rating.toFixed(1)} <span className="text-saffron-400 text-xs">★</span>
                </span>
              ) : (
                <span className="text-stone-300 text-xs">—</span>
              )}
              {place.open !== null && (
                <p className={`text-xs ${place.open ? 'text-teal-600' : 'text-red-400'}`}>
                  {place.open ? 'Open' : 'Closed'}
                </p>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
