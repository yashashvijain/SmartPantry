import PasswordInput from './PasswordInput';
import PasswordRules from './PasswordRules';
import { isStrongPassword } from '../lib/passwordRules';
import { useEffect, useState } from 'react';
import { ChevronLeft, KeyRound, Mail } from 'lucide-react';

const INPUT_CLASS = 'w-full bg-[#FDFBF7] border-2 border-[#E2EBE4] rounded-xl pl-10 pr-4 py-2.5 text-sm text-[#4A3B32] focus:outline-none focus:border-[#8F9E8B] placeholder-[#7E6C5F]/30';

const Field = ({ id, label, icon: Icon, className = '', ...inputProps }) => (
  <div>
    <label htmlFor={id} className="block text-[10px] font-semibold text-[#7E6C5F] uppercase tracking-wider mb-1">
      {label}
    </label>
    <div className="relative">
      <input id={id} className={`${INPUT_CLASS} ${className}`} required {...inputProps} />
      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#7E6C5F]/50">
        <Icon size={16} />
      </div>
    </div>
  </div>
);

const post = async (url, body) => {
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    return await response.json();
  } catch {
    return { success: false, error: 'Failed to connect to backend. Is the server running?' };
  }
};

// step: 'email' asks for a code, 'code' uses it to set a new password
const ForgotPassword = ({ step, email, onEmailChange, onCodeSent, onChangeEmail, onBack, onError, onLoginSuccess }) => {
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [emailed, setEmailed] = useState(true);
  const [secondsLeft, setSecondsLeft] = useState(0);

  useEffect(() => {
    if (secondsLeft <= 0) return undefined;
    const timer = setTimeout(() => setSecondsLeft(secondsLeft - 1), 1000);
    return () => clearTimeout(timer);
  }, [secondsLeft]);

  const requestCode = async (e) => {
    e.preventDefault();
    onError('');
    setLoading(true);
    const result = await post('/api/users/forgot-password', { emailOrPhone: email.trim() });
    setLoading(false);
    if (!result.success) {
      onError(result.error || 'Something went wrong.');
      return;
    }
    setCode('');
    setEmailed(result.data.emailed);
    setSecondsLeft(result.data.resendSeconds);
    onCodeSent();
  };

  const submitNewPassword = async (e) => {
    e.preventDefault();
    if (!isStrongPassword(password)) {
      onError('Your password is missing something. Check the list under it.');
      return;
    }
    onError('');
    setLoading(true);
    const result = await post('/api/users/reset-password', { emailOrPhone: email.trim(), code, password });
    setLoading(false);
    if (result.success) onLoginSuccess(result.data);
    else onError(result.error || 'Something went wrong.');
  };

  const submitClass = 'w-full key3d key-sage bg-[#8F9E8B] hover:bg-[#6D7E69] text-white font-semibold py-3 px-4 rounded-xl cursor-pointer text-sm shadow-sm disabled:opacity-60';
  const linkClass = 'text-xs font-bold text-[#B97C70] hover:text-[#4A3B32] underline cursor-pointer disabled:no-underline disabled:cursor-default disabled:text-[#7E6C5F]';

  return (
    <>
      {step === 'email' ? (
        <form onSubmit={requestCode} className="space-y-4">
          <Field
            id="reset-email"
            label="Email"
            icon={Mail}
            type="email"
            autoComplete="email"
            placeholder="cottage@kitchen.com"
            value={email}
            onChange={(e) => onEmailChange(e.target.value)}
            autoFocus
          />
          <button type="submit" disabled={loading} className={submitClass}>
            {loading ? 'Sending code...' : 'Email me a code'}
          </button>
        </form>
      ) : (
        <form onSubmit={submitNewPassword} className="space-y-4">
          <p role="status" className={`${emailed ? 'bg-[#E2EBE4]' : 'bg-[#F8EAE8] border border-[#B97C70]'} text-[#4A3B32] px-4 py-2.5 rounded-xl text-xs break-words`}>
            {emailed
              ? <>If <strong>{email.trim()}</strong> has an account, a code is on its way. It works for 10 minutes. Check spam too.</>
              : <><strong>No email was sent.</strong> This server has no email account set up yet (SMTP_USER and SMTP_PASS in backend/.env). If the account exists, its code is in the backend log.</>}
          </p>
          <Field
            id="reset-code"
            label="6-digit code"
            icon={KeyRound}
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{6}"
            title="The 6 digits from the email"
            placeholder="000000"
            className="tracking-[0.4em] font-semibold"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            autoFocus
          />
          <div>
            <label htmlFor="reset-password" className="block text-[10px] font-semibold text-[#7E6C5F] uppercase tracking-wider mb-1">
              New password
            </label>
            <PasswordInput
              id="reset-password"
              autoComplete="new-password"
              aria-describedby="reset-password-rules"
              placeholder="e.g. a phrase only you know"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <PasswordRules id="reset-password-rules" password={password} />
          <button type="submit" disabled={loading} className={submitClass}>
            {loading ? 'Unlocking...' : 'Save password and log in'}
          </button>
          <div className="flex flex-wrap justify-between gap-2">
            <button type="button" onClick={requestCode} disabled={loading || secondsLeft > 0} className={linkClass}>
              {secondsLeft > 0 ? `Send a new code in ${secondsLeft}s` : 'Send a new code'}
            </button>
            <button type="button" onClick={onChangeEmail} className={linkClass}>
              Use a different email
            </button>
          </div>
        </form>
      )}

      <div className="text-center mt-6 pt-4 border-t border-[#E2EBE4]/60">
        <button type="button" onClick={onBack} className={`${linkClass} inline-flex items-center gap-1`}>
          <ChevronLeft size={14} />
          Back to login
        </button>
      </div>
    </>
  );
};

export default ForgotPassword;
