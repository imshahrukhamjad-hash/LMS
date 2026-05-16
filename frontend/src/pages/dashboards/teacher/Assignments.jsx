import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Plus, Check, FileText, ExternalLink, BookOpen, Clock, Users, ChevronDown } from 'lucide-react';
import { useSocket } from '../../../context/SocketContext';
import { motion, AnimatePresence } from 'framer-motion';
import CountdownTimer from '../../../components/CountdownTimer';

const Assignments = ({ user, activeCategory }) => {
  const [courses, setCourses] = useState([]);
  const [selectedCourse, setSelectedCourse] = useState('');
  const [assignments, setAssignments] = useState([]);
  const [enrolledStudents, setEnrolledStudents] = useState([]);
  const [loading, setLoading] = useState(false);
  const { socket } = useSocket();

  useEffect(() => {
    if (!socket) return;

    socket.on('assignment_submitted', () => {
      console.log('Real-time: New assignment submission received, refreshing...');
      fetchAssignments();
    });

    return () => {
      socket.off('assignment_submitted');
    };
  }, [socket, selectedCourse]);

  // New Assignment Form State
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    dueDate: '',
    maxMarks: 100
  });

  const [gradingAssignment, setGradingAssignment] = useState(null);
  const [gradeData, setGradeData] = useState({ marks: '', feedback: '' });

  useEffect(() => {
    fetchCourses();
  }, [activeCategory]);

  const fetchCourses = async () => {
    try {
      const res = await axios.get('/course/my-courses');
      const normalize = (str) => (str || '').toString().toUpperCase().replace(/[-\s]/g, '').trim();
      
      const filtered = activeCategory 
        ? res.data.filter(c => normalize(c.category) === normalize(activeCategory))
        : res.data;
        
      setCourses(filtered);
      if (filtered.length > 0) {
        setSelectedCourse(filtered[0]._id);
      } else {
        setSelectedCourse('');
        setAssignments([]);
        setEnrolledStudents([]);
      }
    } catch (err) {
      console.error('Error fetching courses:', err);
    }
  };

  useEffect(() => {
    if (selectedCourse) {
      fetchAssignments();
      fetchEnrolledStudents();
    }
  }, [selectedCourse]);

  const fetchEnrolledStudents = async () => {
    try {
      const res = await axios.get(`/enrollment/course/${selectedCourse}`);
      setEnrolledStudents(res.data.map(enr => enr.student));
    } catch (err) {
      console.error('Error fetching enrolled students:', err);
    }
  };

  const fetchAssignments = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`/assignment/course/${selectedCourse}`);
      setAssignments(res.data);
    } catch (err) {
      console.error('Error fetching assignments:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateAssignment = async (e) => {
    e.preventDefault();
    if (!selectedCourse) {
      return alert('Please select a valid course first. If no courses are available, create one in the "Upload Course" section.');
    }
    try {
      await axios.post('/assignment', {
        ...formData,
        courseId: selectedCourse
      });
      setShowForm(false);
      setFormData({ title: '', description: '', dueDate: '' });
      fetchAssignments();
      alert('Assignment created successfully');
    } catch (err) {
      alert('Error creating assignment: ' + (err.response?.data?.message || err.message));
    }
  };

  const handleGradeSubmit = async (e, assignmentId, studentId) => {
    e.preventDefault();
    try {
      await axios.post('/assignment/grade', {
        assignmentId,
        studentId,
        marks: gradeData.marks,
        feedback: gradeData.feedback
      });
      setGradingAssignment(null);
      setGradeData({ marks: '', feedback: '' });
      fetchAssignments();
      alert('Grade submitted');
    } catch (err) {
      alert('Error submitting grade: ' + (err.response?.data?.message || err.message));
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="text-4xl font-black italic uppercase tracking-tighter text-gray-900 leading-none">Manage Assignments</h2>
          <p className="text-gray-500 text-sm mt-2 font-bold uppercase tracking-widest flex items-center gap-2">
            <span className="w-2 h-2 bg-purple-500 rounded-full animate-pulse"></span>
            Curriculum Control • {activeCategory || 'All Categories'}
          </p>
        </div>
        <button
          onClick={() => {
            if (courses.length === 0) {
              alert('You must have at least one course in this category to create an assignment. Please upload a course first.');
              return;
            }
            setShowForm(!showForm);
          }}
          className={`flex items-center gap-3 text-white px-8 py-4 rounded-2xl font-black uppercase tracking-widest transition-all hover:scale-105 shadow-xl shadow-gray-200 active:scale-95 group ${courses.length === 0 ? 'bg-gray-400 cursor-not-allowed' : 'bg-[#1c1d1f] hover:bg-black'}`}
        >
          {showForm ? 'Close Form' : (
            <>
              <Plus size={20} className="group-hover:rotate-90 transition-transform duration-300" />
              <span>Create Task</span>
            </>
          )}
        </button>
      </div>

      {/* Course Selector & Context */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 bg-white p-6 rounded-[2rem] border border-gray-100 shadow-sm flex items-center gap-6">
           <div className="w-16 h-16 bg-purple-50 rounded-2xl flex items-center justify-center text-purple-600 shrink-0">
              <BookOpen size={30} />
           </div>
           <div className="flex-1">
              <label className="block text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-1.5 ml-1">Target Course</label>
              <select
                value={selectedCourse}
                onChange={(e) => setSelectedCourse(e.target.value)}
                className="w-full bg-transparent border-none focus:ring-0 font-black text-2xl p-0 text-gray-900 appearance-none cursor-pointer uppercase italic tracking-tighter leading-none pr-10"
              >
                {courses.length === 0 && <option value="">No courses available</option>}
                {courses.map(c => (
                  <option key={c._id} value={c._id} className="normal-case not-italic tracking-normal text-base">{c.title}</option>
                ))}
              </select>
              <ChevronDown size={24} className="absolute right-0 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none group-hover:text-purple-600 transition-colors" />
           </div>
        </div>

        <div className="bg-gradient-to-br from-purple-600 to-indigo-700 p-6 rounded-[2rem] text-white shadow-xl shadow-purple-100 flex flex-col justify-center">
           <p className="text-[10px] font-black uppercase tracking-[0.2em] opacity-70 mb-1">Total Assignments</p>
           <p className="text-4xl font-black italic uppercase leading-none">{assignments.length}</p>
        </div>
      </div>

      {/* Create Form */}
      <AnimatePresence>
        {showForm && (
          <motion.div 
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="bg-white rounded-[2rem] shadow-xl border border-purple-100 overflow-hidden"
          >
            <div className="p-8 space-y-6">
              <h3 className="text-2xl font-black italic uppercase tracking-tight text-purple-900">New Assignment Details</h3>
              <form onSubmit={handleCreateAssignment} className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="md:col-span-2">
                  <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Assignment Title</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., Weekly Math Challenge #1"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    className="w-full px-6 py-4 bg-gray-50 border-none rounded-2xl focus:outline-none focus:ring-2 focus:ring-purple-500 font-bold text-gray-800"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Submission Deadline</label>
                  <input
                    type="datetime-local"
                    required
                    value={formData.dueDate}
                    onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                    className="w-full px-6 py-4 bg-gray-50 border-none rounded-2xl focus:outline-none focus:ring-2 focus:ring-purple-500 font-bold text-gray-800"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Max Score / Total Marks</label>
                  <input
                    type="number"
                    required
                    min="1"
                    placeholder="e.g. 100"
                    value={formData.maxMarks}
                    onChange={(e) => setFormData({ ...formData, maxMarks: e.target.value })}
                    className="w-full px-6 py-4 bg-gray-50 border-none rounded-2xl focus:outline-none focus:ring-2 focus:ring-purple-500 font-bold text-gray-800"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Instructions & Resources</label>
                  <textarea
                    required
                    rows="4"
                    placeholder="Provide clear steps for students to follow..."
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="w-full px-6 py-4 bg-gray-50 border-none rounded-2xl focus:outline-none focus:ring-2 focus:ring-purple-500 font-bold text-gray-800 resize-none"
                  />
                </div>
                <div className="md:col-span-2 flex gap-3 pt-4">
                  <button type="submit" className="bg-purple-600 text-white px-10 py-4 rounded-2xl font-black uppercase tracking-widest hover:bg-purple-700 shadow-lg shadow-purple-100 transition-all">Publish Assignment</button>
                  <button type="button" onClick={() => setShowForm(false)} className="bg-gray-100 text-gray-500 px-8 py-4 rounded-2xl font-black uppercase tracking-widest hover:bg-gray-200">Cancel</button>
                </div>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Assignments List */}
      <div className="space-y-6">
        {loading ? (
          <div className="p-20 text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto mb-4"></div>
            <p className="text-gray-400 font-bold uppercase tracking-widest text-xs">Retrieving Submissions...</p>
          </div>
        ) : assignments.length === 0 ? (
          <div className="bg-white p-20 rounded-[2rem] border-2 border-dashed border-gray-100 text-center">
             <div className="w-20 h-20 bg-gray-50 rounded-3xl flex items-center justify-center text-gray-200 mx-auto mb-6">
                <FileText size={40} />
             </div>
             <p className="text-gray-400 font-black uppercase tracking-widest text-sm">No Assignments Found</p>
             <p className="text-gray-300 text-xs mt-1">Start by adding a task to your curriculum</p>
          </div>
        ) : (
          assignments.map((assignment) => (
            <div key={assignment._id} className="bg-white rounded-[2.5rem] shadow-sm border border-gray-100 overflow-hidden hover:shadow-xl transition-all duration-500 group">
              <div className="p-8 bg-gray-50/50 border-b border-gray-100 flex flex-col md:flex-row justify-between items-start gap-6">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                     <h3 className="text-2xl font-black italic uppercase tracking-tighter text-gray-900 group-hover:text-purple-600 transition-colors">{assignment.title}</h3>
                     <span className="bg-purple-100 text-purple-700 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border border-purple-200">
                        {assignment.submissions?.length || 0} Responses
                     </span>
                  </div>
                  <p className="text-gray-500 text-sm font-medium line-clamp-2 max-w-2xl">{assignment.description}</p>
                  <div className="flex items-center gap-4 mt-6">
                     <div className="flex items-center gap-2 text-red-500 bg-red-50 px-3 py-1.5 rounded-xl border border-red-100 italic transition-all">
                        <CountdownTimer deadline={assignment.dueDate} />
                     </div>
                  </div>
                </div>
              </div>

              {/* Submissions List */}
              <div className="p-8">
                <h4 className="flex items-center gap-3 text-xs font-black text-gray-400 uppercase tracking-[0.25em] mb-6">
                   <Users size={16} className="text-purple-500" /> Submission Tracking
                </h4>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Show Students who submitted */}
                  {assignment.submissions?.map((sub) => (
                    <div key={sub.student?._id || sub.student} className="p-5 bg-gray-50 rounded-3xl border border-gray-100 flex flex-col gap-4">
                      {/* ... existing submission UI ... */}
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                           <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center font-black text-purple-600 shadow-sm border border-purple-50">
                              {sub.student?.name?.charAt(0) || '?'}
                           </div>
                           <div>
                              <p className="font-bold text-gray-900 text-sm">{sub.student?.name || 'Student'}</p>
                              <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">{sub.student?.email || 'Student Record'}</p>
                           </div>
                        </div>
                        <div className="flex items-center gap-2">
                           {sub.fileUrl && (
                             <a 
                               href={sub.fileUrl} 
                               target="_blank" 
                               rel="noopener noreferrer" 
                               className="p-2 bg-white text-blue-600 hover:text-white hover:bg-blue-600 rounded-xl transition-all shadow-sm border border-blue-50"
                             >
                                <ExternalLink size={18} />
                             </a>
                           )}
                        </div>
                      </div>
                      
                      <div className="pt-2 border-t border-gray-200/60">
                        {sub.marks !== null ? (
                          <div className="flex items-center justify-between">
                             <div className="flex items-center gap-2 text-green-600 font-black uppercase text-[10px] tracking-widest">
                                <Check size={14} /> Graded
                             </div>
                             <div className="text-right">
                                <p className="text-xl font-black text-gray-900 leading-none">{sub.marks} <span className="text-[10px] font-bold text-gray-400 uppercase">/ {assignment.maxMarks || 100} MARKS</span></p>
                                <p className="text-[9px] text-gray-400 font-bold mt-1 max-w-[150px] truncate">"{sub.feedback}"</p>
                             </div>
                          </div>
                        ) : gradingAssignment === `${assignment._id}-${sub.student?._id || sub.student}` ? (
                          <form onSubmit={(e) => handleGradeSubmit(e, assignment._id, sub.student?._id || sub.student)} className="space-y-3">
                            <div className="flex gap-2">
                                <div className="relative">
                                  <input
                                    type="number"
                                    required
                                    placeholder="Score"
                                    value={gradeData.marks}
                                    onChange={(e) => setGradeData({ ...gradeData, marks: e.target.value })}
                                    className="w-24 px-4 py-2 text-xs border-none bg-white rounded-xl focus:ring-2 focus:ring-purple-500 font-bold"
                                  />
                                  <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[8px] font-bold text-gray-300">/ {assignment.maxMarks || 100}</span>
                                </div>
                                <input
                                type="text"
                                placeholder="Brief Feedback..."
                                value={gradeData.feedback}
                                onChange={(e) => setGradeData({ ...gradeData, feedback: e.target.value })}
                                className="flex-1 px-4 py-2 text-xs border-none bg-white rounded-xl focus:ring-2 focus:ring-purple-500 font-bold"
                              />
                            </div>
                            <div className="flex gap-2">
                              <button type="submit" className="flex-1 bg-purple-600 text-white py-2 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-purple-700 transition-colors">Submit Grade</button>
                              <button type="button" onClick={() => setGradingAssignment(null)} className="px-4 py-2 bg-gray-200 text-gray-500 rounded-xl text-[10px] font-black uppercase tracking-widest">Cancel</button>
                            </div>
                          </form>
                        ) : (
                          <button
                            onClick={() => setGradingAssignment(`${assignment._id}-${sub.student?._id || sub.student}`)}
                            className="w-full bg-[#1c1d1f] text-white py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-black transition-all shadow-sm"
                          >
                            Grade Submission
                          </button>
                        )}
                      </div>
                    </div>
                  ))}

                  {/* Show Students who MISSING */}
                  {enrolledStudents.filter(s => !assignment.submissions?.some(sub => (sub.student?._id || sub.student).toString() === s._id.toString())).map(student => {
                    const isOverdue = new Date(assignment.dueDate) < new Date();
                    return (
                      <div key={student._id} className={`p-5 rounded-3xl border flex flex-col gap-4 ${isOverdue ? 'bg-red-50 border-red-100' : 'bg-gray-50 border-gray-100 opacity-60'}`}>
                         <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                               <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-black ${isOverdue ? 'bg-red-200 text-red-700' : 'bg-white text-gray-400'} shadow-sm border`}>
                                  {student.name?.charAt(0) || '?'}
                               </div>
                               <div>
                                  <p className={`font-bold text-sm ${isOverdue ? 'text-red-900' : 'text-gray-500'}`}>{student.name || 'Student'}</p>
                                  <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">Pending Submission</p>
                               </div>
                            </div>
                            <div className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest ${isOverdue ? 'bg-red-600 text-white animate-pulse' : 'bg-gray-200 text-gray-500'}`}>
                               {isOverdue ? 'MISSING - OVERDUE' : 'NOT YET SUBMITTED'}
                            </div>
                         </div>
                      </div>
                    )
                  })}

                  {enrolledStudents.length === 0 && (
                    <div className="col-span-full bg-gray-50 rounded-2xl p-6 text-center italic text-gray-400 text-sm font-medium">No students are currently enrolled in this domain.</div>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default Assignments;
