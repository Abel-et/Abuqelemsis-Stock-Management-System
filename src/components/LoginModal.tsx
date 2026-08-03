import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { AbuqelemsisLogo } from './AbuqelemsisLogo';
import { KeyRound, User, Eye, EyeOff, CheckSquare, Square, Globe, X } from 'lucide-react';

export const LoginModal: React.FC = () => {
  const { login } = useAuth();
  const { language, toggleLanguage, t } = useLanguage();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [isForgotPasswordOpen, setIsForgotPasswordOpen] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(username, password);
    } catch (err: any) {
      setError(err.message || (language === 'am' ? 'የመግቢያ መረጃው ትክክል አይደለም። እባክዎ እንደገና ይሞክሩ።' : 'Login failed. Please check credentials.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#2a1b18] flex items-center justify-center p-4">
      <div className="bg-[#fcfcfb] rounded-3xl shadow-2xl border border-[#e2e2d8] w-full max-w-md overflow-hidden transition-all my-auto">
        {/* Header Banner with Logo & Language Toggle */}
        <div className="bg-[#2a1b18] text-white p-6 sm:p-8 text-center relative border-b border-[#4d2d27]">
          {/* Top Language Toggle Button */}
          <button
            onClick={toggleLanguage}
            className="absolute top-4 right-4 flex items-center gap-1.5 bg-[#42221b] hover:bg-[#522b22] text-amber-200 hover:text-white px-3 py-1.5 rounded-full text-xs font-bold border border-[#6b352b] transition shadow-xs"
          >
            <Globe className="w-3.5 h-3.5 text-amber-300" />
            <span className="font-serif">{language === 'am' ? 'አማርኛ' : 'English'}</span>
          </button>

          <div className="flex justify-center mb-3">
            <AbuqelemsisLogo size="lg" variant="badge" />
          </div>

          <h2 className="text-2xl sm:text-3xl font-serif font-extrabold text-[#fcfcfb] tracking-wide mt-2">
            አቡቀለምሲስ
          </h2>
          <p className="text-amber-200/95 text-xs font-serif font-semibold mt-1">
            መጻሕፍት እና መንፈሳዊ ስጦታዎች ሱቅ
          </p>
          <div className="mt-2 text-[11px] text-[#e2d2ce] font-medium flex items-center justify-center gap-2">
            <span>ጥራት መለያችን✨</span>
            <span>•</span>
            <span>ይመርጡናል✨</span>
          </div>
        </div>

        {/* Login Form Body */}
        <div className="p-6 sm:p-7 space-y-5">
          {error && (
            <div className="bg-red-50 text-red-800 p-3.5 rounded-2xl text-xs border border-red-200 font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-[#5d1123] uppercase mb-1">
                {language === 'am' ? 'የተጠቃሚ ስም ወይም ስልክ' : 'Username or Phone Number'}
              </label>
              <div className="relative">
                <User className="w-4 h-4 absolute left-3.5 top-3 text-[#a3a395]" />
                <input
                  type="text"
                  required
                  value={username}
                  onChange={e => setUsername(e.target.value)}
                  className="w-full text-sm pl-10 pr-3 py-2.5 border border-[#e2e2d8] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#5d1123] bg-[#fdfbf9] text-[#2d2d2d] font-medium"
                  placeholder={language === 'am' ? 'የተጠቃሚ ስም ያስገቡ' : 'Enter username'}
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-bold text-[#5d1123] uppercase">
                  {t('auth.passcode')}
                </label>
                <button
                  type="button"
                  onClick={() => setIsForgotPasswordOpen(true)}
                  className="text-xs text-[#5d1123] hover:underline font-semibold"
                >
                  {language === 'am' ? 'የይለፍ ቃል ረስተዋል?' : 'Forgot password?'}
                </button>
              </div>
              <div className="relative">
                <KeyRound className="w-4 h-4 absolute left-3.5 top-3 text-[#a3a395]" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className="w-full text-sm pl-10 pr-10 py-2.5 border border-[#e2e2d8] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#5d1123] bg-[#fdfbf9] text-[#2d2d2d] font-medium"
                  placeholder={language === 'am' ? 'የይለፍ ቃል ያስገቡ' : 'Enter password'}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-3 text-[#a3a395] hover:text-[#2d2d2d]"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <label className="flex items-center gap-2 text-xs font-medium text-[#5d1123] cursor-pointer">
                <button
                  type="button"
                  onClick={() => setRememberMe(!rememberMe)}
                  className="text-[#5d1123]"
                >
                  {rememberMe ? <CheckSquare className="w-4 h-4 text-[#5d1123]" /> : <Square className="w-4 h-4 text-[#a3a395]" />}
                </button>
                {language === 'am' ? 'በዚህ መሳሪያ ላይ አስታውሰኝ' : 'Remember me on this device'}
              </label>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-[#5d1123] hover:bg-[#4a0d1b] text-white py-3 rounded-xl text-sm font-bold transition duration-150 flex items-center justify-center gap-2 shadow-md disabled:opacity-50"
            >
              {submitting
                ? (language === 'am' ? 'በማረጋገጥ ላይ...' : 'Authenticating...')
                : t('auth.login')}
            </button>
          </form>
        </div>
      </div>

      {/* Forgot Password Modal */}
      {isForgotPasswordOpen && (
        <div className="fixed inset-0 bg-[#2a1b18]/80 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-[#fcfcfb] rounded-2xl p-6 border border-[#e2e2d8] shadow-2xl max-w-sm w-full space-y-4">
            <div className="flex items-center justify-between border-b border-[#e2e2d8] pb-3">
              <h3 className="font-serif font-bold text-[#2d2d2d] text-base">
                {language === 'am' ? 'የይለፍ ቃል መልሶ ማግኛ' : 'Password Recovery'}
              </h3>
              <button onClick={() => setIsForgotPasswordOpen(false)} className="text-[#a3a395] hover:text-[#2d2d2d]">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-[#5d1123] leading-relaxed">
              {language === 'am'
                ? 'የይለፍ ቃልዎን ለመቀየር እባክዎ የሱቁን ባለቤት ያነጋግሩ። ባለቤቱ በ«መቼቶች» ገጽ ላይ የሰራተኞችን የይለፍ ቃል ማስተካከል ይችላል።'
                : 'To reset your password, please contact the Shop Owner. Owners can reset staff passwords from the Users & Settings tab.'}
            </p>
            <button
              onClick={() => setIsForgotPasswordOpen(false)}
              className="w-full bg-[#5d1123] text-white py-2.5 rounded-xl text-xs font-bold"
            >
              {language === 'am' ? 'ተረድቻለሁ' : 'Got it'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

