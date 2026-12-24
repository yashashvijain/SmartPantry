import { useState } from 'react';
import { Leaf, Mail, User, Sparkles, ChevronRight, ChevronLeft } from 'lucide-react';
import ForgotPassword from './ForgotPassword';
import PasswordInput from './PasswordInput';
import PasswordRules from './PasswordRules';
import { isStrongPassword } from '../lib/passwordRules';
import Tilt from './Tilt';
import ParallaxScene from './ParallaxScene';

const SHELF_JARS = [
  { contents: '#8F9E8B', level: '72%' },
  { contents: '#C87A53', level: '48%' },
  { contents: '#D3A297', level: '80%' },
  { contents: '#8C7565', level: '58%' }
];

const INTEREST_TAGS = [
  '🧀 Paneer Lover',
  '🍝 Continental Pasta',
  '☕ Café Coffee & Matcha',
  '🍟 Street Snacks',
  '🍰 Desserts',
  '🍕 Cheesy Pizza',
  '🥑 Avocado & Healthy',
  '🌶️ Spicy Indian Tadka',
  '🍔 Loaded Burgers',
  '🥤 Mojitos & Coolers',
  '🍜 Ramen Noodles',
  '🥞 Waffles & Pancakes'
];

const AuthScreen = ({ onLoginSuccess }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [step, setStep] = useState(1); // 1 = credentials, 2 = interests (only for signup)
  
  // Password reset: null when not resetting, otherwise 'email' or 'code'
  const [resetStep, setResetStep] = useState(null);

  // Credentials
  const [name, setName] = useState('');
  const [emailOrPhone, setEmailOrPhone] = useState('');
  const [password, setPassword] = useState('');
  
  // Interests (Pinterest/Spotify Style)
  const [selectedInterests, setSelectedInterests] = useState([]);

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const toggleInterest = (interest) => {
    setSelectedInterests(prev => 
      prev.includes(interest) ? prev.filter(i => i !== interest) : [...prev, interest]
    );
  };

  const handleNextStep = (e) => {
    e.preventDefault();
    if (!name || !emailOrPhone || !password) {
      setError('Please fill in all fields.');
      return;
    }
    if (!isStrongPassword(password)) {
      setError('Your password is missing something. Check the list under it.');
      return;
    }
    setError('');
    setStep(2);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const url = isLogin ? '/api/users/login' : '/api/users/register';
    const body = isLogin 
      ? { emailOrPhone, password } 
      : { 
          name, 
          emailOrPhone, 
          password,
          foodInterests: selectedInterests,
          selectedTheme: 'winter' // Default theme
        };

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });

      const data = await response.json();
      if (data.success) {
        onLoginSuccess(data.data);
      } else {
        setError(data.error || 'Something went wrong.');
        if (data.error && data.error.includes('exists')) {
          setStep(1);
        }
      }
    } catch (err) {
      setError('Failed to connect to backend. Is the server running?');
    } finally {
      setLoading(false);
    }
  };

  const showResetStep = (nextStep) => {
    setError('');
    setResetStep(nextStep);
  };

  let title = isLogin ? 'Enter the Cottage' : 'Welcome to the Hearth';
  let subtitle = 'Welcome back! Pour a cup of tea and unlock the pantry.';
  if (resetStep) {
    title = resetStep === 'email' ? 'Lost Your Key?' : 'Cut a New Key';
    subtitle = resetStep === 'email'
      ? 'Tell us your email and we will send a one-time code.'
      : 'Enter your code and choose a new password.';
  } else if (!isLogin) {
    subtitle = step === 1
      ? 'Join our cozy circle to track shelves and share recipe magic.'
      : 'Select your culinary tastes so the kitchen matches your preferences! 🌾';
  }

  return (
    <ParallaxScene
      as="main"
      leafClassName="text-[#8F9E8B]/25 select-none"
      className="min-h-screen bg-[#FDFBF7] flex items-center justify-center p-4 font-sans"
    >
      <div className="login-shelf" aria-hidden="true">
        {SHELF_JARS.map((jar) => (
          <div key={jar.contents} className="login-jar">
            <div className="jar-lid" />
            <div className="jar-glass">
              <div className="jar-contents" style={{ '--contents': jar.contents, '--level': jar.level }} />
              <div className="jar-shine" />
            </div>
          </div>
        ))}
      </div>

      <Tilt max={4} className="max-w-lg w-full relative z-10">
      {/* The key replays the turn whenever the card shows a new face */}
      <div
        key={resetStep ? 'reset' : isLogin ? 'login' : `signup-${step}`}
        className="turn-in bg-[#F9F6F0] border-2 border-[#E2EBE4] rounded-3xl p-8 w-full shadow-rustic relative"
      >
        <div className="absolute -top-3 -right-3 bg-[#E2EBE4] text-[#6D7E69] p-2 rounded-full shadow-sm">
          <Sparkles size={16} />
        </div>

        {/* Brand Header */}
        <div className="text-center mb-6">
          <div className="flex justify-center items-center gap-1.5 text-[#8F9E8B] mb-2">
            <Leaf size={20} />
            <span className="text-xs font-semibold tracking-widest uppercase">Cottage Kitchen</span>
          </div>
          <h2 className="font-serif text-3xl font-bold text-[#4A3B32]">
            {title}
          </h2>
          <p className="text-xs text-[#7E6C5F] mt-1 font-serif italic">
            {subtitle}
          </p>
        </div>

        {error && (
          <div role="alert" className="bg-[#F8EAE8] border border-[#B97C70] text-[#B97C70] px-4 py-2.5 rounded-xl text-xs mb-4">
            {error}
            {!isLogin && error.includes('exists') && (
              <div className="flex flex-wrap gap-4 mt-2">
                <button
                  type="button"
                  onClick={() => { setIsLogin(true); setPassword(''); showResetStep(null); }}
                  className="font-bold underline cursor-pointer hover:text-[#4A3B32]"
                >
                  Log in instead
                </button>
                <button
                  type="button"
                  onClick={() => { setIsLogin(true); setPassword(''); showResetStep('email'); }}
                  className="font-bold underline cursor-pointer hover:text-[#4A3B32]"
                >
                  Reset the password
                </button>
              </div>
            )}
          </div>
        )}

        {resetStep ? (
          <ForgotPassword
            step={resetStep}
            email={emailOrPhone}
            onEmailChange={setEmailOrPhone}
            onCodeSent={() => setResetStep('code')}
            onChangeEmail={() => showResetStep('email')}
            onBack={() => showResetStep(null)}
            onError={setError}
            onLoginSuccess={onLoginSuccess}
          />
        ) : isLogin || step === 1 ? (
          /* --- STEP 1: LOGIN OR REGISTER CREDENTIALS --- */
          <form onSubmit={isLogin ? handleSubmit : handleNextStep} className="space-y-4">
            {!isLogin && (
              <div>
                <label className="block text-[10px] font-semibold text-[#7E6C5F] uppercase tracking-wider mb-1">
                  Your Name
                </label>
                <div className="relative">
                  <input
                    type="text"
                    placeholder="e.g. Daisy Green"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-[#FDFBF7] border-2 border-[#E2EBE4] rounded-xl pl-10 pr-4 py-2.5 text-sm text-[#4A3B32] focus:outline-none focus:border-[#8F9E8B] placeholder-[#7E6C5F]/30"
                    required
                  />
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#7E6C5F]/50">
                    <User size={16} />
                  </div>
                </div>
              </div>
            )}

            <div>
              <label className="block text-[10px] font-semibold text-[#7E6C5F] uppercase tracking-wider mb-1">
                Email or Phone Number
              </label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="cottage@kitchen.com or 9876543210"
                  value={emailOrPhone}
                  onChange={(e) => setEmailOrPhone(e.target.value)}
                  className="w-full bg-[#FDFBF7] border-2 border-[#E2EBE4] rounded-xl pl-10 pr-4 py-2.5 text-sm text-[#4A3B32] focus:outline-none focus:border-[#8F9E8B] placeholder-[#7E6C5F]/30"
                  required
                />
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#7E6C5F]/50">
                  <Mail size={16} />
                </div>
              </div>
            </div>

            <div>
              <label htmlFor="auth-password" className="block text-[10px] font-semibold text-[#7E6C5F] uppercase tracking-wider mb-1">
                Password
              </label>
              <PasswordInput
                id="auth-password"
                placeholder={isLogin ? '••••••••' : 'e.g. a phrase only you know'}
                autoComplete={isLogin ? 'current-password' : 'new-password'}
                aria-describedby={isLogin ? undefined : 'signup-password-rules'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              {!isLogin && <PasswordRules id="signup-password-rules" password={password} />}
              {isLogin && (
                <div className="text-right mt-2">
                  <button
                    type="button"
                    onClick={() => showResetStep('email')}
                    className="text-xs font-bold text-[#B97C70] hover:text-[#4A3B32] underline cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full key3d key-sage bg-[#8F9E8B] hover:bg-[#6D7E69] text-white font-semibold py-3 px-4 rounded-xl shadow-sm transition-colors duration-200 cursor-pointer mt-2 text-sm flex items-center justify-center gap-2"
            >
              {isLogin ? (
                loading ? 'Unlocking Cottage...' : 'Unlock Pantry'
              ) : (
                <>
                  Next: Customize Taste
                  <ChevronRight size={16} />
                </>
              )}
            </button>
          </form>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6 enter">
            <div>
              <span className="block text-sm font-serif font-bold text-[#4A3B32] mb-1">
                What are you craving? 🍰
              </span>
              <p className="text-xs text-[#7E6C5F] mb-4">
                Select your favorite food interests (just like Spotify or Pinterest) to personalize your kitchen feed!
              </p>

              <div className="flex flex-wrap gap-2.5 max-h-[260px] overflow-y-auto pr-1 py-1">
                {INTEREST_TAGS.map((interest) => {
                  const selected = selectedInterests.includes(interest);
                  return (
                    <button
                      key={interest}
                      type="button"
                      onClick={() => toggleInterest(interest)}
                      aria-pressed={selected}
                      className={`px-4 py-2 rounded-full border-2 text-xs font-bold chip3d cursor-pointer flex items-center gap-1.5 ${
                        selected
                          ? 'bg-[#C87A53] border-[#C87A53] text-white shadow-md'
                          : 'bg-[#FDFBF7] border-[#E2EBE4] text-[#7E6C5F] hover:bg-[#E2EBE4]/30 hover:border-[#8F9E8B]'
                      }`}
                    >
                      {interest}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="flex gap-4 pt-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="flex-1 key3d key-mist bg-[#E2EBE4] hover:bg-[#8F9E8B]/20 text-[#6D7E69] font-semibold py-3 px-4 rounded-xl cursor-pointer text-sm flex items-center justify-center gap-1.5"
              >
                <ChevronLeft size={16} />
                Back
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex-grow key3d key-sage bg-[#8F9E8B] hover:bg-[#6D7E69] text-white font-semibold py-3 px-4 rounded-xl cursor-pointer text-sm shadow-sm flex items-center justify-center gap-1.5"
              >
                {loading ? 'Creating Key...' : 'Complete Register 🧚'}
              </button>
            </div>
          </form>
        )}

        {/* Form Toggle Footer */}
        {step === 1 && !resetStep && (
          <div className="text-center mt-6 pt-4 border-t border-[#E2EBE4]/60">
            <p className="text-xs text-[#7E6C5F]">
              {isLogin ? "Don't have a kitchen profile yet?" : 'Already registered in the circle?'}
            </p>
            <button
              onClick={() => {
                setIsLogin(!isLogin);
                setError('');
                setStep(1);
              }}
              className="text-xs font-bold text-[#D3A297] hover:text-[#B97C70] mt-1 underline cursor-pointer"
            >
              {isLogin ? 'Create kitchen key' : 'Login to dashboard'}
            </button>
          </div>
        )}

      </div>
      </Tilt>
    </ParallaxScene>
  );
};

export default AuthScreen;
