import { useState } from 'react';
import CardError from './CardError.jsx';

// India hotel price ranges per night by Google price_level
const PRICE_RANGE = {
  0: { min: 0,     max: 500,   label: '≤₹500' },
  1: { min: 500,   max: 1500,  label: '₹500–1,500' },
  2: { min: 1500,  max: 4000,  label: '₹1,500–4,000' },
  3: { min: 4000,  max: 8000,  label: '₹4,000–8,000' },
  4: { min: 8000,  max: 99999, label: '₹8,000+' },
};

// Estimate price level from hotel name when Google doesn't provide one
function guessPriceLevel(name) {
  const n = (name || '').toLowerCase();
  if (/resort|luxury|grand|palace|heritage|taj|oberoi|leela|marriott|hyatt|hilton|radisson|ihcl|itc\b/.test(n))
    return { level: 3, estimated: true };
  if (/premium|boutique|suites|villas|villa|manor|club|signature/.test(n))
    return { level: 2, estimated: true };
  if (/budget|inn|lodge|guesthouse|hostel|dormitory|homestay|backpacker/.test(n))
    return { level: 1, estimated: true };
  if (/hotel|residency|residencies|apartments|rooms|stay|cottage|farm/.test(n))
    return { level: 2, estimated: true };
  return null;
}

function getPriceInfo(place) {
  if (place.priceLevel != null) return { ...PRICE_RANGE[place.priceLevel], estimated: false };
  const guess = guessPriceLevel(place.name);
  if (guess) return { ...PRICE_RANGE[guess.level], estimated: true };
  return null;
}

function budgetFit(priceInfo, nightBudget) {
  if (!priceInfo || !nightBudget) return null;
  if (nightBudget >= priceInfo.max)  return 'fits';
  if (nightBudget >= priceInfo.min)  return 'tight';
  return 'over';
}

const FIT_BADGE = {
  fits:  { bg: 'bg-teal-50 text-teal-700 border-teal-200',   icon: '✅', label: 'Fits budget' },
  tight: { bg: 'bg-yellow-50 text-yellow-700 border-yellow-200', icon: '⚠️', label: 'Tight' },
  over:  { bg: 'bg-red-50 text-red-600 border-red-200',      icon: '❌', label: 'Over budget' },
};

function Stars({ rating }) {
  if (!rating) return <span className="text-stone-400 text-xs">Unrated</span>;
  return (
    <span className="flex items-center gap-0.5">
      <span className="text-saffron-500 font-bold text-sm">{rating.toFixed(1)}</span>
      <span className="text-saffron-400 text-xs">★</span>
    </span>
  );
}

const FIT_ORDER = { fits: 0, tight: 1, unlisted: 2, over: 3 };

function sortAndSplit(data, nightBudget) {
  const withFit = data.map(p => ({
    ...p,
    _priceInfo: getPriceInfo(p),
    _fit: budgetFit(getPriceInfo(p), nightBudget) || 'unlisted',
  }));
  withFit.sort((a, b) => (FIT_ORDER[a._fit] ?? 2) - (FIT_ORDER[b._fit] ?? 2));
  return {
    good: withFit.filter(p => p._fit !== 'over'),
    over: withFit.filter(p => p._fit === 'over'),
  };
}

export default function StayCard({ data, loading, error, stayBudget, days }) {
  const [showOver, setShowOver] = useState(false);

  if (loading) return (
    <div className="bg-white border border-mist rounded-xl p-5">
      <div className="flex items-center gap-3 mb-4">
        <div className="skeleton w-9 h-9 rounded-full" />
        <div className="skeleton h-5 w-24" />
      </div>
      <div className="space-y-3">
        {[1,2,3,4].map(i => <div key={i} className="skeleton h-16 w-full" />)}
      </div>
    </div>
  );

  if (error) return <CardError icon="🏨" title="Stay" error={error} />;

  const nightBudget = (stayBudget && days) ? Math.round(stayBudget / days) : null;
  const { good, over } = sortAndSplit(data, nightBudget);

  const HotelRow = ({ place }) => {
    const priceInfo = place._priceInfo;
    const fit       = place._fit;
    const fitStyle  = fit && fit !== 'unlisted' ? FIT_BADGE[fit] : null;
    return (
      <div className="flex items-start gap-3 p-3 rounded-lg hover:bg-parchment transition-colors">
        {place.photo ? (
          <img src={place.photo} alt={place.name}
            className="w-14 h-14 rounded-lg object-cover flex-shrink-0"
            onError={e => { e.target.style.display='none'; }} />
        ) : (
          <div className="w-14 h-14 rounded-lg bg-mist flex items-center justify-center flex-shrink-0 text-xl">🏠</div>
        )}
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-ink leading-tight line-clamp-1">{place.name}</p>
          <p className="text-xs text-stone-400 truncate mt-0.5">{place.address}</p>
          <div className="flex items-center justify-between mt-1.5 gap-2 flex-wrap">
            <div className="flex items-center gap-1.5">
              <Stars rating={place.rating} />
              {priceInfo ? (
                <span className="text-xs text-stone-500 bg-stone-50 border border-stone-200 px-1.5 py-0.5 rounded">
                  {priceInfo.estimated && <span className="text-stone-400">~</span>}{priceInfo.label}<span className="text-stone-400">/night</span>
                </span>
              ) : (
                <span className="text-xs text-stone-300 italic">Price unlisted</span>
              )}
            </div>
            <div className="flex items-center gap-1.5">
              {place.open !== null && (
                <span className={`text-xs font-medium ${place.open ? 'text-teal-600' : 'text-red-500'}`}>
                  {place.open ? 'Open' : 'Closed'}
                </span>
              )}
              {fitStyle && (
                <span className={`text-xs font-semibold border px-1.5 py-0.5 rounded ${fitStyle.bg}`}>
                  {fitStyle.icon} {fitStyle.label}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="bg-white border border-mist rounded-xl p-5 fade-in-up">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <span className="text-2xl">🏨</span>
          <span className="font-bold text-ink text-base">Stay</span>
        </div>
        {nightBudget ? (
          <span className="text-xs font-semibold text-teal-700 bg-teal-50 border border-teal-200 px-2 py-1 rounded-full">
            Your limit: ₹{nightBudget.toLocaleString('en-IN')}/night
          </span>
        ) : (
          <span className="text-xs text-stone-400">Sorted by rating</span>
        )}
      </div>

      {/* Within-budget hotels */}
      {good.length > 0 ? (
        <div className="space-y-1">
          {good.map((place, i) => <HotelRow key={place.id || i} place={place} />)}
        </div>
      ) : (
        <p className="text-sm text-stone-400 text-center py-4">
          No hotels found within budget — showing all options below.
        </p>
      )}

      {/* Over-budget hotels — collapsed by default */}
      {over.length > 0 && (
        <div className="mt-3">
          <button
            onClick={() => setShowOver(v => !v)}
            className="w-full flex items-center justify-between px-3 py-2 bg-red-50 border border-red-100 rounded-lg text-xs font-medium text-red-500 hover:bg-red-100 transition-colors"
          >
            <span>❌ {over.length} hotel{over.length > 1 ? 's' : ''} over your budget</span>
            <span>{showOver ? '▲ Hide' : '▼ Show'}</span>
          </button>
          {showOver && (
            <div className="space-y-1 mt-1 opacity-60">
              {over.map((place, i) => <HotelRow key={place.id || i} place={place} />)}
            </div>
          )}
        </div>
      )}

      <div className="mt-3 pt-3 border-t border-mist">
        {nightBudget && (
          <p className="text-xs text-stone-400 text-center mb-1">
            Stay allocation: ₹{stayBudget?.toLocaleString('en-IN')} total · ₹{nightBudget.toLocaleString('en-IN')}/night × {days} night{days > 1 ? 's' : ''}
          </p>
        )}
        <p className="text-xs text-stone-300 text-center">~ = estimated · Verify on MakeMyTrip / Booking.com</p>
      </div>
    </div>
  );
}
