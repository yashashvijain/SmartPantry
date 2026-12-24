import { useRef } from 'react';
import { pointerOffset } from '../lib/pointer';

// Leans its content towards the pointer. The outer element stays still, so the
// hover area does not move away from the pointer while the content tilts.
const Tilt = ({ children, max = 8, className = '', innerClassName = '', ...rest }) => {
  const inner = useRef(null);

  const handleMove = (event) => {
    // Hold still over buttons and boxes, so they do not slide away mid-click
    if (event.target.closest('button, input')) return;
    const offset = pointerOffset(event);
    if (!offset) return;
    const { style } = inner.current;
    style.setProperty('--tilt-x', `${(-offset.y * max).toFixed(2)}deg`);
    style.setProperty('--tilt-y', `${(offset.x * max).toFixed(2)}deg`);
    style.setProperty('--glare-x', `${((offset.x + 1) * 50).toFixed(1)}%`);
    style.setProperty('--glare-y', `${((offset.y + 1) * 50).toFixed(1)}%`);
  };

  const handleLeave = () => {
    inner.current.style.setProperty('--tilt-x', '0deg');
    inner.current.style.setProperty('--tilt-y', '0deg');
  };

  return (
    <div className={`tilt ${className}`} onPointerMove={handleMove} onPointerLeave={handleLeave} {...rest}>
      <div ref={inner} className={`tilt-inner ${innerClassName}`}>{children}</div>
    </div>
  );
};

export default Tilt;
