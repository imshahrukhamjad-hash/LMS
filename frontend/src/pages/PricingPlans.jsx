import React, { useEffect, useRef, useContext, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, Zap, Shield, Crown, X, Mail, User, Lock, Globe, ArrowRight, ChevronDown } from 'lucide-react';
import { GoogleLogin } from '@react-oauth/google';
import AuthContext from '../context/AuthContext';
import CategoriesSelectionModal from '../components/CategoriesSelectionModal';
import axios from 'axios';
import { countries } from '../utils/countries';

const ParticleBackground = () => {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    let width, height, particles;

    const resize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
      init();
    };

    const shapes = ['book', 'cap', 'pencil', 'atom', 'math'];

    const drawShape = (ctx, type, x, y, size, rotation, opacity) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rotation);
      ctx.beginPath();
      ctx.strokeStyle = `rgba(168, 85, 247, ${opacity})`;
      ctx.fillStyle = `rgba(255, 255, 255, ${opacity * 0.3})`;
      ctx.lineWidth = 1;

      switch (type) {
        case 'book':
          // Simple book shape
          ctx.rect(-size, -size * 1.2, size * 2, size * 2.4);
          ctx.moveTo(0, -size * 1.2);
          ctx.lineTo(0, size * 1.2);
          break;
        case 'cap':
          // Graduation cap
          ctx.moveTo(-size * 1.5, 0);
          ctx.lineTo(0, -size);
          ctx.lineTo(size * 1.5, 0);
          ctx.lineTo(0, size);
          ctx.closePath();
          ctx.moveTo(0, size);
          ctx.lineTo(0, size * 1.8);
          break;
        case 'pencil':
          // Pencil
          ctx.rect(-size * 0.4, -size * 1.5, size * 0.8, size * 2.5);
          ctx.moveTo(-size * 0.4, size);
          ctx.lineTo(0, size * 1.8);
          ctx.lineTo(size * 0.4, size);
          break;
        case 'atom':
          // Atom/Orbit
          ctx.ellipse(0, 0, size * 1.5, size * 0.6, 0, 0, Math.PI * 2);
          ctx.ellipse(0, 0, size * 1.5, size * 0.6, Math.PI / 3, 0, Math.PI * 2);
          ctx.ellipse(0, 0, size * 1.5, size * 0.6, -Math.PI / 3, 0, Math.PI * 2);
          break;
        case 'math':
          // Plus sign
          ctx.moveTo(-size, 0);
          ctx.lineTo(size, 0);
          ctx.moveTo(0, -size);
          ctx.lineTo(0, size);
          break;
      }

      ctx.stroke();
      if (type !== 'math' && type !== 'atom') ctx.fill();
      ctx.restore();
    };

    const init = () => {
      particles = [];
      const swarmCount = 12;
      const particlesPerSwarm = 6;

      for (let s = 0; s < swarmCount; s++) {
        const swarmX = Math.random() * width;
        const swarmY = Math.random() * height;
        const swarmSpeedX = (Math.random() - 0.5) * 0.5;
        const swarmSpeedY = (Math.random() - 0.5) * 0.5;

        for (let p = 0; p < particlesPerSwarm; p++) {
          particles.push({
            x: swarmX + (Math.random() - 0.5) * 200,
            y: swarmY + (Math.random() - 0.5) * 200,
            offsetX: (Math.random() - 0.5) * 200,
            offsetY: (Math.random() - 0.5) * 200,
            swarmX: swarmX,
            swarmY: swarmY,
            speedX: swarmSpeedX + (Math.random() - 0.5) * 0.2,
            speedY: swarmSpeedY + (Math.random() - 0.5) * 0.2,
            size: Math.random() * 5 + 4,
            opacity: Math.random() * 0.4 + 0.15,
            shape: shapes[Math.floor(Math.random() * shapes.length)],
            rotation: Math.random() * Math.PI * 2,
            rotationSpeed: (Math.random() - 0.5) * 0.012,
          });
        }
      }
    };

    const animate = () => {
      ctx.clearRect(0, 0, width, height);

      particles.forEach((p) => {
        p.swarmX += p.speedX;
        p.swarmY += p.speedY;
        p.rotation += p.rotationSpeed;

        if (p.swarmX < -300) p.swarmX = width + 300;
        if (p.swarmX > width + 300) p.swarmX = -300;
        if (p.swarmY < -300) p.swarmY = height + 300;
        if (p.swarmY > height + 300) p.swarmY = -300;

        const finalX = p.swarmX + p.offsetX;
        const finalY = p.swarmY + p.offsetY;

        drawShape(ctx, p.shape, finalX, finalY, p.size, p.rotation, p.opacity);
      });
      requestAnimationFrame(animate);
    };

    window.addEventListener('resize', resize);
    resize();
    animate();

    return () => window.removeEventListener('resize', resize);
  }, []);

  return <canvas ref={canvasRef} className="fixed inset-0 z-0 pointer-events-none" />;
};

const PricingPlans = () => {
  const navigate = useNavigate();
  const { user, setHideNavbar } = useContext(AuthContext);
  const [showModal, setShowModal] = useState(false);
  const [selectedPlanId, setSelectedPlanId] = useState('6months');

  // Registration Modal State
  const [showRegModal, setShowRegModal] = useState(false);
  const [regCategory, setRegCategory] = useState('LIVE VIRTUAL');
  const [loading, setLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  // Sync navbar visibility with modals
  useEffect(() => {
    if (showModal || showRegModal) {
      setHideNavbar(true);
      document.body.style.overflow = 'hidden';
    } else {
      setHideNavbar(false);
      document.body.style.overflow = 'unset';
    }
    // Cleanup on unmount
    return () => {
      setHideNavbar(false);
      document.body.style.overflow = 'unset';
    };
  }, [showModal, showRegModal, setHideNavbar]);

  const handleSelectPlan = (planId) => {
    // If already logged in as teacher, open category modal on this page
    if (user && user.role === 'teacher') {
      setSelectedPlanId(planId);
      setShowModal(true);
    } else {
      // For non-logged-in users, open registration & purchase modal on this page
      setSelectedPlanId(planId);
      setShowRegModal(true);
    }
  };

  const handleGoogleSuccess = async (response) => {
    setLoading(true);
    setAuthError('');
    try {
      const { credential } = response;
      const authRes = await axios.post('/google-auth', {
        credential,
        role: 'teacher'
      });

      let name, email, password;
      if (authRes.data.needsRegistration) {
        name = authRes.data.user.name;
        email = authRes.data.user.email;
        password = `google-auth-${authRes.data.googleId}`;
      } else if (authRes.data.user) {
        // Teacher is already registered and approved. Block from using this portal just to re-register.
        setAuthError('You are already an approved teacher. Please use your Dashboard to renew plans.');
        setLoading(false);
        return;
      }

      // Check email
      const checkRes = await axios.post('/check-email', { email });
      if (checkRes.data.exists) {
        setAuthError('Email Already Registered! Try Another');
        setLoading(false);
        return;
      }

      // Create Checkout Session
      const stripeRes = await axios.post('/payment/create-checkout-session', {
        name,
        email,
        password,
        category: regCategory,
        country: '',
        planType: selectedPlanId
      });
      if (stripeRes.data.url) {
        window.location.href = stripeRes.data.url;
      }
    } catch (error) {
      console.error('Registration error:', error);
      setAuthError(error.response?.data?.message || error.response?.data?.error || 'Authentication failed');
      setLoading(false);
    }
  };

  const plans = [
    {
      title: "BASIC FLOW",
      duration: "3 Months Access",
      price: "5.55",
      planId: "3months",
      features: [
        "Unlimited Course Uploads",
        "Access to All 4 Categories",
        "Student Progress Tracking",
        "Course Review Analytics",
        "YouTube Video Integration"
      ],
      icon: <Zap className="text-blue-400" size={32} />,
      border: "border-white/10 group-hover:border-white/20"
    },
    {
      title: "PRO PASS",
      duration: "6 Months Access",
      price: "11.10",
      planId: "6months",
      features: [
        "Everything in Basic Plan",
        "Verified Teacher Badge",
        "Automated Attendance Link",
        "Detailed Student Insights",
        "Priority Support Team"
      ],
      icon: <Shield className="text-purple-400" size={32} />,
      popular: true,
      border: "border-white/10 group-hover:border-white/30"
    },
    {
      title: "ELITE LEGACY",
      duration: "1 Year Access",
      price: "22.20",
      planId: "1year",
      features: [
        "Everything in Pro Plan",
        "Custom Study Certificates",
        "Featured Teacher Ranking",
        "Bulk Student Enrollment",
        "Early Access to New Tools"
      ],
      icon: <Crown className="text-yellow-400" size={32} />,
      border: "border-white/10 group-hover:border-white/20"
    }
  ];

  return (
    <div className="relative bg-[#050505] text-white flex flex-col items-center justify-start pt-44 pb-32 p-6 font-sans w-full">
      <ParticleBackground />
      
      {/* Global Glow Effects */}
      <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] bg-purple-600/5 blur-[120px] rounded-full z-0" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[500px] h-[500px] bg-blue-600/5 blur-[120px] rounded-full z-0" />

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        className="relative z-10 text-center mb-12"
      >
        <span className="text-[9px] font-black uppercase tracking-[0.4em] text-purple-400 mb-2 block">Teacher Empowerment</span>
        <h1 className="text-5xl md:text-6xl font-black italic uppercase tracking-tighter leading-none mb-4">
          PRICING <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-500 pr-4">PLANS</span>
        </h1>
        <p className="text-gray-400 text-sm md:text-base font-medium max-w-xl mx-auto uppercase tracking-tighter opacity-80">
          Unlock your potential. Choose a plan that fuels your teaching career and scales your influence.
        </p>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 relative z-10 w-full max-w-6xl">
        {plans.map((plan, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.2, duration: 0.8 }}
            whileHover={{ 
              y: -12, 
              scale: 1.02,
              rotateX: 2,
              rotateY: -2,
              transition: { duration: 0.4, ease: "easeOut" } 
            }}
            style={{ perspective: 1000 }}
            className={`relative group bg-white/[0.03] hover:bg-white/[0.08] border ${plan.border} rounded-[2rem] p-8 flex flex-col shadow-2xl transition-all duration-500 overflow-hidden`}
          >
            {/* --- BRILLIANT REFLECTIVE GLINT --- */}
            <div className="absolute inset-0 pointer-events-none z-20">
               <div className="absolute inset-x-[-100%] top-0 h-full w-[200%] bg-gradient-to-r from-transparent via-white/10 to-transparent -rotate-45 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000 ease-in-out" />
            </div>

            {/* Subtle Inner Glow */}
            <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 z-30" />
            
            {plan.popular && (
              <div className="absolute top-0 right-0 bg-white text-black px-4 py-1.5 rounded-bl-2xl text-[8px] font-black uppercase tracking-widest italic z-30 shadow-[0_0_15px_rgba(255,255,255,0.2)]">
                Most Popular
              </div>
            )}

            <div className="relative z-10 flex flex-col h-full">
              <div className="w-12 h-12 bg-white/5 rounded-xl flex items-center justify-center mb-6 border border-white/10 group-hover:border-white/30 group-hover:bg-white/10 transition-all">
                {React.cloneElement(plan.icon, { size: 24 })}
              </div>
              
              <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-500 mb-1">{plan.title}</h3>
              <h4 className="text-2xl font-black italic uppercase tracking-tighter text-white mb-4 underline decoration-purple-500/20 underline-offset-4">
                {plan.duration}
              </h4>

              <div className="flex items-baseline gap-1.5 mb-8">
                <span className="text-4xl font-black italic tracking-tighter leading-none">$ {plan.price}</span>
                <span className="text-gray-600 font-bold uppercase text-[8px] tracking-widest line-through decoration-red-500/30">/ One-time</span>
              </div>

              <div className="space-y-3 mb-10 flex-1">
                {plan.features.map((feat, idx) => (
                  <div key={idx} className="flex items-center gap-2.5">
                    <div className="w-4 h-4 bg-white/5 rounded-full flex items-center justify-center border border-white/10">
                      <Check size={8} className="text-purple-400" />
                    </div>
                    <span className="text-[12px] font-bold text-gray-400 group-hover:text-white transition-colors">{feat}</span>
                  </div>
                ))}
              </div>

              <button onClick={() => handleSelectPlan(plan.planId)} className="w-full py-4 bg-white text-black font-black uppercase italic text-[10px] tracking-[0.2em] rounded-xl transition-all duration-300 hover:bg-white hover:text-black hover:shadow-[0_0_20px_rgba(255,255,255,0.3)] active:scale-95 group-hover:scale-[1.01] border border-transparent hover:border-white/40 mt-auto">
                Unlock {plan.title}
              </button>
            </div>
          </motion.div>
        ))}
      </div>

      {/* 1-Month Trial Banner */}
      <motion.div 
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        className="mt-20 group relative flex flex-col md:flex-row items-center justify-between gap-8 p-10 md:p-14 bg-white/[0.02] hover:bg-white/[0.04] border border-white/5 hover:border-white/10 rounded-[3rem] max-w-6xl w-full backdrop-blur-3xl overflow-hidden transition-all duration-700 shadow-2xl"
      >
        {/* Decorative Background Glows */}
        <div className="absolute top-0 right-0 w-80 h-80 bg-purple-600/10 blur-[120px] -z-10 group-hover:bg-purple-600/20 transition-all duration-700" />
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-blue-600/10 blur-[120px] -z-10 group-hover:bg-blue-600/20 transition-all duration-700" />
        
        <div className="flex flex-col gap-3 relative z-10 text-center md:text-left max-w-xl">
          <div className="flex items-center gap-4 justify-center md:justify-start mb-2">
            <div className="px-4 py-1.5 bg-gradient-to-r from-blue-500/20 to-purple-500/20 rounded-full border border-white/10 shadow-lg">
              <span className="text-[10px] font-black uppercase tracking-[0.4em] text-white">Starter Special</span>
            </div>
            <div className="w-1.5 h-1.5 rounded-full bg-white/10" />
            <span className="text-[10px] font-black uppercase tracking-[0.4em] text-gray-500 italic">Trial Mode</span>
          </div>
          <h4 className="text-4xl font-black italic uppercase tracking-tighter text-white leading-tight">
            NOT READY FOR <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-500 pr-6">LONG-TERM?</span>
          </h4>
          <p className="text-gray-400 text-xs font-bold uppercase tracking-[0.1em] leading-relaxed opacity-70">
            Get 1 full month of unlimited teaching access across all categories for just <span className="text-white font-black bg-white/10 px-2 py-0.5 rounded-md">$2.00</span>. Explore our tools before committing to a bigger plan.
          </p>
        </div>
        
        <div className="relative z-10 flex flex-col items-center gap-4 min-w-[260px]">
          <button 
            onClick={() => navigate('/register?role=teacher')}
            className="group/btn relative w-full px-10 py-6 bg-white text-black font-black uppercase italic tracking-[0.3em] text-[11px] rounded-2xl hover:scale-[1.03] active:scale-95 transition-all duration-300 shadow-[0_20px_40px_rgba(255,255,255,0.1)] hover:shadow-white/20"
          >
            Start 1-Month Trial
          </button>
          <span className="text-[9px] font-black uppercase tracking-[0.4em] text-gray-600 group-hover:text-gray-400 transition-colors underline decoration-white/10 underline-offset-4">Redirect to Registration</span>
        </div>

        {/* Shine effect on hover */}
        <div className="absolute inset-0 pointer-events-none z-20">
          <div className="absolute inset-x-[-100%] top-0 h-full w-[200%] bg-gradient-to-r from-transparent via-white/5 to-transparent -rotate-45 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1500 ease-in-out" />
        </div>
      </motion.div>

      <motion.div 
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        className="mt-24 grid grid-cols-1 md:grid-cols-3 gap-12 w-full max-w-5xl px-4"
      >
        <div className="flex flex-col items-center text-center">
          <div className="w-14 h-14 bg-blue-500/10 rounded-2xl flex items-center justify-center mb-6 border border-blue-500/20">
            <Zap className="text-blue-400" size={28} />
          </div>
          <h4 className="text-sm font-black uppercase tracking-[0.1em] mb-2">Category Mastery</h4>
          <p className="text-gray-500 text-[11px] leading-relaxed max-w-[240px] font-medium">Manage Live, Offline, and On-Campus courses all from a single unified teacher interface.</p>
        </div>

        <div className="flex flex-col items-center text-center">
          <div className="w-14 h-14 bg-purple-500/10 rounded-2xl flex items-center justify-center mb-6 border border-purple-500/20">
            <Shield className="text-purple-400" size={28} />
          </div>
          <h4 className="text-sm font-black uppercase tracking-[0.1em] mb-2">Secure Ecosystem</h4>
          <p className="text-gray-500 text-[11px] leading-relaxed max-w-[240px] font-medium">Advanced encryption for all transactions and protected course content delivery system.</p>
        </div>

        <div className="flex flex-col items-center text-center">
          <div className="w-14 h-14 bg-yellow-500/10 rounded-2xl flex items-center justify-center mb-6 border border-yellow-500/20">
            <Crown className="text-yellow-400" size={28} />
          </div>
          <h4 className="text-sm font-black uppercase tracking-[0.1em] mb-2">Student Insights</h4>
          <p className="text-gray-500 text-[11px] leading-relaxed max-w-[240px] font-medium">Detailed tracking of student attendance, progress, and course-specific engagement metrics.</p>
        </div>
      </motion.div>

      <motion.p 
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
        className="mt-20 text-[9px] font-black uppercase tracking-[0.4em] text-gray-500 flex items-center gap-4 bg-white/[0.02] px-8 py-4 rounded-full border border-white/5"
      >
        <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
        Official LMS Teacher License Verification System · Secure SSL Encryption
      </motion.p>
      
      {showModal && (
        <CategoriesSelectionModal
          isOpen={showModal}
          onClose={() => setShowModal(false)}
          unlockedCategories={user?.unlockedCategories || []}
          initialPlan={selectedPlanId}
        />
      )}

      {/* Registration & Purchase Modal for Non-Logged-In Users */}
      <AnimatePresence>
        {showRegModal && (
          <div className="fixed top-0 left-0 right-0 bottom-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-[#111114] border border-white/10 rounded-3xl shadow-[0_0_50px_rgba(0,0,0,0.8)] p-8 w-full max-w-2xl relative"
            >
              <button
                onClick={() => setShowRegModal(false)}
                className="absolute top-6 right-6 text-white/50 hover:text-white transition bg-white/5 p-2 rounded-full"
              >
                <X size={20} />
              </button>

              <h3 className="text-2xl font-black italic uppercase text-white mb-2 tracking-tighter">
                Complete Registration
              </h3>
              <p className="text-sm text-gray-400 mb-6 uppercase tracking-wider font-bold text-[10px]">
                Plan: <span className="text-purple-400">{plans.find(p => p.planId === selectedPlanId)?.title}</span>
              </p>

              {authError && (
                <div className="mb-4 p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-sm font-semibold">
                  {authError}
                </div>
              )}

              <div className="mb-8">
                <label className="text-[10px] font-bold uppercase text-gray-500 mb-3 block tracking-widest pl-2">Select Primary Category</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    { id: 'LIVE VIRTUAL', label: 'Zoom Interactive' },
                    { id: 'OFFLINE', label: 'Recorded Lectures' },
                    { id: 'ON-CAMPUS', label: 'Physical Hub' },
                    { id: 'HOME TUITION', label: 'Personal Tutor' }
                  ].map((cat) => (
                    <div 
                      key={cat.id} 
                      onClick={() => setRegCategory(cat.id)}
                      className={`cursor-pointer border p-4 rounded-2xl transition-all ${regCategory === cat.id ? 'border-purple-500 bg-purple-500/10' : 'border-white/10 bg-white/5 hover:border-white/20'}`}
                    >
                      <div className="flex justify-between items-center mb-1">
                        <span className={`text-xs font-black uppercase tracking-widest ${regCategory === cat.id ? 'text-purple-400' : 'text-gray-300'}`}>{cat.id}</span>
                        {regCategory === cat.id && <div className="w-2 h-2 rounded-full bg-purple-500 shadow-[0_0_10px_#a855f7]" />}
                      </div>
                      <span className="text-[10px] text-gray-500 block">{cat.label}</span>
                    </div>
                  ))}
                </div>
              </div>

              {loading ? (
                 <div className="flex items-center justify-center py-6">
                    <div className="w-8 h-8 border-2 border-white/20 border-t-white rounded-full animate-spin"></div>
                    <span className="ml-3 text-white text-sm uppercase tracking-widest font-black italic">Processing...</span>
                 </div>
              ) : (
                <div className="flex flex-col gap-4 mt-6">
                  <div className="flex justify-center w-full relative group">
                    <div className="absolute -inset-1 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full opacity-0 lg:group-hover:opacity-30 blur-lg transition-all duration-500 pointer-events-none"></div>
                    <div className="relative w-full rounded-full border border-white/10 overflow-hidden transform transition-all duration-300 hover:scale-[1.02] shadow-2xl bg-white/5 p-1 flex justify-center">
                      <GoogleLogin
                        onSuccess={handleGoogleSuccess}
                        onError={() => setAuthError('Google Login Failed')}
                        theme="filled_black"
                        shape="pill"
                        text="continue_with"
                        width="100%"
                        size="large"
                      />
                    </div>
                  </div>
                  
                  <button
                    onClick={() => setShowRegModal(false)}
                    className="w-full py-4 bg-white/5 border border-white/10 text-white/50 hover:text-white hover:bg-white/10 rounded-full font-black uppercase italic tracking-widest transition-all text-[11px]"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default PricingPlans;
