const FEATURES = [
  { icon: '🚌', label: 'Bus Booking',         category: 'Transport' },
  { icon: '🚂', label: 'Train Booking',        category: 'Transport' },
  { icon: '✈️', label: 'Flight Booking',        category: 'Transport' },
  { icon: '💱', label: 'Currency Converter',   category: 'Finance'   },
  { icon: '🏨', label: 'Hotel Booking',        category: 'Stay'      },
  { icon: '💸', label: 'Expense Splitter',     category: 'Friends'   },
  { icon: '👶', label: 'Child Safety Tracker', category: 'Family'    },
  { icon: '👩', label: 'Women Safety Route',   category: 'Solo'      },
  { icon: '📲', label: 'Auto Check-in',        category: 'Solo'      },
  { icon: '📋', label: 'Document Checklist',   category: 'Essentials'},
  { icon: '🛂', label: 'Visa Checker',         category: 'Essentials'},
  { icon: '🎒', label: 'Packing List',         category: 'Essentials'},
  { icon: '🏥', label: 'Travel Insurance',     category: 'Safety'    },
];

const CATEGORY_COLORS = {
  Transport: 'bg-blue-50 text-blue-600 border-blue-100',
  Finance:   'bg-green-50 text-green-600 border-green-100',
  Stay:      'bg-saffron-50 text-saffron-600 border-saffron-100',
  Friends:   'bg-purple-50 text-purple-600 border-purple-100',
  Family:    'bg-pink-50 text-pink-600 border-pink-100',
  Solo:      'bg-teal-50 text-teal-600 border-teal-100',
  Essentials:'bg-stone-50 text-stone-600 border-stone-100',
  Safety:    'bg-red-50 text-red-600 border-red-100',
};

export default function ComingSoon() {
  return (
    <div className="mt-12 mb-8">
      <div className="text-center mb-6">
        <p className="text-xs font-semibold text-stone-400 uppercase tracking-widest mb-1">Coming Soon</p>
        <h3 className="text-xl font-bold text-ink">More ways to travel smarter</h3>
      </div>
      <div className="flex flex-wrap gap-2 justify-center">
        {FEATURES.map((f, i) => (
          <div
            key={i}
            className={`flex items-center gap-2 px-3 py-2 rounded-full border text-sm font-medium opacity-70 cursor-default ${CATEGORY_COLORS[f.category]}`}
          >
            <span>{f.icon}</span>
            <span>{f.label}</span>
            <span className="text-xs opacity-60 font-normal">· Soon</span>
          </div>
        ))}
      </div>
    </div>
  );
}
