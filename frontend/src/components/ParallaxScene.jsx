import { useRef } from 'react';
import { Leaf } from 'lucide-react';
import { pointerOffset } from '../lib/pointer';

// depth: how far a leaf drifts with the pointer. Nearer leaves are bigger and move more.
const LEAVES = [
  { left: '3%', top: '10%', size: 130, turn: 12, depth: 34, delay: 0 },
  { left: '17%', top: '62%', size: 46, turn: -38, depth: 14, delay: -3 },
  { left: '27%', top: '14%', size: 26, turn: 70, depth: 7, delay: -5 },
  { left: '71%', top: '68%', size: 28, turn: 20, depth: 7, delay: -2 },
  { left: '79%', top: '16%', size: 48, turn: -70, depth: 14, delay: -6 },
  { left: '87%', top: '34%', size: 130, turn: -18, depth: 34, delay: -4 }
];

const ParallaxScene = ({ as: Tag = 'div', className = '', leafClassName = '', children }) => {
  const scene = useRef(null);

  const handleMove = (event) => {
    const offset = pointerOffset(event);
    if (!offset) return;
    scene.current.style.setProperty('--scene-x', offset.x.toFixed(3));
    scene.current.style.setProperty('--scene-y', offset.y.toFixed(3));
  };

  return (
    <Tag ref={scene} className={`scene ${className}`} onPointerMove={handleMove}>
      <div className={`scene-leaves ${leafClassName}`} aria-hidden="true">
        {LEAVES.map((leaf) => (
          <span
            key={leaf.left}
            className="scene-leaf"
            style={{ left: leaf.left, top: leaf.top, '--depth': `${leaf.depth}px` }}
          >
            <span className="scene-leaf-sway" style={{ '--turn': `${leaf.turn}deg`, animationDelay: `${leaf.delay}s` }}>
              <Leaf size={leaf.size} />
            </span>
          </span>
        ))}
      </div>
      {children}
    </Tag>
  );
};

export default ParallaxScene;
