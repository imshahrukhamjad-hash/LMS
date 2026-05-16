import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CreditCard, X, AlertTriangle, Zap, Shield, Crown, Check } from 'lucide-react';
import axios from 'axios';

const PLANS = [
  {
    id: '3months',
    title: 'Basic Flow',
    duration: '3 Months',
    price: '$5.55',
    icon: <Zap size={22} className="text-blue-400" />,
    color: 'border-blue-500/30 bg-blue-500/5 hover:border-blue-400/60',
    selectedColor: 'border-blue-500 bg-blue-500/15 ring-2 ring-blue-500/30',
    priceColor: 'text-blue-400',
  },
  {
    id: '6months',
    title: 'Pro Pass',
    duration: '6 Months',
    price: '$11.10',
    icon: <Shield size={22} className="text-purple-400" />,
    color: 'border-purple-500/30 bg-purple-500/5 hover:border-purple-400/60',
    selectedColor: 'border-purple-500 bg-purple-500/15 ring-2 ring-purple-500/30',
    priceColor: 'text-purple-400',
    popular: true,
  },
  {
    id: '1year',
    title: 'Elite Legacy',
    duration: '1 Year',
    price: '$22.20',
    icon: <Crown size={22} className="text-yellow-400" />,
    color: 'border-yellow-500/30 bg-yellow-500/5 hover:border-yellow-400/60',
    selectedColor: 'border-yellow-500 bg-yellow-500/15 ring-2 ring-yellow-500/30',
    priceColor: 'text-yellow-400',
  },
];

const LicenseRenewalModal = ({ isOpen, onClose, userId, activeCategory, unlockedCategories = [], isInline = false }) => {
  const [loading, setLoading] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState('6months');

  // Filter only expired categories
  const expiredCategories = unlockedCategories.filter(cat =>
    new Date(cat.licenseExpiry).getTime() <= Date.now()
  );

  // Default selection to the active category if it's expired, else the first expired one
  const defaultCategory = expiredCategories.find(c => c.name === activeCategory)
    ? activeCategory
    : (expiredCategories[0]?.name || activeCategory);

  const [selectedCategory, setSelectedCategory] = useState(defaultCategory || activeCategory);

  if (!isOpen) return null;
  if (expiredCategories.length === 0 && !isInline) return null;

  const handleRenewal = async () => {
    setLoading(true);
    try {
      const response = await axios.post('http://localhost:5000/payment/create-renewal-checkout-session', {
        userId,
        categoryName: selectedCategory,
        planType: selectedPlan
      });
      window.location.href = response.data.url;
    } catch (error) {
      console.error('Renewal error:', error);
      alert('Renewal failed. Please try again.');
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className={isInline
          ? "w-full flex justify-center mt-10"
          : "fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"}
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.9, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 25 }}
          className={isInline
            ? "bg-white rounded-3xl shadow-2xl border border-gray-100 p-8 w-full max-w-2xl"
            : "bg-white rounded-3xl shadow-2xl border border-gray-100 p-8 w-full max-w-2xl mx-4"}
        >
          {/* Header */}
          <div className="flex justify-between items-start mb-6">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-red-50 border border-red-100 flex items-center justify-center">
                <AlertTriangle className="text-red-500" size={24} />
              </div>
              <div>
                <h2 className="text-2xl font-black italic uppercase tracking-tighter text-gray-900">License Expired</h2>
                <p className="text-gray-500 text-xs font-bold uppercase tracking-widest mt-0.5">Renew to regain dashboard access</p>
              </div>
            </div>
            {!isInline && (
              <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors p-1">
                <X size={22} />
              </button>
            )}
          </div>

          {/* Category Selector */}
          <div className="mb-6">
            <label className="text-xs font-black text-gray-400 uppercase tracking-widest mb-2 block">Category to Renew</label>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm font-bold text-gray-800 focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all"
            >
              {expiredCategories.length > 0 ? (
                expiredCategories.map((cat, idx) => (
                  <option key={idx} value={cat.name}>{cat.name}</option>
                ))
              ) : (
                <option value={activeCategory}>{activeCategory}</option>
              )}
            </select>
          </div>

          {/* Plan Selection */}
          <div className="mb-6">
            <label className="text-xs font-black text-gray-400 uppercase tracking-widest mb-3 block">Choose Renewal Plan</label>
            <div className="grid grid-cols-3 gap-3">
              {PLANS.map((plan) => (
                <button
                  key={plan.id}
                  onClick={() => setSelectedPlan(plan.id)}
                  className={`relative p-4 rounded-2xl border-2 text-left transition-all duration-200 ${
                    selectedPlan === plan.id ? plan.selectedColor : plan.color
                  }`}
                >
                  {plan.popular && (
                    <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 bg-purple-600 text-white text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full whitespace-nowrap">
                      Popular
                    </span>
                  )}
                  <div className="mb-3">{plan.icon}</div>
                  <p className="text-[10px] font-black uppercase tracking-widest text-gray-500 mb-1">{plan.title}</p>
                  <p className="text-sm font-black text-gray-900 italic">{plan.duration}</p>
                  <p className={`text-lg font-black mt-1 ${plan.priceColor}`}>{plan.price}</p>
                  {selectedPlan === plan.id && (
                    <div className="absolute top-2 right-2 w-5 h-5 bg-green-500 rounded-full flex items-center justify-center">
                      <Check size={10} className="text-white" />
                    </div>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Summary */}
          <div className="bg-gray-50 border border-gray-100 rounded-2xl p-4 mb-6 flex items-center justify-between">
            <div>
              <p className="text-xs font-black uppercase tracking-widest text-gray-400">You're paying</p>
              <p className="text-2xl font-black italic text-gray-900 mt-1">
                {PLANS.find(p => p.id === selectedPlan)?.price}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs font-black uppercase tracking-widest text-gray-400">Access Period</p>
              <p className="text-sm font-black text-gray-700 italic mt-1">
                {PLANS.find(p => p.id === selectedPlan)?.duration} — {selectedCategory}
              </p>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3">
            {!isInline && (
              <button
                onClick={onClose}
                className="flex-1 bg-gray-100 text-gray-700 py-3 px-4 rounded-xl hover:bg-gray-200 transition-colors font-bold text-sm"
                disabled={loading}
              >
                Cancel
              </button>
            )}
            <button
              onClick={handleRenewal}
              disabled={loading}
              className="flex-1 bg-gray-900 hover:bg-gray-800 text-white py-3 px-4 rounded-xl transition-all hover:scale-[1.02] active:scale-95 font-black italic uppercase tracking-widest text-sm flex items-center justify-center gap-2 shadow-xl shadow-gray-900/20"
            >
              {loading ? (
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
              ) : (
                <>
                  <CreditCard size={18} />
                  Renew via Stripe
                </>
              )}
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

export default LicenseRenewalModal;