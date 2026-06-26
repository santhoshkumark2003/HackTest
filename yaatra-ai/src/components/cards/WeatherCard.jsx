import CardError from './CardError.jsx';

export default function WeatherCard({ data, loading, error }) {
  if (loading) return (
    <div className="bg-white border border-mist rounded-xl p-5">
      <div className="flex items-center gap-3 mb-4">
        <div className="skeleton w-9 h-9 rounded-full" />
        <div className="skeleton h-5 w-28" />
      </div>
      <div className="skeleton h-24 w-full mb-3" />
      <div className="skeleton h-12 w-full" />
    </div>
  );

  if (error) return <CardError icon="🌤️" title="Weather" error={error} />;

  const { temp, feelsLike, high, low, humidity, windSpeed, condition, rainRisk, city, description } = data;

  return (
    <div className="bg-white border border-mist rounded-xl p-5 fade-in-up">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <span className="text-2xl">🌤️</span>
          <span className="font-bold text-ink text-base">Weather</span>
        </div>
        <span className="text-xs text-stone-400">{city}</span>
      </div>

      {/* Main temp block */}
      <div className="bg-gradient-to-br from-teal-600 to-teal-800 rounded-lg p-4 text-white mb-4">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-5xl font-light">{temp}°</p>
            <p className="text-sm opacity-80 capitalize mt-1">{description}</p>
          </div>
          <span className="text-5xl">{condition.icon}</span>
        </div>
        <div className="flex gap-4 mt-3 text-sm opacity-80">
          <span>↑{high}°</span>
          <span>↓{low}°</span>
          <span>💧{humidity}%</span>
          <span>💨{windSpeed}km/h</span>
        </div>
      </div>

      {/* Bike advice */}
      {rainRisk ? (
        <div className="flex items-start gap-2 bg-red-50 border border-red-100 rounded-lg p-3">
          <span className="text-lg flex-shrink-0">⚠️</span>
          <p className="text-sm text-red-700 font-medium">
            Rain expected — carry a raincoat, reduce speed on curves, watch for slippery patches.
          </p>
        </div>
      ) : (
        <div className="flex items-start gap-2 bg-teal-50 border border-teal-100 rounded-lg p-3">
          <span className="text-lg flex-shrink-0">✅</span>
          <p className="text-sm text-teal-700 font-medium">
            Good riding conditions. Wear your helmet and stay hydrated on mountain roads.
          </p>
        </div>
      )}
    </div>
  );
}
