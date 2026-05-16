import { useState } from 'react';
import axios from 'axios';
import { useNavigate, Link } from 'react-router-dom';
import { GoogleLogin } from '@react-oauth/google';
import { useAuth } from '../context/AuthContext';
import { motion } from 'framer-motion';
import { User, Lock, Fingerprint, ShieldAlert } from 'lucide-react';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();
  const { login, oauthLogin } = useAuth();

  const handleGoogleSuccess = async (response) => {
    setLoading(true);
    try {
      const { credential } = response;
      const res = await axios.post('/google-auth', {
        credential
      });
      
      if (res.data.user) {
        oauthLogin(res.data.user);
        
        // Route based on user role
        if (res.data.user.role === 'admin') {
          navigate('/admin/dashboard');
        } else if (res.data.user.role === 'teacher') {
          navigate('/teacher/dashboard');
        } else {
          navigate('/student/dashboard');
        }
      }
    } catch (error) {
      console.error('Google login error:', error);
      setError(error.response?.data?.message || 'Google authentication failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(email, password);

      // Route based on user role
      if (user.role === 'admin') {
        navigate('/admin/dashboard');
      } else if (user.role === 'teacher') {
        navigate('/teacher/dashboard');
      } else if (user.role === 'student') {
        navigate('/student/dashboard');
      }
    } catch (err) {
      const errorMessage = err.response?.data?.message || 'Login failed';
      setError(errorMessage);
      console.error('Login error:', err);
      
      // Auto-hide error after 5 seconds
      setTimeout(() => {
        setError('');
      }, 5000);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#050110] flex items-center justify-center overflow-y-auto overflow-x-hidden pt-20 pb-12 px-4 sm:px-0">

      {/* Main Container Card */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-[2000px] min-h-[500px] lg:h-auto lg:min-h-[650px] bg-[#120d1e] flex flex-col lg:flex-row items-stretch overflow-hidden shadow-[0_0_100px_rgba(0,0,0,0.8)] border border-white/5 relative rounded-2xl lg:rounded-none"
      >

        {/* --- LEFT SECTION: THE CIRCLE & BALLS DESIGN --- */}
        <div className="hidden lg:flex w-full lg:w-1/2 bg-[#1b152a] relative overflow-hidden items-center justify-center">

          {/* Base Large Circle */}
          <div className="absolute w-[288px] h-[288px] bg-gradient-to-br from-purple-600 to-blue-700 rounded-full left-[-72px] shadow-[0_0_43px_rgba(126,34,206,0.3)]" />

          {/* Overlapping Rounded Balls (As per reference) */}
          <motion.div
            animate={{ y: [0, -10, 0] }}
            transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
            className="absolute w-36 h-36 bg-blue-600 rounded-full bottom-0 left-14 shadow-2xl border border-white/10"
          />
          <motion.div
            animate={{ scale: [1, 1.1, 1] }}
            transition={{ duration: 5, repeat: Infinity }}
            className="absolute w-24 h-24 bg-purple-500 rounded-full top-7 left-14 shadow-2xl opacity-80"
          />
          <div className="absolute w-9 h-9  bg-blue-400 rounded-full top-1/2 left-[180px] blur-sm opacity-50" />

          {/* Text Overlay on Left Side */}
          <div className="relative z-10 px-9  ml-32 text-left">
            <h1 className="text-white text-3xl font-black tracking-tight leading-none mb-2.5">WELCOME</h1>
            <p className="text-purple-300 text-sm font-bold uppercase tracking-[0.2em] mb-4 ml-2">NetRider Digital Realm</p>
            <p className="text-gray-200 text-[13px] leading-relaxed max-w-[324px]">
              Initialize your secure session to access premium modules and real-time labs.
            </p>
          </div>
        </div>

        {/* --- RIGHT SECTION: THE FORM --- */}
        <div className="w-full lg:w-1/2 bg-[#120d1e] flex flex-col justify-center px-6 sm:px-10 lg:px-16 py-10 lg:py-16">

          <div className="mb-6 sm:mb-8">
            <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">Sign in</h2>
            <p className="text-gray-400 text-sm sm:text-base mt-2 sm:mt-3 leading-relaxed">
              Enter your credentials to verify your identity.
            </p>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-500/20 border border-red-500/50 rounded-lg text-red-400 text-sm">
              {error}
            </div>
          )}

          {/* Most prominent: Google Login */}
          <div className="flex justify-center w-full mb-6 relative group">
            {/* Ambient glow */}
            <div className="absolute -inset-1 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full opacity-20 group-hover:opacity-40 blur-lg transition-all duration-500 pointer-events-none"></div>
            
            <div className="relative w-full rounded-full border border-white/10 overflow-hidden transform transition-all duration-300 hover:scale-[1.02] shadow-2xl bg-white/5 p-1">
              <GoogleLogin
                onSuccess={handleGoogleSuccess}
                onError={() => setError('Google Login Failed')}
                theme="filled_black"
                shape="pill"
                text="continue_with"
                width="100%"
                size="large"
              />
            </div>
          </div>

          <div className="flex items-center gap-4 py-2 mb-6">
            <div className="h-[1px] flex-1 bg-white/5" />
            <span className="text-gray-500 font-bold text-[10px] uppercase tracking-[0.2em]">Or Sign In Manually</span>
            <div className="h-[1px] flex-1 bg-white/5" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Input Wrapper Style - Match image shapes */}
            <div className="relative flex items-center bg-[#1b152a] border border-white/5 rounded-2xl overflow-hidden focus-within:border-purple-500/50 transition-all shadow-[inset_0_1px_10px_rgba(0,0,0,0.5)]">
              <div className="pl-4 flex items-center justify-center text-gray-500 shrink-0">
                <User size={18} />
              </div>
              <input
                type="text"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Example@lms.com"
                className="flex-1 bg-transparent py-4 pl-3 pr-2 text-white text-sm font-medium outline-none"
              />
            </div>

            <div className="relative shadow-[inset_0_1px_10px_rgba(0,0,0,0.5)] rounded-2xl">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                className="w-full bg-[#1b152a] border border-white/5 rounded-2xl py-4 pl-12 pr-12 text-white text-sm font-medium outline-none focus:border-purple-500/50 transition-all bg-transparent relative z-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-[10px] text-blue-400 font-black uppercase tracking-widest hover:text-blue-300 transition-colors z-20"
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>

            <div className="flex px-2 py-2">
              <button type="button" className="text-purple-400 text-xs font-bold uppercase tracking-wider cursor-pointer hover:text-purple-300 transition-colors">Forgot Password?</button>
            </div>

            {/* Main Action Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 bg-gradient-to-r from-[#1b152a] to-[#251b3a] text-white border border-white/10 hover:border-purple-500 py-4 rounded-2xl text-[11px] font-black uppercase tracking-[0.2em] transition-all shadow-[0_10px_20px_rgba(0,0,0,0.2)] hover:shadow-purple-500/20 cursor-pointer disabled:opacity-50"
            >
              {loading ? 'Authenticating...' : 'Sign in'}
            </button>
          </form>

          <div className="mt-8 text-center">
            <p className="text-gray-400 text-sm sm:text-base font-bold uppercase tracking-wider">
              Don't have an account? <Link to="/register" className="text-purple-400 hover:text-white transition-colors ml-1 sm:ml-2 underline decoration-purple-500/20 cursor-pointer">Sign up</Link>
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}