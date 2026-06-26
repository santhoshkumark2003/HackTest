function StarRating({ rating }) {
  if (!rating) return <span className="text-stone-400 text-xs">No rating</span>;
  const full = Math.floor(rating);
  return (
    <span className="flex items-center gap-1">
      <span className="text-saffron-500 font-semibold text-sm">{rating.toFixed(1)}</span>
      <span className="text-saffron-400 text-xs">{'★'.repeat(full)}{'☆'.repeat(5 - full)}</span>
    </span>
  );
}

import CardError from './CardError.jsx';

export default function RouteCard({ data, loading, error }) {
  if (loading) return (
    <div className="bg-white border border-mist rounded-xl p-5">
      <div className="flex items-center gap-3 mb-4">
        <div className="skeleton w-9 h-9 rounded-full" />
        <div className="skeleton h-5 w-32" />
      </div>
      <div className="skeleton h-16 w-full mb-3" />
      <div className="space-y-2">
        {[1,2,3].map(i => <div key={i} className="skeleton h-12 w-full" />)}
      </div>
    </div>
  );

  if (error) return <CardError icon="🗺️" title="Route" error={error} />;

  const { route, stations } = data;

  return (
    <div className="bg-white border border-mist rounded-xl p-5 fade-in-up">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <span className="text-2xl">🗺️</span>
          <span className="font-bold text-ink text-base">Route</span>
        </div>
        <span className="text-xs bg-teal-50 text-teal-700 font-semibold px-2 py-1 rounded-full">Live</span>
      </div>

      {/* Route Summary */}
      <div className="bg-parchment rounded-lg p-4 mb-4">
        <div className="flex items-center gap-2 text-xs text-stone-500 mb-2">
          <span className="w-2 h-2 rounded-full bg-teal-500 flex-shrink-0" />
          <span className="truncate">{route.startAddress}</span>
        </div>
        <div className="border-l-2 border-dashed border-stone-300 ml-1 h-4" />
        <div className="flex items-center gap-2 text-xs text-stone-500">
          <span className="w-2 h-2 rounded-full bg-saffron-500 flex-shrink-0" />
          <span className="truncate">{route.endAddress}</span>
        </div>
        <div className="flex gap-4 mt-3 pt-3 border-t border-mist">
          <div>
            <p className="text-xs text-stone-400">Distance</p>
            <p className="font-bold text-ink text-sm">{route.distance}</p>
          </div>
          <div>
            <p className="text-xs text-stone-400">Duration</p>
            <p className="font-bold text-ink text-sm">{route.duration}</p>
          </div>
        </div>
      </div>

      {/* Petrol Stations */}
      {stations?.length > 0 && (
        <>
          <p className="text-xs font-semibold text-stone-400 uppercase tracking-wide mb-2">
            ⛽ Petrol Stops ({stations.length})
          </p>
          <div className="space-y-2">
            {stations.map((s, i) => (
              <div key={s.id || i} className="flex items-start justify-between gap-2 py-2 border-b border-mist last:border-0">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-ink truncate">{s.name}</p>
                  <p className="text-xs text-stone-400 truncate">{s.address}</p>
                </div>
                <StarRating rating={s.rating} />
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
