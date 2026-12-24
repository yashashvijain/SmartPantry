import { useState } from 'react';
import { Eye, EyeOff, Lock } from 'lucide-react';

// A password box with a button that shows or hides what was typed
const PasswordInput = (inputProps) => {
  const [visible, setVisible] = useState(false);
  const label = visible ? 'Hide password' : 'Show password';

  return (
    <div className="relative">
      <input
        {...inputProps}
        type={visible ? 'text' : 'password'}
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        className="password-input w-full bg-[#FDFBF7] border-2 border-[#E2EBE4] rounded-xl pl-10 pr-12 py-2.5 text-sm text-[#4A3B32] focus:outline-none focus:border-[#8F9E8B] placeholder-[#7E6C5F]/30"
        required
      />
      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#7E6C5F]/50">
        <Lock size={16} />
      </div>
      <button
        type="button"
        onClick={() => setVisible(!visible)}
        // Keeps the cursor where it was in the password box
        onMouseDown={(e) => e.preventDefault()}
        aria-label={label}
        title={label}
        className="absolute inset-y-0 right-0 w-11 flex items-center justify-center rounded-xl text-[#7E6C5F] hover:text-[#4A3B32] cursor-pointer"
      >
        {visible ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  );
};

export default PasswordInput;
