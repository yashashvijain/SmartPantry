import { useRef, useState } from 'react';
import { Trash2, ShieldAlert, Check, Minus, Plus, RotateCw, Hourglass } from 'lucide-react';
import QuantityInput from './QuantityInput';
import Tilt from './Tilt';
import { LIQUID_CATEGORY, PRODUCE_CATEGORY, isLiquid, isProduce } from '../lib/shelfLife';
import { daysUntil, describeDays, freshness } from '../lib/expiry';

const CATEGORY_STYLES = {
  [PRODUCE_CATEGORY]: { tag: 'bg-[#E2EBE4] text-[#6D7E69]', contents: '#8F9E8B' },
  [LIQUID_CATEGORY]: { tag: 'bg-[#FAF3E3] text-[#7E6C5F]', contents: '#FAF3E3' },
  'Dairy & Eggs': { tag: 'bg-[#F8EAE8] text-[#B97C70]', contents: '#D3A297' },
  'Pantry Staples': { tag: 'bg-[#FAF3E3] text-[#C87A53]', contents: '#C87A53' }
};
const categoryName = (category) => {
  if (isProduce(category)) return PRODUCE_CATEGORY;
  return isLiquid(category) ? LIQUID_CATEGORY : category;
};
const DEFAULT_STYLE = { tag: 'bg-[#FAF6EE] text-[#7E6C5F]', contents: '#8C7565' };

const STATUS_STYLES = {
  expired: 'bg-[#F8EAE8] text-[#B97C70] border-[#B97C70]/30',
  warning: 'bg-[#FAF3E3] text-[#C87A53] border-[#C87A53]/30',
  fresh: 'bg-[#E2EBE4] text-[#6D7E69] border-[#6D7E69]/20'
};

const getStatus = (days) => {
  if (days < 0) return { type: 'expired', Icon: ShieldAlert };
  if (days <= 2) return { type: 'warning', Icon: Hourglass };
  return { type: 'fresh', Icon: Check };
};

const formatDate = (date) =>
  new Date(date).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

const Jar = ({ item, quantity, index, isHighlighted, onRequestDelete, onAdjust, onSetQuantity }) => {
  const [isTurned, setIsTurned] = useState(false);

  const days = daysUntil(item.expirationDate);
  const { type, Icon } = getStatus(days);
  const category = categoryName(item.category);
  const { tag, contents } = CATEGORY_STYLES[category] || DEFAULT_STYLE;
  const left = freshness(item);

  const turnButton = (
    <button
      type="button"
      onClick={() => setIsTurned(!isTurned)}
      className="jar-tool"
      aria-label={isTurned ? `Show front of ${item.name}` : `Turn ${item.name} around for details`}
      title="Turn the jar"
    >
      <RotateCw size={14} />
    </button>
  );

  // The contents sink as shelf life runs out, but never vanish completely
  const glass = (
    <>
      <div className="jar-contents" style={{ '--contents': contents, '--level': `${14 + left * 70}%` }} />
      <div className="jar-shine" />
    </>
  );

  return (
    <li
      id={`jar-${item._id}`}
      className={`jar-slot ${isHighlighted ? 'is-found' : ''}`}
      style={{ '--order': Math.min(index, 8) }}
    >
      <Tilt max={14} className="w-full">
        <div className={`jar ${isTurned ? 'is-turned' : ''}`}>
          <div className="jar-side" inert={isTurned}>
            <div className="jar-lid" />
            <div className="jar-glass">
              {glass}
              <div className="jar-body">
                <div className="flex items-center justify-between gap-1">
                  {turnButton}
                  <button
                    type="button"
                    onClick={() => onRequestDelete(item)}
                    className="jar-tool"
                    aria-label={`Remove ${item.name}`}
                    title="Remove item"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>

                <div className="jar-label">
                  <span className={`text-[9px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full ${tag}`}>
                    {category}
                  </span>
                  <h4 className="font-serif font-bold text-base leading-tight text-[#4A3B32] line-clamp-2 break-words mt-1.5" title={item.name}>
                    {item.name}
                  </h4>
                  <div className="jar-quantity flex items-center justify-center gap-1.5 mt-2">
                    <button type="button" onClick={() => onAdjust(item, -0.5)} className="jar-step" aria-label={`Use half a unit of ${item.name}`}>
                      <Minus size={12} strokeWidth={3} />
                    </button>
                    <span className="jar-quantity-value flex items-baseline justify-center gap-0.5 text-sm font-semibold text-[#4A3B32]">
                      <QuantityInput item={item} quantity={quantity} onCommit={(amount) => onSetQuantity(item, amount)} />
                      <span className="text-xs text-[#7E6C5F]">{item.unit}</span>
                    </span>
                    <button type="button" onClick={() => onAdjust(item, 0.5)} className="jar-step" aria-label={`Add half a unit of ${item.name}`}>
                      <Plus size={12} strokeWidth={3} />
                    </button>
                  </div>
                </div>

                <div className={`flex items-center justify-center gap-1 text-xs font-semibold py-1 px-2 rounded-lg border ${STATUS_STYLES[type]}`}>
                  <Icon size={12} />
                  <span>{describeDays(days, category)}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="jar-side jar-back" inert={!isTurned}>
            <div className="jar-lid" />
            <div className="jar-glass">
              {glass}
              <div className="jar-body">
                <div>{turnButton}</div>
                <dl className="jar-label text-xs text-[#7E6C5F]">
                  <dt className="font-semibold">Stocked</dt>
                  <dd className="font-serif text-sm font-bold text-[#4A3B32]">{formatDate(item.createdAt)}</dd>
                  <dt className="font-semibold mt-2">{isProduce(category) ? 'Best used by' : 'Best before'}</dt>
                  <dd className="font-serif text-sm font-bold text-[#4A3B32]">{formatDate(item.expirationDate)}</dd>
                </dl>
                <div className={`text-center text-xs font-semibold py-1 px-2 rounded-lg border ${STATUS_STYLES[type]}`}>
                  {Math.round(left * 100)}% shelf life left
                </div>
              </div>
            </div>
          </div>
        </div>
      </Tilt>
      <div className="jar-shadow" />
    </li>
  );
};

const saveQuantity = async (itemId, quantity) => {
  let response;
  try {
    response = await fetch(`/api/pantry/${itemId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ quantity })
    });
  } catch {
    return { error: 'the server is not responding. Check that it is running, then try again' };
  }
  if (response.status === 401) return { loggedOut: true };
  if (response.status === 404) return { error: 'this item is no longer in your pantry. Refresh the page' };
  const data = await response.json().catch(() => ({}));
  return data.success ? { item: data.data } : { error: 'something went wrong on the server. Please try again' };
};

const PantryShelf = ({ items, highlightedId, onRequestDelete, onItemUpdated, onLoggedOut }) => {
  // Amounts shown but not saved yet, by item id. The ref is what quick clicks
  // build on; the state copy is what gets drawn.
  const unsaved = useRef({});
  const [shownAmounts, setShownAmounts] = useState({});
  const saving = useRef(new Set());
  const [error, setError] = useState('');

  const setQuantity = async (item, amount) => {
    const quantity = Math.round(amount * 100) / 100;
    if (quantity <= 0) {
      onRequestDelete(item);
      return;
    }
    setError('');
    unsaved.current[item._id] = quantity;
    setShownAmounts({ ...unsaved.current });
    if (saving.current.has(item._id)) return; // The running save picks up the new amount

    saving.current.add(item._id);
    let sent;
    let result;
    do {
      sent = unsaved.current[item._id];
      result = await saveQuantity(item._id, sent);
    } while (result.item && unsaved.current[item._id] !== sent);
    saving.current.delete(item._id);
    delete unsaved.current[item._id];
    setShownAmounts({ ...unsaved.current });

    if (result.item) onItemUpdated(result.item);
    else if (result.loggedOut) onLoggedOut();
    else setError(`The amount of ${item.name} was not saved: ${result.error}.`);
  };

  const adjustQuantity = (item, change) =>
    setQuantity(item, (unsaved.current[item._id] ?? item.quantity) + change);

  return (
    <>
    {error && (
      <p role="alert" className="bg-[#F8EAE8] border border-[#B97C70] text-[#B97C70] px-4 py-2 rounded-xl text-sm mb-4">
        {error}
      </p>
    )}
    <div className="cabinet">
      {items.length === 0 ? (
        <div className="cabinet-shelves cabinet-empty">
          <div className="cabinet-sign">
            <p className="font-serif text-xl text-[#4A3B32]">Your shelves are empty</p>
            <p className="text-sm text-[#7E6C5F] mt-1">Add an ingredient and it will land here as a jar. 🌿</p>
          </div>
        </div>
      ) : (
        <ul className="cabinet-shelves">
          {items.map((item, index) => (
            <Jar
              key={item._id}
              item={item}
              quantity={shownAmounts[item._id] ?? item.quantity}
              index={index}
              isHighlighted={item._id === highlightedId}
              onRequestDelete={onRequestDelete}
              onAdjust={adjustQuantity}
              onSetQuantity={setQuantity}
            />
          ))}
        </ul>
      )}
    </div>
    </>
  );
};

export default PantryShelf;
