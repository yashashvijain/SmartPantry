import { useState } from 'react';
import { Check } from 'lucide-react';

// Ingredients or steps that can be ticked off while cooking
const CheckList = ({ items = [], ordered = false, className = '' }) => {
  const [done, setDone] = useState(() => new Set());

  const toggle = (index) => {
    setDone(prev => {
      const next = new Set(prev);
      if (!next.delete(index)) next.add(index);
      return next;
    });
  };

  const List = ordered ? 'ol' : 'ul';

  return (
    <List className={className}>
      {items.map((item, index) => (
        <li key={index}>
          <label className={`tick-row ${done.has(index) ? 'is-done' : ''}`}>
            <input
              type="checkbox"
              className="sr-only"
              checked={done.has(index)}
              onChange={() => toggle(index)}
            />
            <span className="tick-coin" aria-hidden="true">
              <span className="tick-face">{ordered ? index + 1 : ''}</span>
              <span className="tick-face tick-face-back"><Check size={12} strokeWidth={3} /></span>
            </span>
            <span>{item}</span>
          </label>
        </li>
      ))}
    </List>
  );
};

export default CheckList;
