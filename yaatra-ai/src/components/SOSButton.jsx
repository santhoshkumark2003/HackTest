import { useState } from 'react';
import { getCurrentLocation } from '../services/geolocation.js';
import contacts from '../mocks/transport.json';

export default function SOSButton() {
  const [open, setOpen] = useState(false);
  const [loc, setLoc] = useState(null);
  const [loading, setLoading] = useState(false);
  const [shared, setShared] = useState(false);

  async function handleSOS() {
    setOpen(true);
    setShared(false);
    setLoading(true);
    try {
      const position = await getCurrentLocation();
      setLoc(position);
    } finally {
      setLoading(false);
    }
  }

  function handleShare() {
    setShared(true);
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification('🆘 SOS Alert sent', {
        body: `Location shared: ${loc?.lat?.toFixed(5)}, ${loc?.lng?.toFixed(5)}`,
      });
    } else if ('Notification' in window) {
      Notification.requestPermission();
    }
  }

  const mapsUrl = loc
    ? `https://www.google.com/maps?q=${loc.lat},${loc.lng}`
    : null;

  return (
    <>
      {/* Floating button */}
      <button
        onClick={handleSOS}
        className="fixed bottom-6 right-6 z-50 w-14 h-14 bg-red-500 hover:bg-red-600 text-white rounded-full shadow-2xl flex items-center justify-center text-2xl transition-colors relative"
        aria-label="SOS Emergency"
      >
        <span className="absolute inset-0 rounded-full bg-red-500 animate-ping opacity-40" />
        🆘
      </button>

      {/* Modal */}
      {open && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-sm shadow-2xl overflow-hidden">
            {/* Red header */}
            <div className="bg-red-500 text-white p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-2xl">🆘</span>
                  <div>
                    <p className="font-bold text-lg">SOS Mode</p>
                    <p className="text-red-100 text-xs">Your location is ready to share</p>
                  </div>
                </div>
                <button onClick={() => { setOpen(false); setShared(false); }} className="text-white/70 hover:text-white text-xl">✕</button>
              </div>
            </div>

            <div className="p-5">
              {loading ? (
                <div className="flex items-center gap-3 py-4">
                  <svg className="animate-spin w-5 h-5 text-saffron-500" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
                  </svg>
                  <span className="text-stone-500 text-sm">Getting your location…</span>
                </div>
              ) : loc && (
                <>
                  {/* Location */}
                  <div className="bg-parchment rounded-lg p-3 mb-4">
                    <p className="text-xs text-stone-400 mb-1">📍 Your Location</p>
                    <p className="font-mono text-sm text-ink font-semibold">
                      {loc.lat.toFixed(6)}, {loc.lng.toFixed(6)}
                    </p>
                    <p className="text-xs text-stone-400 mt-1">{loc.name}</p>
                    {mapsUrl && (
                      <a
                        href={mapsUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs text-teal-600 font-semibold mt-1 block hover:underline"
                      >
                        Open in Google Maps →
                      </a>
                    )}
                  </div>

                  {/* Emergency Contacts */}
                  <p className="text-xs font-semibold text-stone-400 uppercase tracking-wide mb-2">
                    Emergency Contacts
                  </p>
                  <div className="space-y-2 mb-4">
                    {contacts.emergencyContacts.map((c, i) => (
                      <div key={i} className="flex items-center justify-between py-2 border-b border-mist last:border-0">
                        <div>
                          <p className="text-sm font-semibold text-ink">{c.name}</p>
                          <p className="text-xs text-stone-400">{c.phone}</p>
                        </div>
                        <span className="text-xs bg-stone-100 text-stone-500 px-2 py-1 rounded">Mock</span>
                      </div>
                    ))}
                  </div>

                  {shared ? (
                    <div className="flex items-center gap-2 bg-teal-50 border border-teal-200 rounded-lg p-3">
                      <span>✅</span>
                      <p className="text-sm text-teal-700 font-semibold">Location shared with emergency contacts!</p>
                    </div>
                  ) : (
                    <button
                      onClick={handleShare}
                      className="w-full py-3 bg-red-500 hover:bg-red-600 text-white font-bold rounded-xl transition-colors"
                    >
                      Share Location Now
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
