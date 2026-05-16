import React, { useEffect } from 'react';
import { motion } from 'framer-motion';
import { Shield, Key, DatabaseBackup, CreditCard, Eye, Server } from 'lucide-react';

const SecuritySection = ({ title, icon: Icon, children }) => (
  <motion.div 
    initial={{ opacity: 0, y: 20 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true }}
    transition={{ duration: 0.6 }}
    className="mb-12 md:mb-16"
  >
    <div className="flex items-center gap-4 mb-6 pb-4 border-b border-white/5">
      <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-emerald-400">
        <Icon size={24} strokeWidth={2} />
      </div>
      <h2 className="text-2xl md:text-3xl font-black italic uppercase tracking-tighter text-white">
        {title}
      </h2>
    </div>
    <div className="space-y-4 text-gray-400 text-sm md:text-base leading-relaxed">
      {children}
    </div>
  </motion.div>
);

const SecurityPage = () => {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="min-h-screen bg-[#020202] text-white pt-32 pb-24 px-6 md:px-12 relative overflow-hidden font-outfit">
      
      {/* Background Decorators */}
      <div className="absolute top-0 left-1/4 w-[600px] h-[600px] bg-emerald-600/10 blur-[150px] rounded-full pointer-events-none" />
      <div className="absolute bottom-0 right-1/4 w-[600px] h-[600px] bg-cyan-600/10 blur-[150px] rounded-full pointer-events-none" />

      <div className="max-w-4xl mx-auto relative z-10">
        
        {/* Header */}
        <div className="text-center mb-20 space-y-6">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/5 border border-white/10 backdrop-blur-md">
            <Shield size={14} className="text-emerald-400" />
            <span className="text-[10px] font-black uppercase tracking-[0.4em] text-white/70">System Integrity</span>
          </div>
          
          <h1 className="text-5xl md:text-7xl font-[1000] tracking-tighter uppercase leading-[0.85] italic">
            Security <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-white to-cyan-500">Protocols.</span>
          </h1>
          
          <p className="text-gray-500 text-sm md:text-lg font-medium tracking-tight max-w-2xl mx-auto">
            Effective Date: April 2026. Discover how we protect your data, secure our infrastructure, and ensure uninterrupted learning.
          </p>
        </div>

        {/* Content Box */}
        <div className="bg-[#0A0A0A] border border-white/5 rounded-[3rem] p-8 md:p-14 shadow-2xl relative">
          
          <div className="absolute top-0 right-0 p-8 opacity-[0.03] pointer-events-none text-white">
             <Server size={200} />
          </div>

          <div className="mb-12">
            <h3 className="text-xl font-bold text-white mb-4">Introduction</h3>
            <p className="text-gray-400 leading-relaxed">
              At <strong>The Net Rider LMS</strong>, security is built into our core architecture. We employ defense-in-depth strategies to secure user identities, protect instructional content, and validate transactions. This page outlines the technical safeguards active on our platform.
            </p>
          </div>

          <SecuritySection title="1. Authentication & Identity" icon={Key}>
            <p>We ensure that only authorized personnel can access respective dashboard zones:</p>
            <ul className="list-disc pl-6 mt-4 space-y-2">
              <li><strong className="text-white">JWT Protocols:</strong> We issue encrypted JSON Web Tokens (JWT) distributed strictly via HTTP-Only, Secure cookies to mitigate Cross-Site Scripting (XSS) attacks.</li>
              <li><strong className="text-white">Password Cryptography:</strong> All user passwords are synchronously hashed via <strong>Bcrypt</strong> before arriving in our databases, rendering brute-force retrieval highly improbable.</li>
              <li><strong className="text-white">Role-Based Access Control (RBAC):</strong> Strict isolation exists between Student, Instructor, and Admin APIs. Every core backend request is validated against the user's role capabilities.</li>
            </ul>
          </SecuritySection>

          <SecuritySection title="2. Financial Data Protection" icon={CreditCard}>
            <p>Your billing and revenue flows are fully sanitized and managed off-server:</p>
            <ul className="list-disc pl-6 mt-4 space-y-2">
              <li><strong className="text-white">Payment Processor Integration:</strong> We utilize <strong>Stripe</strong> for all credit card and digital transactions. Your raw credit card strings never touch our network; Stripe handles complete tokenization and encrypted transit.</li>
              <li><strong className="text-white">Webhook Verification:</strong> Platform licenses and course enrollments are provisioned strictly after verifying cryptographically signed webhook payloads.</li>
            </ul>
          </SecuritySection>

          <SecuritySection title="3. Content Integrity & Infrastructure" icon={DatabaseBackup}>
            <p>
              Operating a global LMS requires guarding instructor intellectual property and system uptime.
            </p>
            <ul className="list-disc pl-6 mt-4 space-y-2">
              <li><strong className="text-white">Zero Trust Network:</strong> Our internal database operates within isolated VPCs. Connection requests require whitelisted IP configurations.</li>
              <li><strong className="text-white">Cloud Backups:</strong> Database states are asynchronously duplicated in separated secure zones to guarantee swift disaster recovery.</li>
            </ul>
          </SecuritySection>

          <SecuritySection title="4. Vulnerability Moderation" icon={Eye}>
            <p>
              Aside from algorithmic security, human monitoring governs our ecosystem:
            </p>
            <ul className="list-disc pl-6 mt-4 space-y-2">
              <li><strong className="text-white">Automated Rate Limiting:</strong> Endpoints are protected against excessive spam and DDoS iterations.</li>
              <li><strong className="text-white">Human Auditing System:</strong> Should users attempt to circumvent our architecture or upload malicious files, our administrative node flags anomalous data spikes for immediate human intervention.</li>
            </ul>
          </SecuritySection>

          {/* Contact Us Footer inside Box */}
          <div className="mt-16 pt-8 border-t border-white/5 text-center">
            <h4 className="text-[11px] font-black uppercase tracking-[0.3em] text-gray-500 mb-4">Vulnerability Disclosure</h4>
            <p className="text-gray-400 text-sm mb-4">Believe you found a bug or security loophole? Report it to our engineering team.</p>
            <a href="mailto:security@thenetrider.com" className="text-lg md:text-xl font-bold text-emerald-400 hover:text-emerald-300 transition-colors italic">
              security@thenetrider.com
            </a>
          </div>

        </div>
      </div>
    </div>
  );
};

export default SecurityPage;
