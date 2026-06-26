import { useState, useCallback } from 'react';
import ChatWindow  from './components/ChatWindow.jsx';
import ResultsGrid from './components/ResultsGrid.jsx';
import SOSButton   from './components/SOSButton.jsx';
import ComingSoon  from './components/ComingSoon.jsx';
import { sendChatMessage, planTrip } from './services/api.js';
import { getCurrentLocation }        from './services/geolocation.js';

const emptyCards = () => ({
  route:   { data: null, loading: false, error: null },
  weather: { data: null, loading: false, error: null },
  stay:    { data: null, loading: false, error: null },
  food:    { data: null, loading: false, error: null },
  budget:  { data: null, loading: false, error: null },
  safety:  { data: null, loading: false, error: null },
});

export default function App() {
  const [messages,     setMessages]     = useState([]);
  const [typing,       setTyping]       = useState(false);
  const [chatDisabled, setChatDisabled] = useState(false);
  const [chatStep,     setChatStep]     = useState(null);
  const [chatState,    setChatState]    = useState({});
  const [cards,        setCards]        = useState(emptyCards());
  const [hasResults,   setHasResults]   = useState(false);
  const [tripInfo,     setTripInfo]     = useState(null);
  const [started,      setStarted]      = useState(false);
  const [mobileTab,    setMobileTab]    = useState('chat');

  function addBotMessage(text, quickReplies) {
    setMessages(prev => [...prev, { role: 'bot', text, quickReplies }]);
  }

  function addUserMessage(text) {
    setMessages(prev => [...prev, { role: 'user', text }]);
  }

  async function startChat() {
    setStarted(true);
    setTyping(true);
    await delay(600);
    setTyping(false);
    try {
      const res = await sendChatMessage({ step: 'start' });
      addBotMessage(res.message, res.quickReplies);
      setChatStep(res.nextStep);
      setChatState(res.state || {});
    } catch {
      addBotMessage("⚠️ Cannot connect to backend. Make sure yaatra-backend is running on port 3001.\n\nRun: cd yaatra-backend && npm run dev");
    }
  }

  async function handleUserMessage(text) {
    // Trip already planned — any new message means a new trip
    if (chatStep === 'planning') {
      setMessages([]);
      setCards(emptyCards());
      setHasResults(false);
      setTripInfo(null);
      setChatStep(null);
      setChatState({});
      setMobileTab('chat');
      setTyping(true);
      await delay(500);
      setTyping(false);
      try {
        const res = await sendChatMessage({ step: 'start' });
        addBotMessage(res.message, res.quickReplies);
        setChatStep(res.nextStep);
        setChatState(res.state || {});
      } catch {
        addBotMessage("⚠️ Cannot connect to backend. Make sure yaatra-backend is running on port 3001.");
      }
      return;
    }

    addUserMessage(text);
    setChatDisabled(true);
    setTyping(true);

    try {
      const res = await sendChatMessage({ step: chatStep, userMessage: text, state: chatState });
      await delay(400);
      setTyping(false);

      addBotMessage(res.message, res.quickReplies);
      setChatStep(res.nextStep);
      setChatState(res.state || chatState);

      if (res.readyToPlan) {
        await triggerPlan(res.state);
      } else {
        setChatDisabled(false);
      }
    } catch (e) {
      setTyping(false);
      addBotMessage("Sorry, something went wrong. Please try again! 😅");
      setChatDisabled(false);
    }
  }

  async function triggerPlan(state) {
    setHasResults(true);
    setTripInfo(state);
    setMobileTab('plan');

    // All cards start loading
    setCards({
      route:   { data: null, loading: true, error: null },
      weather: { data: null, loading: true, error: null },
      stay:    { data: null, loading: true, error: null },
      food:    { data: null, loading: true, error: null },
      budget:  { data: null, loading: true, error: null },
      safety:  { data: null, loading: true, error: null },
    });

    try {
      const source = await getCurrentLocation();
      const result = await planTrip({
        destination: state.destination,
        budget:      state.budget,
        mode:        state.mode,
        type:        state.type,
        days:        state.days,
        source:      typeof source === 'string' ? source : `${source.lat},${source.lng}`,
      });

      setCards({
        route:   result.route,
        weather: result.weather,
        stay:    result.stay,
        food:    result.food,
        budget:  result.budget,
        safety:  result.safety,
      });

      // Count successes
      const cardKeys = ['route','weather','stay','food','budget','safety'];
      const success = cardKeys.filter(k => result[k]?.data).length;
      let doneMsg = `Done! 🎉 Your ${state.destination} trip plan is ready.\n\n${success}/6 sections loaded. Check the cards on the right →`;
      if (result.budgetAlert) {
        doneMsg += `\n\n${result.budgetAlert}`;
      }
      addBotMessage(doneMsg, ['🗺️ Plan another trip']);
    } catch (e) {
      addBotMessage("I couldn't fetch the trip data right now. Please check your API keys and try again.");
      setCards(emptyCards());
    }

    setChatDisabled(false);
  }

  return (
    <div className="h-screen flex flex-col bg-parchment overflow-hidden">
      {/* Top nav */}
      <nav className="bg-ink flex-shrink-0 flex items-center justify-between px-5 py-3">
        <div className="flex items-center gap-3">
          <span className="text-xl">🧭</span>
          <span className="text-white font-black text-xl tracking-tight">
            Yaatra<span className="text-saffron-400">.</span>
          </span>
          <span className="hidden sm:block text-xs text-stone-500 border-l border-stone-700 pl-3">
            AI Travel Companion
          </span>
        </div>
        {tripInfo && (
          <div className="hidden sm:flex items-center gap-2">
            <span className="text-xs text-stone-400">Planning:</span>
            <span className="text-xs bg-saffron-600/20 border border-saffron-500/30 text-saffron-400 px-2 py-1 rounded-full font-medium">
              📍 {tripInfo.destination}
            </span>
            <span className="text-xs bg-white/5 border border-white/10 text-stone-300 px-2 py-1 rounded-full">
              💰 ₹{tripInfo.budget?.toLocaleString('en-IN')}
            </span>
          </div>
        )}
      </nav>

      {/* Main two-panel layout */}
      <div className="flex-1 flex overflow-hidden">

        {/* LEFT — Chat panel (hidden on mobile when plan tab active) */}
        <div className={`${mobileTab === 'plan' ? 'hidden' : 'flex'} md:flex flex-col w-full md:w-[380px] lg:w-[420px] flex-shrink-0 border-r border-mist bg-white overflow-hidden`}>
          {!started ? (
            /* Welcome screen */
            <div className="flex-1 flex flex-col items-center justify-center px-8 text-center">
              <div className="w-16 h-16 rounded-2xl bg-saffron-500 flex items-center justify-center text-white text-3xl font-black mb-5 shadow-lg">Y</div>
              <h2 className="text-xl font-bold text-ink mb-2">Hey there, traveller! 👋</h2>
              <p className="text-stone-500 text-sm leading-relaxed mb-6">
                I'm Yaatra, your AI travel companion. Tell me where you want to go and I'll plan your entire trip — route, weather, stays, food, budget & safety.
              </p>
              <button
                onClick={startChat}
                className="px-6 py-3 bg-saffron-600 hover:bg-saffron-700 text-white font-bold rounded-2xl transition-colors shadow-lg text-sm"
              >
                Start Planning →
              </button>
            </div>
          ) : (
            <ChatWindow
              messages={messages}
              onSend={handleUserMessage}
              typing={typing}
              disabled={chatDisabled}
            />
          )}
        </div>

        {/* RIGHT — Results panel (visible on mobile when plan tab active) */}
        <div className={`${mobileTab === 'chat' ? 'hidden' : 'block'} md:block flex-1 overflow-y-auto p-4 sm:p-6`}>
          {hasResults ? (
            <>
              <ResultsGrid cards={cards} budget={tripInfo?.budget} mode={tripInfo?.mode} tripInfo={tripInfo} />
              <ComingSoon />
            </>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center px-8">
              <div className="text-6xl mb-5">🗺️</div>
              <h3 className="text-lg font-bold text-ink mb-2">Your trip plan will appear here</h3>
              <p className="text-stone-400 text-sm max-w-xs leading-relaxed">
                Chat with Yaatra on the left — answer a few quick questions and your complete trip plan with 6 cards will show up here.
              </p>
              <div className="mt-8 grid grid-cols-3 gap-3 opacity-30">
                {['🗺️ Route','🌤️ Weather','🏨 Stay','🍽️ Food','💰 Budget','🛡️ Safety'].map(c => (
                  <div key={c} className="bg-white border border-mist rounded-xl p-4 text-xs text-stone-500 font-medium">{c}</div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Mobile bottom tab bar */}
      {started && (
        <div className="md:hidden flex-shrink-0 flex border-t border-mist bg-white safe-bottom">
          <button
            onClick={() => setMobileTab('chat')}
            className={`flex-1 py-3 text-sm font-semibold flex items-center justify-center gap-2 transition-colors ${mobileTab === 'chat' ? 'text-saffron-600 border-t-2 border-saffron-600 -mt-px' : 'text-stone-400'}`}
          >
            💬 Chat
          </button>
          <button
            onClick={() => setMobileTab('plan')}
            className={`flex-1 py-3 text-sm font-semibold flex items-center justify-center gap-2 transition-colors ${mobileTab === 'plan' ? 'text-saffron-600 border-t-2 border-saffron-600 -mt-px' : 'text-stone-400'}`}
          >
            🗺️ Plan
            {hasResults && mobileTab !== 'plan' && (
              <span className="w-2 h-2 rounded-full bg-teal-500 animate-pulse" />
            )}
          </button>
        </div>
      )}

      <SOSButton />
    </div>
  );
}

function delay(ms) {
  return new Promise(r => setTimeout(r, ms));
}
