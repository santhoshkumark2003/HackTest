import { useState, useEffect, useRef } from 'react';
import CardError from './CardError.jsx';

const MODE_EMOJI = { car: '🚗', bike: '🏍️', bus: '🚌', train: '🚂' };

function FamilyAlert({ tripInfo }) {
  const [phone, setPhone]       = useState('');
  const [eta, setEta]           = useState('');
  const [timerSecs, setTimer]   = useState(null); // null = not running
  const [timeLeft, setTimeLeft] = useState(0);
  const intervalRef             = useRef(null);

  function startTimer(mins) {
    setTimer(mins * 60);
    setTimeLeft(mins * 60);
  }

  function cancelTimer() {
    clearInterval(intervalRef.current);
    setTimer(null);
    setTimeLeft(0);
  }

  useEffect(() => {
    if (timerSecs === null) return;
    intervalRef.current = setInterval(() => {
      setTimeLeft(t => {
        if (t <= 1) {
          clearInterval(intervalRef.current);
          // Fire WhatsApp alert
          fireAlert();
          setTimer(null);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(intervalRef.current);
  }, [timerSecs]);

  function buildMessage(type) {
    const dest  = tripInfo?.destination || 'my destination';
    const mode  = tripInfo?.mode || '';
    const moji  = MODE_EMOJI[mode] || '🚌';
    const days  = tripInfo?.days;
    if (type === 'share') {
      return `🗺️ *Trip Alert – Yaatra AI*\n\nI'm travelling to *${dest}* ${moji} ${mode}${days ? ` for ${days} day(s)` : ''}.\n\n${eta ? `Expected arrival: *${eta}*` : 'Departure started.'}\n\n_Please check in with me if you don't hear from me by then._`;
    }
    return `🆘 *MISSED CHECK-IN – Yaatra AI*\n\nI was travelling to *${dest}* ${moji} ${mode} and haven't checked in as expected.\n\n${eta ? `My ETA was *${eta}*.` : ''}\n\nPlease try to reach me urgently.`;
  }

  function openWhatsApp(msg) {
    const num = phone.replace(/\D/g, '');
    const full = num.startsWith('91') ? num : `91${num}`;
    window.open(`https://wa.me/${full}?text=${encodeURIComponent(msg)}`, '_blank');
  }

  function shareNow()  { openWhatsApp(buildMessage('share')); }
  function fireAlert() { openWhatsApp(buildMessage('alert')); }

  const fmt = (s) => {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    return h > 0
      ? `${h}:${String(m).padStart(2,'0')}:${String(sec).padStart(2,'0')}`
      : `${String(m).padStart(2,'0')}:${String(sec).padStart(2,'0')}`;
  };

  const phoneOk = phone.replace(/\D/g, '').length >= 10;

  return (
    <div className="mt-4 pt-4 border-t border-mist">
      <p className="text-xs font-semibold text-stone-400 uppercase tracking-wide mb-3">
        📱 Family Alert
      </p>

      <input
        type="tel"
        placeholder="Family WhatsApp number (10 digits)"
        value={phone}
        onChange={e => setPhone(e.target.value)}
        className="w-full text-sm border border-mist rounded-lg px-3 py-2 mb-2 focus:outline-none focus:ring-2 focus:ring-saffron-300 bg-white"
      />
      <input
        type="text"
        placeholder="Expected arrival (e.g. 5:30 PM)"
        value={eta}
        onChange={e => setEta(e.target.value)}
        className="w-full text-sm border border-mist rounded-lg px-3 py-2 mb-3 focus:outline-none focus:ring-2 focus:ring-saffron-300 bg-white"
      />

      {/* Share trip button */}
      <button
        onClick={shareNow}
        disabled={!phoneOk}
        className="w-full py-2.5 bg-green-500 hover:bg-green-600 active:bg-green-700 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-bold rounded-xl transition-colors mb-3 flex items-center justify-center gap-2"
      >
        <span>📲</span> Share Trip on WhatsApp
      </button>

      {/* Safety timer */}
      {timerSecs !== null ? (
        <div className="flex items-center gap-3 p-3 bg-red-50 border border-red-200 rounded-xl">
          <span className="text-2xl">⏱️</span>
          <div className="flex-1 min-w-0">
            <p className="text-xs text-red-500 font-medium">Alert fires in</p>
            <p className="text-xl font-black text-red-600 tabular-nums">{fmt(timeLeft)}</p>
          </div>
          <button
            onClick={cancelTimer}
            className="px-3 py-2 bg-teal-500 hover:bg-teal-600 text-white text-xs font-bold rounded-lg flex items-center gap-1"
          >
            ✅ I'm Safe
          </button>
        </div>
      ) : (
        <div>
          <p className="text-xs text-stone-400 mb-2">Auto-alert family if I don't check in within:</p>
          <div className="flex gap-2">
            {[{mins: 120, label: '2 hrs'}, {mins: 240, label: '4 hrs'}, {mins: 360, label: '6 hrs'}].map(opt => (
              <button
                key={opt.mins}
                disabled={!phoneOk}
                onClick={() => startTimer(opt.mins)}
                className="flex-1 py-2 text-xs font-semibold bg-parchment hover:bg-mist active:bg-stone-200 disabled:opacity-40 disabled:cursor-not-allowed text-ink rounded-lg border border-mist transition-colors"
              >
                ⏱ {opt.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function SafetyCard({ data, loading, error, tripInfo }) {
  if (loading) return (
    <div className="bg-white border border-mist rounded-xl p-5">
      <div className="flex items-center gap-3 mb-4">
        <div className="skeleton w-9 h-9 rounded-full" />
        <div className="skeleton h-5 w-28" />
      </div>
      <div className="space-y-3">
        {[1,2,3,4].map(i => <div key={i} className="skeleton h-10 w-full" />)}
      </div>
      <div className="skeleton h-16 w-full mt-3" />
    </div>
  );

  if (error) return <CardError icon="🛡️" title="Safety" error={error} />;

  const { tips, hospitals } = data;

  return (
    <div className="bg-white border border-mist rounded-xl p-5 fade-in-up">
      {/* Header */}
      <div className="flex items-center gap-2 mb-4">
        <span className="text-2xl">🛡️</span>
        <span className="font-bold text-ink text-base">Safety</span>
      </div>

      {/* Tips */}
      <div className="space-y-2 mb-4">
        {tips.map((tip, i) => (
          <div key={i} className="flex items-start gap-2 p-3 bg-parchment rounded-lg">
            <span className="text-saffron-500 font-bold text-sm mt-0.5 flex-shrink-0">
              {String(i + 1).padStart(2, '0')}
            </span>
            <p className="text-sm text-ink leading-relaxed">{tip}</p>
          </div>
        ))}
      </div>

      {/* Hospitals */}
      {hospitals?.length > 0 && (
        <>
          <p className="text-xs font-semibold text-stone-400 uppercase tracking-wide mb-2">
            🏥 Nearest Hospitals
          </p>
          <div className="space-y-2">
            {hospitals.map((h, i) => (
              <div key={h.id || i} className="flex items-start justify-between gap-2 p-3 border border-red-100 bg-red-50 rounded-lg">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-ink truncate">{h.name}</p>
                  <p className="text-xs text-stone-400 truncate mt-0.5">{h.address}</p>
                </div>
                {h.rating && (
                  <span className="text-sm text-saffron-600 font-bold flex-shrink-0">{h.rating}★</span>
                )}
              </div>
            ))}
          </div>
        </>
      )}

      {/* Family alert section */}
      <FamilyAlert tripInfo={tripInfo} />
    </div>
  );
}
