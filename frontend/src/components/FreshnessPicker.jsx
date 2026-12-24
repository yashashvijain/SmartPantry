import { dateAfterDays } from '../lib/shelfLife';

const CHOICES = [
  { label: '3 days', days: 3 },
  { label: '1 week', days: 7 },
  { label: '2 weeks', days: 14 },
  { label: '1 month', days: 30 }
];

// Asks how long something will keep when it has no printed expiry date
const FreshnessPicker = ({ days, onChange, suggestion, itemName }) => {
  const isValid = Number.isInteger(Number(days)) && Number(days) >= 1 && Number(days) <= 365;
  const useBy = isValid
    ? dateAfterDays(Number(days)).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })
    : null;

  return (
    <div>
      <label htmlFor="freshness-days" className="block text-xs font-semibold text-[#7E6C5F] uppercase tracking-wider mb-1">
        Stays good for
      </label>
      <div className="relative">
        <input
          id="freshness-days"
          type="number"
          inputMode="numeric"
          min="1"
          max="365"
          step="1"
          value={days}
          onChange={(e) => onChange(e.target.value)}
          aria-describedby="freshness-hint"
          className="w-full bg-[#FDFBF7] border-2 border-[#E2EBE4] rounded-xl pl-4 pr-16 py-2.5 text-[#4A3B32] focus:outline-none focus:border-[#8F9E8B]"
          required
        />
        <span className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none text-sm text-[#7E6C5F]">
          {Number(days) === 1 ? 'day' : 'days'}
        </span>
      </div>
      <div className="grid grid-cols-4 gap-1.5 mt-2">
        {CHOICES.map((choice) => {
          const isChosen = Number(days) === choice.days;
          return (
            <button
              key={choice.days}
              type="button"
              aria-pressed={isChosen}
              onClick={() => onChange(String(choice.days))}
              className={`text-xs font-semibold py-1.5 px-1 rounded-lg border whitespace-nowrap cursor-pointer ${
                isChosen
                  ? 'bg-[#6D7E69] border-[#6D7E69] text-white'
                  : 'bg-[#FDFBF7] border-[#E2EBE4] text-[#7E6C5F] hover:border-[#8F9E8B]'
              }`}
            >
              {choice.label}
            </button>
          );
        })}
      </div>
      <p id="freshness-hint" className="text-xs text-[#7E6C5F] mt-2 break-words">
        {suggestion.isKnown && <>Typical for {itemName.trim()}: about {suggestion.days} days. </>}
        {useBy && <>Use by <strong className="text-[#4A3B32]">{useBy}</strong>.</>}
      </p>
    </div>
  );
};

export default FreshnessPicker;
