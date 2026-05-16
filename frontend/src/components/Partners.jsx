import React from 'react';
import { motion } from 'framer-motion';
import {
  ShieldCheck, Globe, Zap, Cpu,
  Layers, Database, Network, Shield
} from 'lucide-react';

const Partners = () => {
  const logos = [
    { name: "NASDAQ", desc: "Security Node", color: "text-blue-400", icon: <Shield /> },
    { name: "VOLKSWAGEN", desc: "Hardware Hub", color: "text-purple-400", icon: <Cpu /> },
    { name: "NETAPP", desc: "Cloud Matrix", color: "text-indigo-400", icon: <Layers /> },
    { name: "EVENTBRITE", desc: "Auth System", color: "text-blue-300", icon: <Database /> },
    { name: "SAMSUNG", desc: "Core Node", color: "text-purple-300", icon: <Network /> },
    { name: "CISCO", desc: "Secure Path", color: "text-white", icon: <ShieldCheck /> },
    { name: "ADOBE", desc: "Layout Sync", color: "text-indigo-300", icon: <Zap /> },
    { name: "SHOPIFY", desc: "Payload API", color: "text-blue-400", icon: <Globe /> }
  ];

  const marqueeLogos = [...logos, ...logos, ...logos];

  return (
    <section className="relative w-full bg-[#050505] py-20 sm:py-32 lg:py-44 overflow-hidden text-white border-t border-white/5">

      {/* --- Unified Project Background --- */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] bg-blue-600/10 blur-[120px] rounded-full" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[500px] h-[500px] bg-purple-600/10 blur-[120px] rounded-full" />
        {/* Sync Dot Grid with Hero */}
        <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: `radial-gradient(#ffffff 1px, transparent 1px)`, backgroundSize: '40px 40px' }} />
      </div>

      <div className="max-w-7xl mx-auto relative z-10 px-6">

        {/* --- Unified Header Style --- */}
        <div className="text-center mb-16 sm:mb-24 lg:mb-32">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="flex items-center justify-center gap-4 mb-8"
          >
            <div className="h-[1px] w-12 bg-blue-500/50" />
            <span className="text-[11px] font-black uppercase italic tracking-[0.5em] text-blue-400">Collaborative Synergy</span>
            <div className="h-[1px] w-12 bg-purple-500/50" />
          </motion.div>

          <h2 className="text-4xl sm:text-6xl md:text-8xl font-black leading-[0.95] tracking-tight mb-6 sm:mb-8 italic uppercase overflow-visible pb-4">
            GLOBAL <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-indigo-300 to-purple-400">
              INTEGRATIONS.
            </span>
          </h2>
          <p className="max-w-2xl mx-auto text-gray-400 text-base sm:text-lg font-light leading-relaxed px-4 sm:px-0">
            We integrate with industry leaders to provide a <span className="text-white font-bold italic">HIGH-PERFORMANCE</span> ecosystem for digital mastery.
          </p>
        </div>

        {/* --- Unified Card Slider --- */}
        <div className="relative group overflow-hidden py-10">
          <motion.div
            className="flex w-max gap-10 items-center"
            animate={{ x: ["0%", "-50%"] }}
            transition={{ repeat: Infinity, duration: 45, ease: "linear" }}
          >
            {marqueeLogos.map((partner, i) => (
              <div
                key={i}
                className="group/card relative w-[240px] sm:w-[320px] p-6 sm:p-10 bg-gradient-to-br from-white/10 to-white/5 backdrop-blur-xl border border-white/20 rounded-[2rem] transition-all duration-500 hover:scale-105 hover:bg-white/[0.12]"
              >
                <div className="flex flex-col items-center text-center">
                  <div className="w-12 sm:w-16 h-12 sm:h-16 rounded-2xl bg-white/10 flex items-center justify-center mb-5 sm:mb-8 border border-white/10 group-hover/card:bg-white transition-all duration-500">
                    {React.cloneElement(partner.icon, { size: 28, className: `${partner.color} group-hover/card:text-black transition-colors` })}
                  </div>
                  <h3 className="text-xl sm:text-3xl font-black italic tracking-tighter text-white mb-2 uppercase">
                    {partner.name}
                  </h3>
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                    {partner.desc}
                  </span>
                </div>

                {/* Micro Accents - Circle Pattern */}
                <div className="absolute top-4 right-4 opacity-10 group-hover/card:opacity-30 transition-opacity">
                  <div className="w-8 h-8 border border-white rounded-full" />
                </div>
              </div>
            ))}
          </motion.div>

          {/* Edge Blends */}
          <div className="absolute inset-y-0 left-0 w-64 bg-gradient-to-r from-[#050505] to-transparent z-20 pointer-events-none" />
          <div className="absolute inset-y-0 right-0 w-64 bg-gradient-to-r from-[#050505] to-transparent z-20 pointer-events-none rotate-180" />
        </div>

        {/* --- High-Performance Metrics Sync --- */}
        <div className="mt-16 sm:mt-24 lg:mt-32 grid grid-cols-1 md:grid-cols-3 gap-8 sm:gap-12 items-center border-t border-white/10 pt-12 sm:pt-16">
          <div className="flex flex-col items-center text-center">
            <ShieldCheck className="text-blue-400 mb-6" size={40} />
            <div className="flex flex-col">
              <span className="text-2xl font-black italic tracking-tighter leading-none text-white uppercase">ISO Cert</span>
              <span className="text-[10px] font-bold text-purple-400 uppercase tracking-widest mt-1">Verified Node</span>
            </div>
          </div>
          <div className="flex flex-col items-center text-center">
            <Globe className="text-purple-400 mb-6" size={40} />
            <div className="flex flex-col">
              <span className="text-2xl font-black italic tracking-tighter leading-none text-white uppercase">140+ Countries</span>
              <span className="text-[10px] font-bold text-blue-400 uppercase tracking-widest mt-1">Global Scale</span>
            </div>
          </div>
          <div className="flex flex-col items-center text-center">
            <Zap className="text-indigo-400 mb-6" size={40} />
            <div className="flex flex-col">
              <span className="text-2xl font-black italic tracking-tighter leading-none text-white uppercase">Real-Time</span>
              <span className="text-[10px] font-bold text-purple-400 uppercase tracking-widest mt-1">Payload Sync</span>
            </div>
          </div>
        </div>

      </div>
    </section>
  );
};

export default Partners;