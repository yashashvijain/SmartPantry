import { useState } from 'react';
import FreshnessPicker from './FreshnessPicker';
import {
  LIQUID_CATEGORY, PRODUCE_CATEGORY, dateAfterDays, isLiquid, isProduce, suggestDays, toDateInputValue
} from '../lib/shelfLife';
import { Leaf, PlusCircle, Sparkles, ChevronDown } from 'lucide-react';

const CATEGORIES = [
  PRODUCE_CATEGORY, LIQUID_CATEGORY, 'Dairy & Eggs', 'Pantry Staples', 'Meat & Seafood', 
  'Bakery', 'Spices & Condiments', 'Other'
];

const PantryForm = ({ onItemAdded }) => {
  const [name, setName] = useState('');
  const [category, setCategory] = useState(PRODUCE_CATEGORY);
  const [quantity, setQuantity] = useState(1);
  // null until the user picks one, so liquids can start in litres
  const [chosenUnit, setChosenUnit] = useState(null);
  const [expirationDate, setExpirationDate] = useState('');
  // null until the user picks a time, so the suggestion can follow the name
  const [chosenDays, setChosenDays] = useState(null);
  // Liquids only: a sealed pack has a date on it, homemade or opened ones do not
  const [hasPrintedDate, setHasPrintedDate] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const liquid = isLiquid(category);
  const usesDays = isProduce(category) || (liquid && !hasPrintedDate);
  const unit = chosenUnit ?? (liquid ? 'L' : 'pcs');
  const suggestion = suggestDays(name, category);
  const freshDays = chosenDays ?? String(suggestion.days);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const useBy = usesDays ? toDateInputValue(dateAfterDays(Number(freshDays))) : expirationDate;
    if (!name || !quantity || !useBy) {
      setError('Please fill in all fields.');
      return;
    }
    setError('');
    setIsSubmitting(true);

    try {
      const response = await fetch('/api/pantry', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name,
          category,
          quantity: parseFloat(quantity),
          unit,
          expirationDate: useBy,
        }),
      });

      const data = await response.json();
      if (data.success) {
        // Reset form
        setName('');
        setCategory(PRODUCE_CATEGORY);
        setQuantity(1);
        setChosenUnit(null);
        setHasPrintedDate(false);
        setExpirationDate('');
        setChosenDays(null);
        onItemAdded(data.data);
      } else {
        setError(Array.isArray(data.error) ? data.error.join(', ') : data.error);
      }
    } catch (err) {
      setError('Failed to add item. Is the server running?');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-[#F9F6F0] border-2 border-[#E2EBE4] rounded-3xl p-6 shadow-rustic relative">
      <div className="absolute -top-3 -right-3 bg-[#E2EBE4] text-[#6D7E69] p-2 rounded-full shadow-sm">
        <Sparkles size={16} />
      </div>
      
      <h3 className="font-serif text-2xl text-[#4A3B32] mb-4 flex items-center gap-2">
        <Leaf className="text-[#8F9E8B]" size={20} />
        Stock the Shelves
      </h3>
      
      {error && (
        <div className="bg-[#F8EAE8] border border-[#B97C70] text-[#B97C70] px-4 py-2 rounded-xl text-sm mb-4">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Ingredient Name */}
        <div>
          <label className="block text-xs font-semibold text-[#7E6C5F] uppercase tracking-wider mb-1">
            Ingredient Name
          </label>
          <input
            type="text"
            placeholder="e.g., Wild Mushrooms, Fresh Milk"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full bg-[#FDFBF7] border-2 border-[#E2EBE4] rounded-xl px-4 py-2.5 text-[#4A3B32] focus:outline-none focus:border-[#8F9E8B] placeholder-[#7E6C5F]/40 font-sans"
            required
          />
        </div>

        {/* Category & Expiration Date */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-1 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#7E6C5F] uppercase tracking-wider mb-1">
              Category
            </label>
            <div className="relative">
              <select
                value={category}
                onChange={(e) => {
                  setCategory(e.target.value);
                  setChosenDays(null);
                }}
                className="w-full bg-[#FDFBF7] border-2 border-[#E2EBE4] rounded-xl pl-4 pr-10 py-2.5 text-[#4A3B32] focus:outline-none focus:border-[#8F9E8B] appearance-none cursor-pointer"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
              <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-[#7E6C5F]">
                <ChevronDown size={16} />
              </div>
            </div>
          </div>

          <div className="space-y-3">
          {liquid && (
            <div role="group" aria-label="Is there a date on the pack?" className="grid grid-cols-2 gap-1.5">
              {[
                { label: 'No date on it', value: false },
                { label: 'Has a date', value: true }
              ].map(({ label, value }) => (
                <button
                  key={label}
                  type="button"
                  aria-pressed={hasPrintedDate === value}
                  onClick={() => setHasPrintedDate(value)}
                  className={`text-xs font-semibold py-2 px-1 rounded-lg border cursor-pointer ${
                    hasPrintedDate === value
                      ? 'bg-[#6D7E69] border-[#6D7E69] text-white'
                      : 'bg-[#FDFBF7] border-[#E2EBE4] text-[#7E6C5F] hover:border-[#8F9E8B]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
          {usesDays ? (
            <FreshnessPicker
              days={freshDays}
              onChange={setChosenDays}
              suggestion={suggestion}
              itemName={name}
            />
          ) : (
            <div>
              <label className="block text-xs font-semibold text-[#7E6C5F] uppercase tracking-wider mb-1">
                Expiration Date
              </label>
              <input
                type="date"
                value={expirationDate}
                onChange={(e) => setExpirationDate(e.target.value)}
                className="w-full bg-[#FDFBF7] border-2 border-[#E2EBE4] rounded-xl px-3 py-2 text-[#4A3B32] focus:outline-none focus:border-[#8F9E8B] cursor-pointer"
                required
              />
            </div>
          )}
          </div>
        </div>

        {/* Quantity & Unit */}
        <div className="grid grid-cols-[2fr_3fr] gap-3">
          <div>
            <label className="block text-xs font-semibold text-[#7E6C5F] uppercase tracking-wider mb-1">
              Quantity
            </label>
            <input
              type="number"
              min="0.1"
              step="any"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="w-full bg-[#FDFBF7] border-2 border-[#E2EBE4] rounded-xl px-4 py-2.5 text-[#4A3B32] focus:outline-none focus:border-[#8F9E8B]"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#7E6C5F] uppercase tracking-wider mb-1">
              Unit
            </label>
            <div className="relative">
              <select
                value={unit}
                onChange={(e) => setChosenUnit(e.target.value)}
                className="w-full bg-[#FDFBF7] border-2 border-[#E2EBE4] rounded-xl pl-4 pr-10 py-2.5 text-[#4A3B32] focus:outline-none focus:border-[#8F9E8B] appearance-none cursor-pointer"
              >
                <option value="pcs">pieces (pcs)</option>
                <option value="g">grams (g)</option>
                <option value="kg">kilograms (kg)</option>
                <option value="ml">milliliters (ml)</option>
                <option value="L">liters (L)</option>
                <option value="cups">cups</option>
                <option value="tbsp">tablespoons</option>
                <option value="oz">ounces (oz)</option>
              </select>
              <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-[#7E6C5F]">
                <ChevronDown size={16} />
              </div>
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full key3d key-sage bg-[#8F9E8B] hover:bg-[#6D7E69] text-white font-semibold py-3 px-4 rounded-xl shadow-sm transition-colors duration-200 flex items-center justify-center gap-2 cursor-pointer mt-2"
        >
          <PlusCircle size={18} />
          {isSubmitting ? 'Placing on Shelf...' : 'Place on Shelf'}
        </button>
      </form>
    </div>
  );
};

export default PantryForm;
