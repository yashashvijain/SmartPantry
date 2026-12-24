import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

// Rendered on the body so 3D transforms on the page cannot trap or clip it
const Modal = ({ label, onClose, dismissable = true, className = '', children }) => {
  const dialog = useRef(null);

  useEffect(() => {
    const opener = document.activeElement;
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    dialog.current.focus();
    return () => {
      document.body.style.overflow = overflow;
      opener?.focus?.();
    };
  }, []);

  const handleKeyDown = (event) => {
    if (event.key === 'Escape' && dismissable) {
      onClose();
      return;
    }
    if (event.key !== 'Tab') return;
    // Keep keyboard focus inside the dialog
    const focusable = [...dialog.current.querySelectorAll('button, input, select, textarea, a[href]')]
      .filter(el => !el.disabled);
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog.current)) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first?.focus();
    }
  };

  return createPortal(
    <div
      className="modal-veil fixed inset-0 bg-[#4A3B32]/40 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      onMouseDown={(event) => {
        if (dismissable && event.target === event.currentTarget) onClose();
      }}
      onKeyDown={handleKeyDown}
    >
      <div
        ref={dialog}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        className={`modal-book bg-[#FDFBF7] border-2 border-[#E2EBE4] rounded-3xl w-full relative font-sans outline-none ${className}`}
      >
        {children}
      </div>
    </div>,
    document.body
  );
};

export default Modal;
