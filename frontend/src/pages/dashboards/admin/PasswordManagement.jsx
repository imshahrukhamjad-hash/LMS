import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import {
  Shield, Search, Eye, EyeOff, Key, CheckCircle, AlertTriangle,
  X, RefreshCw, Users, GraduationCap, UserCheck, Filter, ChevronDown, Lock, FileText
} from 'lucide-react';

// ---------- Role Badge ----------
const RoleBadge = ({ role }) => {
  const styles = {
    admin:   { bg: 'bg-red-50',    text: 'text-red-600',    border: 'border-red-100',    label: 'Admin'   },
    teacher: { bg: 'bg-blue-50',   text: 'text-blue-600',   border: 'border-blue-100',   label: 'Teacher' },
    student: { bg: 'bg-green-50',  text: 'text-green-600',  border: 'border-green-100',  label: 'Student' },
  };
  const s = styles[role] || styles.student;
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-widest border ${s.bg} ${s.text} ${s.border}`}>
      {s.label}
    </span>
  );
};

// ---------- Change Password Modal ----------
const ChangePasswordModal = ({ user, onClose, onSuccess }) => {
  const [newPassword, setNewPassword]     = useState('');
  const [confirmPw,   setConfirmPw]       = useState('');
  const [showNew,     setShowNew]         = useState(false);
  const [showConfirm, setShowConfirm]     = useState(false);
  const [loading,     setLoading]         = useState(false);
  const [error,       setError]           = useState('');

  const strength = (() => {
    if (!newPassword) return 0;
    let score = 0;
    if (newPassword.length >= 8)              score++;
    if (/[A-Z]/.test(newPassword))            score++;
    if (/[0-9]/.test(newPassword))            score++;
    if (/[^A-Za-z0-9]/.test(newPassword))    score++;
    return score;
  })();

  const strengthLabel = ['', 'Weak', 'Fair', 'Good', 'Strong'][strength];
  const strengthColor = ['', 'bg-red-400', 'bg-orange-400', 'bg-yellow-400', 'bg-green-500'][strength];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (newPassword.length < 6) { setError('Password must be at least 6 characters.'); return; }
    if (newPassword !== confirmPw) { setError('Passwords do not match.'); return; }

    setLoading(true);
    try {
      const res = await axios.put(`/user/change-password/${user._id}`, { newPassword });
      onSuccess(res.data.message, res.data.user);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />

      <div className="relative bg-white rounded-3xl shadow-2xl border border-gray-100 w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="bg-[#1c1d1f] p-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-purple-600 rounded-xl flex items-center justify-center">
              <Key size={18} className="text-white" />
            </div>
            <div>
              <p className="text-white font-black text-sm uppercase italic tracking-tight">Change Password</p>
              <p className="text-gray-400 text-[10px] font-bold uppercase tracking-widest">{user.name} · {user.email}</p>
            </div>
          </div>
          <button onClick={onClose} className="text-gray-500 hover:text-white transition-colors">
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* User chip */}
          <div className="flex items-center gap-3 bg-gray-50 rounded-2xl p-4 border border-gray-100">
            <div className="w-10 h-10 rounded-xl bg-purple-100 flex items-center justify-center font-black text-purple-600 text-sm shrink-0">
              {user.profilePicture
                ? <img src={`http://localhost:5000/uploads/profiles/${user.profilePicture}`} className="w-full h-full object-cover rounded-xl" alt="" />
                : user.name?.charAt(0)?.toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-black text-gray-900 text-sm truncate">{user.name}</p>
              <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest truncate">{user.email}</p>
            </div>
            <RoleBadge role={user.role} />
          </div>

          {/* New Password */}
          <div className="space-y-1.5">
            <label className="text-xs font-black text-gray-400 uppercase tracking-widest ml-1">New Password</label>
            <div className="relative">
              <Lock size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type={showNew ? 'text' : 'password'}
                value={newPassword}
                onChange={e => setNewPassword(e.target.value)}
                placeholder="Enter new password..."
                className="w-full pl-10 pr-12 py-3 rounded-xl border border-gray-200 bg-gray-50 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-400 transition-all"
                required
              />
              <button type="button" onClick={() => setShowNew(!showNew)} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 transition-colors">
                {showNew ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {/* Strength meter */}
            {newPassword && (
              <div className="flex items-center gap-2 mt-2">
                <div className="flex gap-1 flex-1">
                  {[1,2,3,4].map(i => (
                    <div key={i} className={`h-1.5 flex-1 rounded-full transition-all ${i <= strength ? strengthColor : 'bg-gray-100'}`} />
                  ))}
                </div>
                <span className={`text-[10px] font-black uppercase tracking-widest ${['','text-red-500','text-orange-500','text-yellow-600','text-green-600'][strength]}`}>
                  {strengthLabel}
                </span>
              </div>
            )}
          </div>

          {/* Confirm Password */}
          <div className="space-y-1.5">
            <label className="text-xs font-black text-gray-400 uppercase tracking-widest ml-1">Confirm Password</label>
            <div className="relative">
              <Lock size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type={showConfirm ? 'text' : 'password'}
                value={confirmPw}
                onChange={e => setConfirmPw(e.target.value)}
                placeholder="Confirm new password..."
                className={`w-full pl-10 pr-12 py-3 rounded-xl border bg-gray-50 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-purple-500/20 transition-all ${
                  confirmPw && newPassword !== confirmPw ? 'border-red-300 focus:border-red-400' : 'border-gray-200 focus:border-purple-400'
                }`}
                required
              />
              <button type="button" onClick={() => setShowConfirm(!showConfirm)} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 transition-colors">
                {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {confirmPw && newPassword !== confirmPw && (
              <p className="text-[10px] text-red-500 font-bold flex items-center gap-1 ml-1"><AlertTriangle size={10} /> Passwords do not match</p>
            )}
            {confirmPw && newPassword === confirmPw && newPassword.length >= 6 && (
              <p className="text-[10px] text-green-600 font-bold flex items-center gap-1 ml-1"><CheckCircle size={10} /> Passwords match</p>
            )}
          </div>

          {/* Error */}
          {error && (
            <div className="flex items-center gap-2 bg-red-50 border border-red-100 text-red-700 text-xs font-bold px-4 py-3 rounded-xl">
              <AlertTriangle size={14} /> {error}
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 rounded-2xl border border-gray-200 text-gray-600 font-black text-xs uppercase tracking-widest hover:bg-gray-50 transition-all"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || newPassword !== confirmPw || newPassword.length < 6}
              className="flex-1 py-3 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white font-black text-xs uppercase tracking-widest transition-all shadow-lg shadow-purple-100 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {loading
                ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                : <><Key size={13} /> Update Password</>
              }
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ---------- Main Component ----------
const PasswordManagement = () => {
  const [users,          setUsers]         = useState([]);
  const [loading,        setLoading]       = useState(true);
  const [searchTerm,     setSearchTerm]    = useState('');
  const [roleFilter,     setRoleFilter]    = useState('ALL');
  const [showFilter,     setShowFilter]    = useState(false);
  const [selectedUser,   setSelectedUser]  = useState(null);
  const [visiblePasswords, setVisiblePasswords] = useState(new Set());
  const [toast,          setToast]         = useState(null);

  const togglePassword = (id) => {
    const next = new Set(visiblePasswords);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setVisiblePasswords(next);
  };

  const ROLES = ['ALL', 'admin', 'teacher', 'student'];

  useEffect(() => { fetchUsers(); }, []);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const res = await axios.get('/user/passwords');
      setUsers(res.data);
    } catch (err) {
      showToast('Failed to load users.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const filtered = useMemo(() =>
    users.filter(u => {
      const matchSearch =
        u.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        u.email?.toLowerCase().includes(searchTerm.toLowerCase());
      const matchRole = roleFilter === 'ALL' || u.role === roleFilter;
      return matchSearch && matchRole;
    }),
    [users, searchTerm, roleFilter]
  );

  // Stat counts
  const adminCount   = users.filter(u => u.role === 'admin').length;
  const teacherCount = users.filter(u => u.role === 'teacher').length;
  const studentCount = users.filter(u => u.role === 'student').length;

  return (
    <div className="space-y-6">

      {/* Toast */}
      {toast && (
        <div className={`fixed top-6 right-6 z-[99999] flex items-center gap-3 px-5 py-4 rounded-2xl shadow-2xl border font-bold text-sm animate-in slide-in-from-top-2 duration-300 ${
          toast.type === 'success' ? 'bg-green-50 border-green-200 text-green-800' : 'bg-red-50 border-red-200 text-red-800'
        }`}>
          {toast.type === 'success' ? <CheckCircle size={16} /> : <AlertTriangle size={16} />}
          {toast.message}
        </div>
      )}

      {/* Change Password Modal */}
      {selectedUser && (
        <ChangePasswordModal
          user={selectedUser}
          onClose={() => setSelectedUser(null)}
          onSuccess={(msg, updatedUser) => {
            showToast(msg, 'success');
            if (updatedUser) {
              setUsers(prev => prev.map(u => 
                u._id === updatedUser._id ? { ...u, plainPassword: updatedUser.plainPassword } : u
              ));
            }
          }}
        />
      )}

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-black italic uppercase tracking-tight text-gray-900 leading-none">
            Password Management
          </h2>
          <p className="text-gray-500 text-sm mt-2 font-medium">Reset or change any user's password</p>
        </div>
        <button
          onClick={fetchUsers}
          disabled={loading}
          className="flex items-center gap-2 bg-white border border-gray-200 px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest text-gray-600 hover:bg-gray-50 transition-all shadow-sm disabled:opacity-50"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Admins',   value: adminCount,   icon: <Shield size={18} />,       bg: 'bg-red-50',   text: 'text-red-600'   },
          { label: 'Teachers', value: teacherCount, icon: <GraduationCap size={18} />, bg: 'bg-blue-50',  text: 'text-blue-600'  },
          { label: 'Students', value: studentCount, icon: <UserCheck size={18} />,     bg: 'bg-green-50', text: 'text-green-600' },
        ].map(({ label, value, icon, bg, text }) => (
          <div key={label} className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm flex items-center gap-4">
            <div className={`w-10 h-10 rounded-xl ${bg} ${text} flex items-center justify-center`}>{icon}</div>
            <div>
              <p className="text-2xl font-black italic tracking-tighter text-gray-900 leading-none">{value}</p>
              <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 mt-1">{label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Security Notice */}
      <div className="flex items-start gap-3 bg-amber-50 border border-amber-200 rounded-2xl px-5 py-4">
        <Shield size={18} className="text-amber-600 shrink-0 mt-0.5" />
        <p className="text-xs text-amber-700 font-bold leading-relaxed">
          <span className="uppercase tracking-widest">Security Notice: </span>
          User passwords are securely hashed and cannot be viewed. You can only reset/change them to a new value. Users will need to be notified of any password changes manually.
        </p>
      </div>

      {/* Search + Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search by name or email..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full pl-11 pr-10 py-3 bg-white border border-gray-200 rounded-2xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-400 transition-all placeholder:text-gray-300"
          />
          {searchTerm && (
            <button onClick={() => setSearchTerm('')} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700">
              <X size={14} />
            </button>
          )}
        </div>
        <div className="relative">
          <button
            onClick={() => setShowFilter(!showFilter)}
            className="flex items-center gap-2 bg-white border border-gray-200 rounded-2xl px-4 py-3 text-xs font-black uppercase tracking-widest text-gray-600 hover:bg-gray-50 transition-all min-w-[140px]"
          >
            <Filter size={13} />
            {roleFilter === 'ALL' ? 'All Roles' : roleFilter}
            <ChevronDown size={13} className={`ml-auto transition-transform ${showFilter ? 'rotate-180' : ''}`} />
          </button>
          {showFilter && (
            <div className="absolute right-0 top-full mt-2 bg-white rounded-2xl border border-gray-100 shadow-xl overflow-hidden z-50 w-44 animate-in fade-in slide-in-from-top-2 duration-200">
              {ROLES.map(r => (
                <button
                  key={r}
                  onClick={() => { setRoleFilter(r); setShowFilter(false); }}
                  className={`w-full flex items-center gap-2 px-4 py-3 text-xs font-black uppercase tracking-widest hover:bg-gray-50 transition-colors text-left ${roleFilter === r ? 'bg-purple-50 text-purple-600' : 'text-gray-600'}`}
                >
                  {r === 'ALL' ? 'All Roles' : r}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Count */}
      <div className="flex items-center gap-2">
        <span className="text-xs font-black uppercase tracking-widest text-gray-400">
          Showing <span className="text-gray-900">{filtered.length}</span> of {users.length} users
        </span>
        {(searchTerm || roleFilter !== 'ALL') && (
          <button onClick={() => { setSearchTerm(''); setRoleFilter('ALL'); }} className="text-xs font-black text-purple-600 underline uppercase tracking-widest">
            Clear
          </button>
        )}
      </div>

      {/* Table */}
      <div className="bg-white rounded-[2rem] shadow-sm border border-gray-100 overflow-hidden">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-4">
            <div className="w-10 h-10 border-2 border-purple-200 border-t-purple-600 rounded-full animate-spin" />
            <p className="text-xs font-black uppercase tracking-widest text-gray-400">Loading Users...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-4">
            <div className="w-16 h-16 bg-gray-50 rounded-2xl flex items-center justify-center border border-gray-100">
              <Users size={28} className="text-gray-200" />
            </div>
            <p className="font-black text-lg uppercase italic tracking-tighter text-gray-400">No Users Found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-[#1c1d1f] text-white">
                <tr>
                  <th className="px-6 py-4 text-left text-[10px] font-black uppercase tracking-widest">#</th>
                  <th className="px-6 py-4 text-left text-[10px] font-black uppercase tracking-widest">User</th>
                  <th className="px-6 py-4 text-left text-[10px] font-black uppercase tracking-widest">Role</th>
                  <th className="px-6 py-4 text-left text-[10px] font-black uppercase tracking-widest">Password</th>
                  <th className="px-6 py-4 text-left text-[10px] font-black uppercase tracking-widest">Joined</th>
                  <th className="px-6 py-4 text-left text-[10px] font-black uppercase tracking-widest">Status</th>
                  <th className="px-6 py-4 text-center text-[10px] font-black uppercase tracking-widest">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.map((u, idx) => (
                  <tr key={u._id} className="hover:bg-gray-50/60 transition-colors group">
                    <td className="px-6 py-4 text-xs font-black text-gray-300">{idx + 1}</td>

                    {/* User Info */}
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-purple-50 border border-purple-100 flex items-center justify-center font-black text-purple-600 text-sm shrink-0 overflow-hidden">
                          {u.profilePicture
                            ? <img src={`http://localhost:5000/uploads/profiles/${u.profilePicture}`} className="w-full h-full object-cover" alt="" />
                            : u.name?.charAt(0)?.toUpperCase() || '?'}
                        </div>
                        <div>
                          <p className="font-black text-gray-900 text-sm leading-none">{u.name}</p>
                          <p className="text-[10px] text-gray-400 font-medium mt-0.5">{u.email}</p>
                        </div>
                      </div>
                    </td>

                    {/* Role */}
                    <td className="px-6 py-4"><RoleBadge role={u.role} /></td>

                    {/* Password Intelligence */}
                    <td className="px-6 py-6 transition-all duration-500">
                      <div className="flex items-center gap-3">
                        <div className={`relative flex items-center gap-3 px-4 py-2.5 rounded-2xl transition-all duration-500 border group/pw overflow-hidden ${
                          visiblePasswords.has(u._id) 
                            ? 'bg-purple-600 border-purple-500 shadow-lg shadow-purple-100 ring-4 ring-purple-500/10' 
                            : 'bg-gray-50 border-gray-100'
                        }`}>
                          
                          {/* Animated BG for Reveal */}
                          <div className={`absolute inset-0 bg-gradient-to-r from-purple-600 to-indigo-600 transition-opacity duration-500 ${visiblePasswords.has(u._id) ? 'opacity-100' : 'opacity-0'}`} />

                          <div className="relative flex items-center gap-3">
                            {visiblePasswords.has(u._id) ? (
                              <div className="flex items-center gap-3 min-w-[100px] animate-in slide-in-from-left-2 duration-300">
                                <span className="text-[11px] font-black text-white uppercase tracking-wider font-mono">
                                  {u.plainPassword || 'LEGACY_SECURE'}
                                </span>
                                <button 
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    navigator.clipboard.writeText(u.plainPassword || '');
                                    showToast('Copied to clipboard');
                                  }}
                                  className="p-1.5 bg-white/20 hover:bg-white/30 rounded-lg text-white transition-all active:scale-90"
                                  title="Copy Original"
                                >
                                  <FileText size={12} />
                                </button>
                              </div>
                            ) : (
                              <div className="flex gap-1.5 items-center min-w-[100px]">
                                {[...Array(5)].map((_, i) => (
                                  <div key={i} className="w-1.5 h-1.5 rounded-full bg-gray-300 group-hover/pw:bg-purple-300 transition-colors" />
                                ))}
                                <span className="text-[8px] font-black text-gray-300 uppercase tracking-widest ml-1 group-hover/pw:text-purple-400 transition-colors">Shielded</span>
                              </div>
                            )}

                            <div className="w-px h-4 bg-gray-200/50" />

                            <button 
                              onClick={(e) => { e.stopPropagation(); togglePassword(u._id); }}
                              className={`p-1.5 rounded-xl transition-all ${
                                visiblePasswords.has(u._id) 
                                  ? 'bg-white/20 text-white hover:bg-white/30' 
                                  : 'text-gray-400 hover:text-purple-600 hover:bg-purple-50'
                              }`}
                            >
                              {visiblePasswords.has(u._id) ? <EyeOff size={14} /> : <Eye size={14} />}
                            </button>
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Joined */}
                    <td className="px-6 py-4">
                      <span className="text-xs font-bold text-gray-500">
                        {u.createdAt ? new Date(u.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                      </span>
                    </td>

                    {/* Status */}
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[9px] font-black uppercase tracking-widest border ${
                        u.isBlocked ? 'bg-red-50 text-red-600 border-red-100' : 'bg-green-50 text-green-600 border-green-100'
                      }`}>
                        <div className={`w-1.5 h-1.5 rounded-full ${u.isBlocked ? 'bg-red-500' : 'bg-green-500'}`} />
                        {u.isBlocked ? 'Blocked' : 'Active'}
                      </span>
                    </td>

                    {/* Action */}
                    <td className="px-6 py-4 text-center">
                      <button
                        onClick={() => setSelectedUser(u)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 bg-purple-50 text-purple-600 hover:bg-purple-600 hover:text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-all border border-purple-100 hover:border-purple-600 group-hover:shadow-md group-hover:shadow-purple-100"
                      >
                        <Key size={12} />
                        Change PW
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default PasswordManagement;
