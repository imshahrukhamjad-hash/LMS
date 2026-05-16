import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { GoogleLogin } from '@react-oauth/google';
import { useNavigate, Link, useLocation, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowRight, User, CreditCard,
  CheckCircle2, Globe,
  GraduationCap, Briefcase,
  Zap, Sparkles, ShieldCheck, Shield
} from 'lucide-react';
export default function Register() {
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const initialRole = location.state?.role || 'student';
  const [role, setRole] = useState(initialRole);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showTeacherModal, setShowTeacherModal] = useState(false);
  const [teacherTermsAgreed, setTeacherTermsAgreed] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [successRole, setSuccessRole] = useState('student');
  const [successData, setSuccessData] = useState(null);
  const [authError, setAuthError] = useState('');
  const [showAuthErrorModal, setShowAuthErrorModal] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('LIVE VIRTUAL');
  const [emailError, setEmailError] = useState('');
  const [checkingEmail, setCheckingEmail] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  const navigate = useNavigate();
  const { login, oauthLogin, register, isFocused, setIsFocused } = useAuth();
  const dropdownRef = useRef(null);

  // Reset focus on unmount or when modal toggles
  useEffect(() => {
    if (showTeacherModal) setIsFocused(true);
    return () => setIsFocused(false);
  }, [setIsFocused, showTeacherModal]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Check if email already exists
  const checkEmailExists = async (emailToCheck) => {
    if (!emailToCheck) {
      setEmailError('');
      return false;
    }

    setCheckingEmail(true);
    try {
      const finalEmail = emailToCheck;
      const response = await axios.post('/check-email', {
        email: finalEmail
      });
      if (response.data.exists) {
        setAuthError('Email Already Registered! Try Another');
        setShowAuthErrorModal(true);
        setEmailError('❌ Email Already Registered! Try Another');
        setCheckingEmail(false);
        return true;
      } else {
        setEmailError('');
        setCheckingEmail(false);
        return false;
      }
    } catch (err) {
      console.error('Error checking email:', err);
      setEmailError('');
      setCheckingEmail(false);
      return false;
    }
  };

  const completeRegistration = async (name, email, password, category, country, planType) => {
    console.log('completeRegistration called with category:', category, 'country:', country, 'planType:', planType);
    try {
      const resp = await axios.post('/payment/register-with-payment', {
        name,
        email,
        password,
        category,
        country,
        planType
      });
      console.log('register-with-payment response', resp.data);
      // Registration successful, log the user in automatically
      if (password && password.startsWith('google-auth-')) {
        oauthLogin(resp.data.user);
      } else {
        await login(email, password);
      }
      setSuccessRole('teacher');
      setSuccessData(resp.data.user);
      setShowSuccessModal(true);
    } catch (err) {
      console.error('Registration error detail:', err); // Log full error internally for debugging
      setAuthError('Registration verification encountered an issue. Please try again.');
      setShowAuthErrorModal(true);
    }
  };

  const paymentProcessed = useRef(false);

  useEffect(() => {
    const payment = searchParams.get('payment');
    if (payment === 'success' && !paymentProcessed.current) {
      paymentProcessed.current = true;
      const nameParam = searchParams.get('name');
      const emailParam = searchParams.get('email');
      const passwordParam = searchParams.get('password');
      const roleParam = searchParams.get('role');
      const categoryParam = searchParams.get('category');

      if (nameParam && emailParam && passwordParam && roleParam === 'teacher') {
        const countryParam = searchParams.get('country');
        const planParam = searchParams.get('planType');
        // Set selected category from URL params
        console.log('Payment success detected, categoryParam:', categoryParam, 'countryParam:', countryParam, 'planParam:', planParam);
        setSelectedCategory(categoryParam);
        if (countryParam) setCountry(countryParam);
        
        // Remove payment params to prevent duplicate calls visually and semantically
        searchParams.delete('payment');
        navigate({ search: searchParams.toString() }, { replace: true });
        
        // Complete registration (include category, country and plan)
        completeRegistration(nameParam, emailParam, passwordParam, categoryParam, countryParam, planParam);
      }
    }
  }, [searchParams, navigate]);

  const roleStyles = {
    student: {
      color: 'text-blue-400',
      bg: 'bg-blue-600',
      icon: <GraduationCap size={16} />,
      image: 'https://images.unsplash.com/photo-1515187029135-18ee286d815b?q=80&w=1000&auto=format&fit=crop',
    },
    teacher: {
      color: 'text-purple-400',
      bg: 'bg-purple-600',
      icon: <Briefcase size={16} />,
      image: 'https://images.unsplash.com/photo-1509062522246-3755977927d7?q=80&w=1000&auto=format&fit=crop',
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    // Manual registration is deprecated in favor of Google OAuth
    setAuthError('Please use Signup with Google to securely register your account.');
    setShowAuthErrorModal(true);
  };

  const handleGoogleSuccess = async (response, targetRole = 'student') => {
    setLoading(true);
    try {
      const { credential } = response;
      const res = await axios.post('/google-auth', {
        credential,
        role: targetRole
      });
      
      if (res.data.needsRegistration) {
        // Registration/Payment required before user is created in DB
        setName(res.data.user.name);
        setEmail(res.data.user.email);
        setPassword(`google-auth-${res.data.googleId}`); // Use Google ID for authentication consistency
        setRole('teacher');
        setShowTeacherModal(true);
        return;
      }

      if (res.data.user) {
        // Approved user logic
        oauthLogin(res.data.user);
        setSuccessRole(res.data.user.role);
        setSuccessData(res.data.user);
        setShowSuccessModal(true);
      }
    } catch (error) {
      console.error('Google registration error:', error);
      setAuthError(error.response?.data?.message || 'Google authentication failed. Please try again.');
      setShowAuthErrorModal(true);
    } finally {
      setLoading(false);
    }
  };

  const handleProceedPayment = async () => {
    setLoading(true);
    try {
      const finalEmail = email;
      const response = await axios.post('/payment/create-checkout-session', {
        name,
        email: finalEmail,
        password,
        category: selectedCategory,
        country: '' // Country selection removed as per request
      });
      if (response.data.url) {
        window.location.href = response.data.url;
      }
    } catch (error) {
      console.error('Payment error:', error);
      setAuthError(error.response?.data?.error || 'Payment failed securely. Please review your details.');
      setShowAuthErrorModal(true);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex flex-col lg:flex-row overflow-y-auto lg:overflow-hidden font-sans bg-black">
      {/* left half with image */}
      <div
        className={`hidden lg:flex lg:w-1/2 relative z-0 transition-all duration-1000 ease-[0.16, 1.0, 0.3, 1] ${isFocused ? 'blur-2xl scale-95 opacity-50' : ''}`}
      >
        <AnimatePresence mode="wait">
          <motion.img
            key={roleStyles[role].image}
            src={roleStyles[role].image}
            initial={{ opacity: 0, scale: 1.1 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.8 }}
            className="w-full h-full object-cover"
          />
        </AnimatePresence>
        <div className="absolute inset-0 bg-gradient-to-b from-black/40 to-black/80" />
        <div className="absolute inset-0 flex flex-col justify-center items-start p-14">
          <h1 className="text-6xl font-black leading-none text-white tracking-tighter uppercase italic">
            BECOME <br /><span className={`${roleStyles[role].color} drop-shadow-[0_0_15px_rgba(255,255,255,0.2)]`}>{role}</span>
          </h1>
          <p className="mt-4 text-base text-gray-400 max-w-sm font-medium leading-relaxed italic tracking-tighter">
            Elevate your learning journey with pro-grade tools.
          </p>
        </div>
      </div>


      {/* Immersive Focus Backdrop */}
      <AnimatePresence>
        {isFocused && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-xl z-20 pointer-events-none transition-all duration-1000"
          />
        )}
      </AnimatePresence>


      <div
        className="w-full lg:w-1/2 flex items-center justify-center bg-[#050505] px-4 sm:px-6 lg:px-16 pt-28 pb-12 lg:pt-28 lg:pb-12 h-screen overflow-y-auto"
      >
        <div
          onMouseEnter={() => setIsFocused(true)}
          onMouseLeave={() => {
            setIsFocused(false);
            if (document.activeElement instanceof HTMLElement) {
              document.activeElement.blur();
            }
          }}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          className={`w-full max-w-[460px] relative z-30 transition-all duration-1000 ease-[0.16, 1.0, 0.3, 1] ${isFocused ? 'scale-[1.05] translate-y-[-10px]' : 'scale-100 translate-y-0'}`}
        >

          {/* Main Form Container */}
          <div
            className="group relative rounded-[2rem] p-[1px] overflow-hidden"
          >
            {/* Animated Gradient Border */}
            <div className="absolute inset-0 bg-gradient-to-br from-white/20 via-white/5 to-transparent opacity-50 group-hover:opacity-100 transition-opacity duration-1000"></div>
            
            <div className="relative bg-[#0a0a0c] rounded-[2rem] p-6 sm:p-10 shadow-[0_20px_50px_rgba(0,0,0,0.8)] backdrop-blur-3xl overflow-hidden flex flex-col items-center">
              
              {/* Background ambient glow based on role */}
              <div className={`absolute top-0 left-1/2 -translate-x-1/2 w-full h-32 blur-[100px] pointer-events-none transition-all duration-1000 ${role === 'teacher' ? 'bg-purple-900/40' : 'bg-blue-900/40'}`}></div>

              {/* Header section */}
              <div className="mb-8 text-center relative z-10 w-full">
                <div className="inline-flex items-center justify-center p-3 mb-4 rounded-2xl bg-white/5 border border-white/10 shadow-2xl backdrop-blur-xl">
                  <Sparkles size={20} className={role === 'teacher' ? 'text-purple-400' : 'text-blue-400'} />
                </div>
                <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tighter uppercase leading-none mb-3">
                  Join <span className={`text-transparent bg-clip-text transition-colors duration-500 ${role === 'teacher' ? 'bg-gradient-to-r from-purple-400 to-indigo-300' : 'bg-gradient-to-r from-blue-400 to-cyan-300'}`}>The Elite.</span>
                </h2>
                <p className="text-gray-400 text-[10px] tracking-[0.4em] font-black uppercase opacity-60">
                  Immersive Access Gateway
                </p>
              </div>

              {/* Seamless Role Switcher */}
              <div className="w-full relative flex p-1 bg-black/50 border border-white/5 rounded-2xl mb-10 shadow-[inset_0_2px_10px_rgba(0,0,0,0.5)]">
                <div
                  className="absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] bg-white/10 border border-white/10 rounded-xl shadow-xl transition-all duration-500 ease-[0.16, 1, 0.3, 1] backdrop-blur-md"
                  style={{ transform: `translateX(${role === 'student' ? '0' : '100%'})` }}
                />

                {['student', 'teacher'].map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRole(r)}
                    className={`relative flex-1 py-3.5 text-[10px] font-black uppercase tracking-[0.2em] transition-all duration-300 z-10 ${role === r ? 'text-white' : 'text-gray-600 hover:text-gray-400'}`}
                  >
                    <div className="flex items-center justify-center gap-3">
                      <span className={`transition-all duration-500 ${role === r ? (r === 'teacher' ? 'text-purple-400' : 'text-blue-400') : 'text-gray-600'}`}>
                        {roleStyles[r].icon}
                      </span>
                      {r}
                    </div>
                  </button>
                ))}
              </div>
              
              {/* Centralized OAuth Area */}
              <div className="w-full flex justify-center relative z-10">
                <div className="relative group/btn cursor-pointer">
                  {/* Outer glow ring for button */}
                  <div className={`absolute -inset-2 bg-gradient-to-r ${role === 'teacher' ? 'from-purple-500 to-indigo-500' : 'from-blue-500 to-cyan-500'} rounded-full opacity-20 group-hover/btn:opacity-40 blur-lg transition-all duration-500`}></div>
                  
                  <div className="relative p-2 bg-white/5 rounded-full border border-white/10 shadow-2xl transform transition-transform duration-300 group-hover/btn:scale-105">
                    <GoogleLogin
                      key={role}
                      onSuccess={(res) => handleGoogleSuccess(res, role)}
                      onError={() => alert('Authentication Failed')}
                      useOneTap
                      theme="filled_black"
                      shape="pill"
                      size="large"
                      text={role === 'teacher' ? "signup_with" : "continue_with"}
                    />
                  </div>
                </div>
              </div>

              {/* Contextual Messaging */}
              <div className="mt-10 text-center w-full relative z-10">
                <p className="text-[9px] text-gray-500 font-bold uppercase tracking-[0.2em] max-w-[280px] mx-auto leading-relaxed opacity-60">
                  {role === 'student' 
                    ? "Secure one-click initialization for your exclusive student environment." 
                    : "Synchronize professional credentials to unlock the educator gateway."}
                </p>
                
                {role === 'teacher' && (
                  <div className="space-y-3 mt-6">
                    <div className="bg-gradient-to-r from-purple-600/20 to-indigo-600/20 border border-purple-500/30 rounded-2xl p-4 flex items-center gap-4 animate-pulse">
                      <div className="w-10 h-10 bg-purple-500/20 rounded-xl flex items-center justify-center border border-purple-500/40 shadow-[0_0_15px_rgba(168,85,247,0.2)]">
                        <Zap size={20} className="text-purple-400" />
                      </div>
                      <div className="text-left">
                        <p className="text-[10px] font-black uppercase text-white tracking-[0.1em] mb-0.5">Limited Time Launch Offer</p>
                        <p className="text-[12px] font-black italic uppercase text-purple-300 tracking-tighter">1 Month Trial for in just 2$</p>
                      </div>
                    </div>

                    <div className="bg-white/5 border border-white/10 rounded-2xl p-3 flex items-center gap-3">
                      <div className="w-8 h-8 bg-white/5 rounded-xl flex items-center justify-center border border-white/10 shrink-0">
                        <Shield size={14} className="text-gray-400" />
                      </div>
                      <p className="text-[8px] text-left text-gray-400 font-bold uppercase tracking-[0.15em] leading-relaxed">
                        All educator accounts pass through <span className="text-white font-black">Professional Review</span> pre-activation.
                      </p>
                    </div>
                  </div>
                )}
                
                <div className="mt-8 pt-6 border-t border-white/5 flex items-center justify-center gap-2">
                  <span className="text-[10px] text-gray-600 font-bold uppercase tracking-widest">Existing Member?</span>
                  <Link to="/login" className="text-[10px] font-black uppercase tracking-widest text-white hover:text-blue-400 transition-colors border-b border-transparent hover:border-blue-400">
                    Sign In
                  </Link>
                </div>
              </div>

            </div>
          </div>
        </div>
      </div>

      {/* Teacher Modal */}
      <AnimatePresence>
        {showTeacherModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-2xl flex items-center justify-center z-50 transition-all duration-500 px-4"
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 20 }}
              className="bg-[#0c0c12]/90 border border-white/10 rounded-[3rem] shadow-[0_50px_100px_rgba(0,0,0,0.9)] w-full max-w-5xl overflow-hidden flex flex-col md:flex-row relative backdrop-blur-3xl"
            >
              {/* Decorative Ambient Glows */}
              <div className="absolute -top-24 -left-24 w-64 h-64 bg-purple-600/10 blur-[100px] pointer-events-none" />
              <div className="absolute -bottom-24 -right-24 w-64 h-64 bg-blue-600/10 blur-[100px] pointer-events-none" />

              {/* Left Side: Professional Terms */}
              <div className="md:w-[40%] bg-gradient-to-b from-white/[0.03] to-transparent p-8 md:p-12 flex flex-col relative z-10 border-r border-white/5">
                <div className="mb-10">
                  <div className="w-14 h-14 bg-gradient-to-br from-purple-500/20 to-indigo-500/20 rounded-2xl flex items-center justify-center mb-6 border border-white/10 shadow-2xl">
                    <ShieldCheck className="text-purple-400" size={28} />
                  </div>
                  <h3 className="text-3xl font-black italic uppercase text-white tracking-tighter leading-[0.9]">
                    Teacher <br /> <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-indigo-300">Protocol.</span>
                  </h3>
                  <p className="mt-4 text-[10px] text-gray-400 font-bold uppercase tracking-[0.3em] opacity-60">Elite Instructor Agreement</p>
                </div>

                <div className="space-y-8 flex-1">
                  {[
                    { icon: <CheckCircle2 size={14} />, title: "Pro Conduct", text: "Uphold the highest academic and professional standards." },
                    { icon: <Shield size={14} />, title: "IP Protection", text: "Maintain 100% ownership of your creative curriculum." },
                    { icon: <CreditCard size={14} />, title: "Revenue Model", text: "Industry-leading 60% instant revenue split." },
                    { icon: <Globe size={14} />, title: "Global Network", text: "Impact students across 150+ countries." }
                  ].map((item, i) => (
                    <div key={i} className="flex gap-4 group/term transition-all duration-300 hover:translate-x-1">
                      <div className="mt-1 w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center text-purple-400 border border-white/5 group-hover/term:border-purple-500/30 group-hover/term:bg-purple-500/10 transition-all">
                        {item.icon}
                      </div>
                      <div>
                        <h4 className="text-xs font-black uppercase text-white tracking-widest mb-1 group-hover/term:text-purple-300 transition-colors">{item.title}</h4>
                        <p className="text-[10px] text-gray-500 font-medium leading-relaxed group-hover/term:text-gray-400 transition-colors">{item.text}</p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-10 pt-8 border-t border-white/5 flex items-center gap-4">
                  <div className="flex -space-x-2">
                    {[1,2,3].map(i => (
                      <div key={i} className="w-6 h-6 rounded-full border-2 border-[#0c0c12] bg-gray-800" />
                    ))}
                  </div>
                  <span className="text-[9px] font-black uppercase text-gray-500 tracking-[0.2em]">Joined by 500+ Experts</span>
                </div>
              </div>

              {/* Right Side: Category Selection */}
              <div className="md:w-[60%] p-8 md:p-12 bg-[#08080c]/50 flex flex-col relative z-10">
                <div className="mb-10">
                  <div className="flex items-center gap-3 mb-2">
                    <Sparkles size={14} className="text-purple-400" />
                    <h4 className="text-[10px] font-black uppercase tracking-[0.4em] text-gray-500">Configuration Step</h4>
                  </div>
                  <h3 className="text-3xl font-black italic uppercase text-white tracking-tighter leading-none">
                    Select <span className="text-purple-400">Sphere.</span>
                  </h3>
                  
                  {/* Trial Mention Alert */}
                  <div className="mt-6 bg-gradient-to-r from-purple-500/20 to-indigo-500/20 border border-purple-500/30 rounded-2xl p-4 flex items-center justify-between border-l-4 border-l-purple-500">
                    <div className="flex items-center gap-4">
                      <div className="p-2 bg-purple-500/20 rounded-lg">
                        <Zap size={18} className="text-purple-400 animate-pulse" />
                      </div>
                      <div>
                        <p className="text-[9px] font-black uppercase text-purple-300 tracking-widest">Exclusive Access</p>
                        <p className="text-sm font-black text-white italic uppercase tracking-tighter">1 Month Trial for in just 2$</p>
                      </div>
                    </div>
                    <div className="px-3 py-1 bg-white/10 rounded-lg border border-white/5">
                      <p className="text-[8px] font-black text-white/50 uppercase tracking-widest">Trial Mode</p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-10 overflow-y-auto pr-2 max-h-[350px] custom-scrollbar">
                  {[
                    { id: 'LIVE VIRTUAL', label: 'Live Virtual', sub: 'Streaming Excellence', icon: <Zap size={18} />, desc: 'Interactive real-time Zoom sessions' },
                    { id: 'OFFLINE', label: 'Recorded', sub: 'Legacy Courses', icon: <Briefcase size={18} />, desc: 'Pre-recorded video playlists' },
                    { id: 'ON-CAMPUS', label: 'On-Campus', sub: 'Physical Lab', icon: <GraduationCap size={18} />, desc: 'Hands-on practical training' },
                    { id: 'HOME TUITION', label: 'Home Tuition', sub: 'One-on-One', icon: <User size={18} />, desc: 'Personalized private tutoring' }
                  ].map((cat) => (
                    <motion.div
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      key={cat.id}
                      onClick={() => setSelectedCategory(cat.id)}
                      className={`cursor-pointer group p-5 rounded-2xl border transition-all duration-500 flex flex-col gap-3 relative overflow-hidden ${selectedCategory === cat.id ? 'bg-white text-black border-white shadow-[0_0_30px_rgba(255,255,255,0.1)]' : 'bg-white/[0.03] border-white/5 hover:bg-white/[0.06] hover:border-white/10'}`}
                    >
                      {/* Active Background Glow */}
                      {selectedCategory === cat.id && (
                        <div className="absolute -right-4 -top-4 w-16 h-16 bg-purple-500/20 blur-2xl rounded-full" />
                      )}

                      <div className="flex items-center justify-between relative z-10">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center border transition-all duration-500 ${selectedCategory === cat.id ? 'bg-black text-white border-black' : 'bg-white/5 text-gray-400 border-white/10 group-hover:border-purple-500/30 group-hover:text-purple-400'}`}>
                          {cat.icon}
                        </div>
                        {selectedCategory === cat.id && (
                          <motion.div layoutId="activeCat" className="px-2 py-0.5 rounded-full bg-black text-[8px] font-black uppercase tracking-widest text-white">Selected</motion.div>
                        )}
                      </div>
                      <div className="relative z-10">
                        <span className={`block text-sm font-black uppercase italic tracking-wider transition-colors duration-500 ${selectedCategory === cat.id ? 'text-black' : 'text-white'}`}>{cat.label}</span>
                        <p className={`text-[9px] font-medium leading-relaxed mt-1 transition-colors duration-500 ${selectedCategory === cat.id ? 'text-gray-700' : 'text-gray-500'}`}>{cat.desc}</p>
                      </div>
                    </motion.div>
                  ))}
                </div>

                <div className="mt-auto space-y-6">
                  <label className="flex items-center gap-4 cursor-pointer group p-4 rounded-2xl bg-white/[0.02] border border-white/5 hover:bg-white/[0.04] transition-all">
                    <div className="relative">
                      <input
                        type="checkbox"
                        checked={teacherTermsAgreed}
                        onChange={(e) => setTeacherTermsAgreed(e.target.checked)}
                        className="peer hidden"
                      />
                      <div className={`w-5 h-5 border-2 rounded-lg flex items-center justify-center transition-all duration-300 ${teacherTermsAgreed ? 'bg-purple-600 border-purple-500 scale-110 shadow-[0_0_15px_rgba(168,85,247,0.4)]' : 'bg-white/5 border-white/10 group-hover:border-white/30'}`}>
                        {teacherTermsAgreed && <CheckCircle2 size={12} className="text-white" />}
                      </div>
                    </div>
                    <div className="flex flex-col">
                      <span className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-300 group-hover:text-white transition-colors">Accept Protocol Guidelines</span>
                      <span className="text-[8px] text-gray-500 font-bold uppercase tracking-widest mt-0.5 leading-none">Identity synchronization and data integrity agreement</span>
                    </div>
                  </label>

                  <div className="flex gap-4">
                    <button
                      onClick={() => { setShowTeacherModal(false); setTeacherTermsAgreed(false); }}
                      className="px-8 py-4 rounded-2xl border border-white/10 font-black uppercase text-[10px] tracking-[0.2em] text-gray-400 hover:bg-white/5 hover:text-white transition-all hover:border-white/20"
                    >
                      Terminate
                    </button>
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={handleProceedPayment}
                      disabled={!teacherTermsAgreed || !selectedCategory || loading || !!emailError || checkingEmail}
                      className={`flex-1 py-4 rounded-2xl font-black uppercase italic text-[11px] tracking-[0.2em] transition-all flex items-center justify-center gap-3 relative overflow-hidden ${teacherTermsAgreed && selectedCategory && !emailError && !checkingEmail ? 'bg-white text-black hover:bg-gray-100 shadow-[0_20px_40px_rgba(255,255,255,0.1)]' : 'bg-white/5 text-gray-700 opacity-50 cursor-not-allowed'}`}
                    >
                      {loading ? (
                        <span className="flex items-center gap-2">
                           Transmitting...
                        </span>
                      ) : (
                        <>
                          Establish Gateway
                          <ArrowRight size={16} />
                        </>
                      )}
                    </motion.button>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Dynamic Theme Auth Error Modal */}
      <AnimatePresence>
        {showAuthErrorModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/80 backdrop-blur-3xl flex items-center justify-center z-[200] px-4"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 30 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 30 }}
              className="bg-[#0c0c12] border border-red-500/20 rounded-[2.5rem] shadow-[0_50px_100px_rgba(239,68,68,0.2)] w-full max-w-md mx-4 p-8 relative overflow-hidden flex flex-col items-center text-center"
            >
              {/* Threat Level Red Glow */}
              <div className="absolute -top-32 -left-32 w-64 h-64 bg-red-600/20 blur-[100px] pointer-events-none transition-all duration-1000" />
              <div className="absolute -bottom-32 -right-32 w-64 h-64 bg-orange-600/10 blur-[100px] pointer-events-none transition-all duration-1000" />

              <motion.div
                initial={{ scale: 0, rotate: 45 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: 'spring', stiffness: 200, damping: 15 }}
                className="w-20 h-20 rounded-[1.5rem] flex items-center justify-center mb-6 shadow-2xl relative bg-gradient-to-tr from-red-600 to-orange-500 shadow-red-500/30"
              >
                <div className="absolute inset-0 rounded-[1.5rem] ring-2 ring-white/20" />
                <Shield size={40} className="text-white relative z-10" />
              </motion.div>

              <h2 className="text-2xl sm:text-3xl font-black italic uppercase text-white mb-3 tracking-tighter">
                Access <span className="text-red-500">Denied</span>
              </h2>
              
              <div className="bg-red-500/10 border border-red-500/20 rounded-2xl p-5 mb-8 w-full shadow-[inset_0_0_20px_rgba(239,68,68,0.05)]">
                <p className="text-gray-300 text-[13px] leading-relaxed font-medium">
                  {authError}
                </p>
              </div>

              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setShowAuthErrorModal(false)}
                className="w-full py-4 rounded-xl font-black uppercase italic text-[11px] tracking-[0.2em] transition-all flex items-center justify-center gap-3 relative overflow-hidden bg-white text-black hover:bg-gray-200 hover:shadow-[0_0_30px_rgba(255,255,255,0.2)] group"
              >
                I Understand
                <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
              </motion.button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Registration Success Modal */}
      <AnimatePresence>
        {showSuccessModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-md flex items-center justify-center z-[100] px-4"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="bg-[#0c0c12] border border-white/10 rounded-[2.5rem] shadow-[0_40px_100px_rgba(0,0,0,0.8)] w-full max-w-md mx-4 p-8 relative overflow-hidden"
            >
              {/* Dynamic Glows */}
              <div className={`absolute -top-24 -right-24 w-60 h-60 rounded-full blur-[90px] pointer-events-none transition-all duration-1000 ${successRole === 'teacher' ? 'bg-purple-600/30' : 'bg-blue-600/30'}`} />

              <div className="text-center relative z-10">
                <motion.div
                  initial={{ scale: 0, rotate: -45 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ delay: 0.1, type: 'spring', stiffness: 200, damping: 15 }}
                  className={`w-20 h-20 rounded-[1.5rem] flex items-center justify-center mx-auto mb-6 shadow-2xl relative ${
                    successRole === 'teacher' ? 'bg-gradient-to-tr from-purple-600 to-indigo-500 shadow-purple-500/30' : 'bg-gradient-to-tr from-blue-600 to-cyan-500 shadow-blue-500/30'
                  }`}
                >
                  <CheckCircle2 size={40} className="text-white relative z-10" />
                  <div className="absolute inset-0 rounded-[1.5rem] ring-2 ring-white/20" />
                </motion.div>

                <h2 className="text-2xl sm:text-3xl font-black italic uppercase text-white mb-2 tracking-tighter">
                  Registration <span className={successRole === 'teacher' ? 'text-purple-400' : 'text-blue-400'}>Successful</span>
                </h2>
                <p className="text-gray-400 text-[11px] uppercase tracking-widest font-bold mb-8">
                  {successRole === 'teacher' 
                    ? 'Your elite instructor account is fully activated!' 
                    : 'Your student portal is ready to explore.'}
                </p>

                {/* Receipt details have been removed */}

                <div className="space-y-3">
                  <button
                    onClick={() => {
                      setShowSuccessModal(false);
                      navigate(`/${successRole}/dashboard`);
                    }}
                    className={`group w-full py-4 rounded-xl font-black uppercase italic text-[11px] tracking-[0.2em] transition-all flex items-center justify-center gap-3 relative overflow-hidden ${
                      successRole === 'teacher' ? 'bg-white text-black hover:bg-gray-200' : 'bg-white text-black hover:bg-gray-200'
                    }`}
                  >
                    Enter Dashboard
                    <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}