import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import {
  Users, BookOpen, Trash2, Search, Filter, X, CheckCircle,
  AlertTriangle, ChevronDown, RefreshCw, UserX, GraduationCap,
  Calendar, Tag, ShieldAlert
} from 'lucide-react';

const CATEGORY_COLORS = {
  'LIVE VIRTUAL': { bg: 'bg-blue-50', text: 'text-blue-600', dot: 'bg-blue-500' },
  'OFFLINE': { bg: 'bg-purple-50', text: 'text-purple-600', dot: 'bg-purple-500' },
  'ON-CAMPUS': { bg: 'bg-green-50', text: 'text-green-600', dot: 'bg-green-500' },
  'HOME TUITION': { bg: 'bg-orange-50', text: 'text-orange-600', dot: 'bg-orange-500' },
};

const getCategoryStyle = (cat) =>
  CATEGORY_COLORS[cat?.toUpperCase()] || { bg: 'bg-gray-50', text: 'text-gray-600', dot: 'bg-gray-400' };

// ---------- Confirmation Modal ----------
const ConfirmModal = ({ enrollment, onConfirm, onCancel, loading }) => (
  <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onCancel} />
    <div className="relative bg-white rounded-3xl shadow-2xl border border-gray-100 w-full max-w-md p-8 animate-in fade-in zoom-in-95 duration-200">
      <div className="flex flex-col items-center text-center gap-4">
        <div className="w-16 h-16 bg-red-50 rounded-2xl flex items-center justify-center border border-red-100">
          <ShieldAlert size={32} className="text-red-500" />
        </div>
        <div>
          <h3 className="text-xl font-black uppercase italic tracking-tighter text-gray-900">Remove Enrollment?</h3>
          <p className="text-sm text-gray-500 mt-2 font-medium">
            This will permanently remove{' '}
            <span className="font-black text-gray-800">{enrollment?.student?.name}</span>
            {' '}from{' '}
            <span className="font-black text-gray-800">"{enrollment?.course?.title}"</span>.
          </p>
          <p className="text-xs text-orange-500 font-bold mt-2 flex items-center justify-center gap-1">
            <AlertTriangle size={12} /> This action cannot be undone.
          </p>
        </div>
        <div className="flex gap-3 w-full mt-2">
          <button
            onClick={onCancel}
            disabled={loading}
            className="flex-1 py-3 rounded-2xl border border-gray-200 text-gray-700 font-black text-xs uppercase tracking-widest hover:bg-gray-50 transition-all disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={loading}
            className="flex-1 py-3 rounded-2xl bg-red-600 hover:bg-red-700 text-white font-black text-xs uppercase tracking-widest transition-all shadow-lg shadow-red-100 disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {loading ? (
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <><Trash2 size={14} /> Remove</>
            )}
          </button>
        </div>
      </div>
    </div>
  </div>
);

// ---------- Main Component ----------
const EnrollmentControl = () => {
  const [enrollments, setEnrollments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [toDelete, setToDelete] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [toast, setToast] = useState(null);
  const [showFilterDropdown, setShowFilterDropdown] = useState(false);

  const CATEGORIES = ['ALL', 'LIVE VIRTUAL', 'OFFLINE', 'ON-CAMPUS', 'HOME TUITION'];

  useEffect(() => {
    fetchEnrollments();
  }, []);

  const fetchEnrollments = async () => {
    try {
      setLoading(true);
      const res = await axios.get('/enrollment/all');
      setEnrollments(res.data);
    } catch (err) {
      showToast('Failed to load enrollments. Please try again.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const handleDelete = async () => {
    if (!toDelete) return;
    setDeleteLoading(true);
    try {
      await axios.delete(`/enrollment/${toDelete._id}`);
      setEnrollments(prev => prev.filter(e => e._id !== toDelete._id));
      showToast(`${toDelete.student?.name}'s enrollment removed successfully.`, 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to remove enrollment.', 'error');
    } finally {
      setDeleteLoading(false);
      setToDelete(null);
    }
  };

  const filtered = useMemo(() => {
    return enrollments.filter(e => {
      const matchSearch =
        e.student?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        e.student?.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        e.course?.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        e.course?.teacher?.name?.toLowerCase().includes(searchTerm.toLowerCase());

      const matchCategory =
        categoryFilter === 'ALL' ||
        e.course?.category?.toUpperCase() === categoryFilter;

      return matchSearch && matchCategory;
    });
  }, [enrollments, searchTerm, categoryFilter]);

  // Stats
  const totalStudents = new Set(enrollments.map(e => e.student?._id)).size;
  const totalCourses = new Set(enrollments.map(e => e.course?._id)).size;
  const completedCount = enrollments.filter(e => e.completed).length;

  return (
    <div className="space-y-6">

      {/* Toast Notification */}
      {toast && (
        <div className={`fixed top-6 right-6 z-[99999] flex items-center gap-3 px-5 py-4 rounded-2xl shadow-2xl border font-bold text-sm animate-in slide-in-from-top-2 duration-300 ${
          toast.type === 'success'
            ? 'bg-green-50 border-green-200 text-green-800'
            : 'bg-red-50 border-red-200 text-red-800'
        }`}>
          {toast.type === 'success' ? <CheckCircle size={18} /> : <AlertTriangle size={18} />}
          {toast.message}
        </div>
      )}

      {/* Confirm Modal */}
      {toDelete && (
        <ConfirmModal
          enrollment={toDelete}
          onConfirm={handleDelete}
          onCancel={() => setToDelete(null)}
          loading={deleteLoading}
        />
      )}

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-black italic uppercase tracking-tight text-gray-900 leading-none">
            Enrollment Control
          </h2>
          <p className="text-gray-500 text-sm mt-2 font-medium">
            Manage all student enrollments across every course
          </p>
        </div>
        <button
          onClick={fetchEnrollments}
          disabled={loading}
          className="flex items-center gap-2 bg-white border border-gray-200 px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest text-gray-600 hover:bg-gray-50 transition-all shadow-sm disabled:opacity-50"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      {/* Stats Row */}
      {/* Stats Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { label: 'Total Enrollments', value: enrollments.length, icon: <GraduationCap size={20} />, color: 'text-purple-600', bg: 'bg-purple-50' },
          { label: 'Unique Students', value: totalStudents, icon: <Users size={20} />, color: 'text-blue-600', bg: 'bg-blue-50' },
          { label: 'Completed', value: completedCount, icon: <CheckCircle size={20} />, color: 'text-green-600', bg: 'bg-green-50' },
        ].map(({ label, value, icon, color, bg }) => (
          <div key={label} className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm flex items-center gap-4">
            <div className={`w-10 h-10 rounded-xl shrink-0 ${bg} ${color} flex items-center justify-center`}>
              {icon}
            </div>
            <div>
              <p className="text-2xl font-black italic tracking-tighter text-gray-900 leading-none">{value}</p>
              <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 mt-1">{label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Search + Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
          <input
            type="text"
            placeholder="Search by student name, email, course or teacher..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full pl-11 pr-10 py-3 bg-white border border-gray-200 rounded-2xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-400 transition-all placeholder:text-gray-300"
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 transition-colors"
            >
              <X size={14} />
            </button>
          )}
        </div>

        {/* Category Filter Dropdown */}
        <div className="relative">
          <button
            onClick={() => setShowFilterDropdown(!showFilterDropdown)}
            className="flex items-center gap-2 bg-white border border-gray-200 rounded-2xl px-4 py-3 text-xs font-black uppercase tracking-widest text-gray-600 hover:bg-gray-50 transition-all shadow-sm w-full sm:min-w-[160px]"
          >
            <Filter size={14} />
            {categoryFilter === 'ALL' ? 'All Categories' : categoryFilter}
            <ChevronDown size={14} className={`ml-auto transition-transform ${showFilterDropdown ? 'rotate-180' : ''}`} />
          </button>
          {showFilterDropdown && (
            <div className="absolute right-0 top-full mt-2 bg-white rounded-2xl border border-gray-100 shadow-xl overflow-hidden z-50 w-full sm:w-52 animate-in fade-in slide-in-from-top-2 duration-200">
              {CATEGORIES.map(cat => {
                const style = cat === 'ALL' ? null : getCategoryStyle(cat);
                return (
                  <button
                    key={cat}
                    onClick={() => { setCategoryFilter(cat); setShowFilterDropdown(false); }}
                    className={`w-full flex items-center gap-3 px-4 py-3 text-xs font-black uppercase tracking-widest transition-colors hover:bg-gray-50 text-left ${
                      categoryFilter === cat ? 'bg-purple-50 text-purple-600' : 'text-gray-600'
                    }`}
                  >
                    {style && <span className={`w-2 h-2 rounded-full ${style.dot}`} />}
                    {cat === 'ALL' && <Tag size={10} />}
                    {cat === 'ALL' ? 'All Categories' : cat}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Results Count */}
      <div className="flex items-center gap-2">
        <span className="text-xs font-black uppercase tracking-widest text-gray-400">
          Showing <span className="text-gray-900">{filtered.length}</span> of {enrollments.length} enrollments
        </span>
        {(searchTerm || categoryFilter !== 'ALL') && (
          <button
            onClick={() => { setSearchTerm(''); setCategoryFilter('ALL'); }}
            className="text-xs font-black text-purple-600 hover:text-purple-800 uppercase tracking-widest underline"
          >
            Clear Filters
          </button>
        )}
      </div>

      {/* --- Responsive Table/Card View --- */}
      <div className="bg-transparent md:bg-white md:rounded-[2rem] md:shadow-sm md:border md:border-gray-100 overflow-hidden">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-4 bg-white rounded-[2rem] border border-gray-100">
            <div className="w-10 h-10 border-2 border-purple-200 border-t-purple-600 rounded-full animate-spin" />
            <p className="text-xs font-black uppercase tracking-widest text-gray-400">Loading Enrollments...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-4 bg-white rounded-[2rem] border border-gray-100">
            <div className="w-16 h-16 bg-gray-50 rounded-2xl flex items-center justify-center border border-gray-100">
              <UserX size={28} className="text-gray-300" />
            </div>
            <div className="text-center">
              <p className="font-black text-lg uppercase italic tracking-tighter text-gray-400">No Enrollments Found</p>
              <p className="text-xs text-gray-300 font-medium mt-1">Try adjusting your search or filters</p>
            </div>
          </div>
        ) : (
          <>
            {/* Desktop Table View */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full">
                <thead className="bg-[#1c1d1f] text-white">
                  <tr>
                    <th className="px-4 py-5 text-left text-[9px] font-black uppercase tracking-widest w-12">#</th>
                    <th className="px-4 py-5 text-left text-[9px] font-black uppercase tracking-widest">Student</th>
                    <th className="px-4 py-5 text-left text-[9px] font-black uppercase tracking-widest">Course</th>
                    <th className="px-4 py-5 text-left text-[9px] font-black uppercase tracking-widest">Category</th>
                    <th className="px-4 py-5 text-left text-[9px] font-black uppercase tracking-widest">Teacher</th>
                    <th className="px-4 py-5 text-left text-[9px] font-black uppercase tracking-widest">Enrolled</th>
                    <th className="px-4 py-5 text-left text-[9px] font-black uppercase tracking-widest">Status</th>
                    <th className="px-4 py-5 text-center text-[9px] font-black uppercase tracking-widest">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {filtered.map((enrollment, idx) => {
                    const catStyle = getCategoryStyle(enrollment.course?.category);
                    return (
                      <tr key={enrollment._id} className="hover:bg-gray-50/60 transition-colors group">
                        <td className="px-4 py-4 text-[11px] font-black text-gray-300">{idx + 1}</td>
                        <td className="px-4 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-purple-50 border border-purple-100 flex items-center justify-center text-purple-600 font-black text-[10px] shrink-0 uppercase tracking-tighter">
                              {enrollment.student?.name?.charAt(0) || '?'}
                            </div>
                            <div className="min-w-0">
                               <p className="font-black text-gray-900 text-xs truncate max-w-[120px]">{enrollment.student?.name || 'Unknown'}</p>
                               <p className="text-[9px] text-gray-400 truncate max-w-[120px]">{enrollment.student?.email || '—'}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-4 max-w-[180px]">
                            <p className="font-black text-gray-700 text-[11px] tracking-tight line-clamp-2 uppercase italic leading-tight">{enrollment.course?.title || 'Deleted Course'}</p>
                        </td>
                        <td className="px-4 py-4">
                           <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[8px] font-black uppercase tracking-tighter border ${catStyle.bg} ${catStyle.text}`}>
                              <span className={`w-1 h-1 rounded-full ${catStyle.dot}`} />
                              {enrollment.course?.category || '—'}
                           </span>
                        </td>
                        <td className="px-4 py-4">
                           <p className="text-[10px] font-black text-gray-500 uppercase italic truncate max-w-[90px]">{enrollment.course?.teacher?.name || '—'}</p>
                        </td>
                        <td className="px-4 py-4">
                            <span className="text-[10px] font-black text-gray-400 uppercase tracking-tighter whitespace-nowrap">
                              {enrollment.enrolledAt ? new Date(enrollment.enrolledAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }) : '—'}
                            </span>
                        </td>
                        <td className="px-4 py-4">
                           {enrollment.completed ? (
                             <span className="bg-green-50 text-green-600 border border-green-100 px-2 py-0.5 rounded-full text-[8px] font-black uppercase tracking-tighter">Done</span>
                           ) : (
                             <span className="bg-blue-50 text-blue-600 border border-blue-200 px-2 py-0.5 rounded-full text-[8px] font-black uppercase tracking-tighter">Live</span>
                           )}
                        </td>
                        <td className="px-4 py-4 text-center">
                          <button onClick={() => setToDelete(enrollment)} className="p-2 bg-red-50 text-red-500 hover:bg-red-500 hover:text-white rounded-lg transition-all border border-red-100">
                            <Trash2 size={14} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Card Layout (No Horizontal Scroll) */}
            <div className="flex flex-col gap-4 md:hidden">
              {filtered.map((enrollment, idx) => {
                const catStyle = getCategoryStyle(enrollment.course?.category);
                return (
                  <div key={enrollment._id} className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm relative overflow-hidden group">
                     <div className="absolute top-0 right-0 w-2 h-full bg-purple-600/10 group-hover:bg-purple-600 transition-colors" />
                     
                     <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center gap-3">
                           <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center font-black text-xl border border-purple-100">
                              {enrollment.student?.name?.charAt(0) || '?'}
                           </div>
                           <div>
                              <h4 className="font-black text-gray-900 uppercase italic">{enrollment.student?.name}</h4>
                              <p className="text-xs text-gray-400 font-medium">{enrollment.student?.email}</p>
                           </div>
                        </div>
                        <button onClick={() => setToDelete(enrollment)} className="p-3 bg-red-50 text-red-500 rounded-2xl border border-red-100 active:scale-95 transition-transform">
                           <Trash2 size={18} />
                        </button>
                     </div>

                     <div className="space-y-4 pt-4 border-t border-gray-50">
                        <div className="flex items-center justify-between">
                            <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Course Title</span>
                            <span className="text-xs font-black text-gray-800 text-right uppercase italic leading-tight max-w-[60%]">{enrollment.course?.title}</span>
                        </div>
                        <div className="flex items-center justify-between">
                            <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Category</span>
                            <span className={`px-2.5 py-1 rounded-full text-[9px] font-black border uppercase tracking-tighter ${catStyle.bg} ${catStyle.text}`}>
                               {enrollment.course?.category}
                            </span>
                        </div>
                        <div className="flex items-center justify-between">
                            <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Instructor</span>
                            <span className="text-[11px] font-black text-gray-600 uppercase italic">{enrollment.course?.teacher?.name || '—'}</span>
                        </div>
                        <div className="flex items-center justify-between">
                            <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Status</span>
                            {enrollment.completed ? (
                             <span className="bg-green-50 text-green-600 px-3 py-1 rounded-full text-[9px] font-black uppercase">Completed</span>
                            ) : (
                             <span className="bg-blue-50 text-blue-600 px-3 py-1 rounded-full text-[9px] font-black uppercase">In Progress</span>
                            )}
                        </div>
                     </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default EnrollmentControl;
