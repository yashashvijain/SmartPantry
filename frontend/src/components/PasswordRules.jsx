import { Check } from 'lucide-react';
import { PASSWORD_RULES } from '../lib/passwordRules';

const PasswordRules = ({ id, password }) => (
  <div id={id} className="mt-2 px-1">
    <p className="text-xs text-[#7E6C5F] mb-1.5">Your password must have:</p>
    <ul className="grid sm:grid-cols-2 gap-x-3 gap-y-1.5">
      {PASSWORD_RULES.map(({ label, test }) => {
        const met = test(password);
        return (
          <li key={label} className={`flex items-center gap-2 text-xs ${met ? 'text-[#6D7E69] font-semibold' : 'text-[#7E6C5F]'}`}>
            <span
              aria-hidden="true"
              className={`flex-none w-4 h-4 rounded-full border flex items-center justify-center ${met ? 'bg-[#6D7E69] border-[#6D7E69] text-white' : 'bg-[#FDFBF7] border-[#8F9E8B]'}`}
            >
              {met && <Check size={11} strokeWidth={3} />}
            </span>
            {label}
            <span className="sr-only">{met ? '(done)' : '(still needed)'}</span>
          </li>
        );
      })}
    </ul>
  </div>
);

export default PasswordRules;
