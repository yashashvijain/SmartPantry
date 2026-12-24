// Pointer position inside an element, from -1 to 1 on each axis.
// Null for touch, and for people who prefer reduced motion.
export const pointerOffset = (event) => {
  if (event.pointerType !== 'mouse') return null;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
  const box = event.currentTarget.getBoundingClientRect();
  return {
    x: ((event.clientX - box.left) / box.width) * 2 - 1,
    y: ((event.clientY - box.top) / box.height) * 2 - 1
  };
};
