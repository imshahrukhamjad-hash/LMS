import React, { useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Video, PlayCircle, School, Home,
  ArrowUpRight, CheckCircle, Monitor, Sparkles
} from 'lucide-react';
import { motion } from 'framer-motion';

const ModeCard = ({ mode, i, navigate }) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ delay: i * 0.1, duration: 0.8 }}
      className="flex justify-center items-center py-12"
    >
      <div
        onClick={() => navigate('/courses')}
        className="group relative w-[260px] h-[360px] bg-[#fdfaf5] rounded-r-2xl shadow-[0px_30px_60px_rgba(0,0,0,0.7)] cursor-pointer [perspective:2500px] border-l-[12px] border-[#222]"
      >
        {/* Inner Content (Revealed inside the book) */}
        <div className="absolute inset-0 flex flex-col items-center justify-center p-8 text-[#2c1810] bg-[#fdfaf5] rounded-r-2xl border-y border-r border-[#e5d9c3]">
          <p className="text-[13px] font-[700] uppercase tracking-tight leading-relaxed mb-8 text-center italic opacity-80 serif">
            {mode.desc}
          </p>
          <div className="flex flex-col gap-4 w-full">
            {mode.features.slice(0, 3).map((f, idx) => (
              <div key={idx} className={`flex items-center gap-3 text-[10px] font-bold uppercase tracking-widest text-[#8b5e3c]`}>
                <div className={`w-2 h-2 rounded-full bg-[#8b5e3c]`} /> {f}
              </div>
            ))}
          </div>
          <div className={`mt-12 px-8 py-3 bg-[#2c1810] text-[#e5d9c3] rounded-sm text-[10px] font-black uppercase tracking-[0.3em] flex items-center gap-2 hover:bg-[#4a2e1e] transition-all shadow-md active:scale-95`}>
            READ NOW <ArrowUpRight size={14} />
          </div>
        </div>

        {/* Book Cover (Front Page) */}
        <div className={`absolute inset-0 ${mode.coverColor} rounded-r-2xl flex flex-col items-center justify-center p-10 transition-all duration-1000 origin-left [transform-style:preserve-3d] group-hover:[transform:rotateY(-110deg)] shadow-[20px_0_40px_rgba(0,0,0,0.5)] border-l-[4px] border-white/5 z-10 overflow-hidden`}>
          {/* Cover Texture Overlay */}
          <div className="absolute inset-0 opacity-20 bg-[url('https://www.transparenttextures.com/patterns/leather.png')] pointer-events-none" />

          {/* Gold Decorative Border */}
          <div className="absolute inset-4 border border-[#d4af37]/30 rounded-r-xl pointer-events-none" />

          <div className="p-6 bg-[#d4af37]/10 rounded-full border border-[#d4af37]/40 mb-10 shadow-[0_0_30px_rgba(212,175,55,0.2)] backdrop-blur-sm z-20">
            {React.cloneElement(mode.icon, { size: 64, className: "text-[#d4af37] drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)]" })}
          </div>

          <h3 className="text-3xl font-[1000] tracking-tighter uppercase italic text-[#d4af37] text-center leading-[0.85] z-20 px-4 drop-shadow-lg">
            {mode.title}
          </h3>

          <div className="mt-8 px-5 py-2 rounded-sm border border-[#d4af37]/40 bg-black/40 text-[10px] font-black uppercase tracking-[0.4em] text-[#d4af37] z-20 shadow-inner">
            {mode.badge}
          </div>

          {/* Luxury Spine Accent */}
          <div className="absolute top-0 left-0 w-[12px] h-full bg-gradient-to-r from-black/40 to-transparent" />
          <div className="absolute top-4 left-0 w-full h-[1px] bg-[#d4af37]/10" />
          <div className="absolute bottom-4 left-0 w-full h-[1px] bg-[#d4af37]/10" />
        </div>
      </div>
    </motion.div>
  );
};

const CategoriesPage = () => {
  const pageRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (location.pathname === '/categories') {
      window.scrollTo(0, 0);
    }
  }, [location.pathname]);

  const modes = [
    {
      title: "Live Virtual",
      subtitle: "Zoom Interactive",
      icon: <Video />,
      desc: "Connect live with your teacher through Zoom. Real-time Q&A and screen sharing sessions.",
      features: ["Interactive Zoom", "Live Engagement", "Session Replay"],
      badge: "The Online Flow",
      coverColor: "bg-[#4a1010]" // Dark Burgundy Leather
    },
    {
      title: "Offline",
      subtitle: "Recorded Lectures",
      icon: <PlayCircle />,
      desc: "Access recorded lectures uploaded by teachers through YouTube links anytime.",
      features: ["24/7 Library", "Video Archives", "Study Resources"],
      badge: "The Video Flow",
      coverColor: "bg-[#0f172a]" // Deep Navy Leather
    },
    {
      title: "On-Campus",
      subtitle: "Physical Hub",
      icon: <School />,
      desc: "Visit the teacher's campus to join physical lab sessions and coaching.",
      features: ["Physical Labs", "Direct Mentoring", "Resource Center"],
      badge: "The Campus Flow",
      coverColor: "bg-[#1e293b]" // Slate Charcoal Leather
    },
    {
      title: "Home Tuition",
      subtitle: "Personal Tutor",
      icon: <Home />,
      desc: "A professional teacher will visit your home and provide 1-on-1 lectures.",
      features: ["1-on-1 Focus", "Private Sessions", "Safe Environment"],
      badge: "The Private Flow",
      coverColor: "bg-[#064e3b]" // Dark Emerald Leather
    }
  ];

  const servesAsPage = location.pathname === '/categories';

  return (
    <section
      ref={pageRef}
      className={`py-32 bg-[#050505] text-white px-6 md:px-16 relative overflow-hidden ${servesAsPage ? 'pt-44 min-h-screen' : ''}`}
    >

      {/* Background Accents */}
      <div className="absolute top-0 left-0 w-full h-full pointer-events-none opacity-40">
        <div className="absolute top-[-10%] left-[-5%] w-[600px] h-[600px] bg-blue-600/10 blur-[140px] rounded-full" />
        <div className="absolute bottom-[-10%] right-[-5%] w-[600px] h-[600px] bg-purple-600/10 blur-[140px] rounded-full" />
      </div>

      <div className="max-w-7xl mx-auto relative z-10">

        {/* Header */}
        <div className="mb-24 text-center lg:text-left">
          <motion.div initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} className="flex items-center justify-center lg:justify-start gap-4 mb-6">
            <div className="h-[1px] w-12 bg-indigo-500" />
            <span className="text-[11px] font-black uppercase italic tracking-[0.5em] text-indigo-400">Innovation Center</span>
          </motion.div>

          <motion.h1 initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} className="text-6xl md:text-8xl font-[1000] italic tracking-tighter uppercase leading-[0.9] overflow-visible pb-4">
            CHOOSE <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-400 pr-4">YOUR FLOW</span>
          </motion.h1>
          <p className="text-gray-500 text-lg md:text-xl font-medium max-w-2xl mt-4 leading-relaxed mx-auto lg:mx-0 font-outfit uppercase tracking-tighter">
            Select a mode that fits your lifestyle and start your journey towards mastery today.
          </p>
        </div>

        {/* 3D Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12" style={{ perspective: "1500px" }}>
          {modes.map((mode, i) => (
            <ModeCard key={i} mode={mode} i={i} navigate={navigate} />
          ))}
        </div>

        {/* Bottom Decorator */}
        <div className="mt-20 pt-10 border-t border-white/5 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-6 text-gray-500">
            <p className="text-xs font-bold uppercase tracking-widest italic">Loved by <span className="text-white">50K+</span> students worldwide</p>
          </div>
          <button onClick={() => navigate('/how-it-works')} className="text-[10px] font-black uppercase tracking-widest text-indigo-400 hover:text-white transition-colors border-b border-indigo-400/20 pb-1">
            Learn more about our methodology
          </button>
        </div>
      </div>
    </section>
  );
};

export default CategoriesPage;