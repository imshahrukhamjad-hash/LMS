import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { FileText, Upload, CheckCircle, Clock, AlertCircle, ExternalLink, ChevronDown } from 'lucide-react';
import CountdownTimer from '../../../components/CountdownTimer';
import { useSocket } from '../../../context/SocketContext';

const StudentAssignments = ({ user }) => {
  const [enrollments, setEnrollments] = useState([]);
  const [selectedEnrollment, setSelectedEnrollment] = useState(null);
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submittingId, setSubmittingId] = useState(null);
  const [submissionUrl, setSubmissionUrl] = useState('');
  const { socket } = useSocket();

  useEffect(() => {
    if (!socket) return;

    socket.on('assignment_added', () => {
      console.log('Real-time: New assignment added, refreshing...');
      if (selectedEnrollment) fetchAssignments(selectedEnrollment.course._id);
    });

    socket.on('assignment_graded', () => {
      console.log('Real-time: Assignment graded, refreshing...');
      if (selectedEnrollment) fetchAssignments(selectedEnrollment.course._id);
    });

    return () => {
      socket.off('assignment_added');
      socket.off('assignment_graded');
    };
  }, [socket, selectedEnrollment]);

  useEffect(() => {
    fetchEnrollments();
  }, []);

  const fetchEnrollments = async () => {
    try {
      const res = await axios.get('/enrollment/my');
      const validEnrollments = res.data.filter(enr => enr.course);
      setEnrollments(validEnrollments);
      if (validEnrollments.length > 0) {
        setSelectedEnrollment(validEnrollments[0]);
      }
    } catch (err) {
      console.error('Error fetching enrollments:', err);
    }
  };

  useEffect(() => {
    if (selectedEnrollment) {
      fetchAssignments(selectedEnrollment.course._id);
    }
  }, [selectedEnrollment]);

  const fetchAssignments = async (courseId) => {
    setLoading(true);
    try {
      const res = await axios.get(`/assignment/course/${courseId}`);
      setAssignments(res.data);
    } catch (err) {
      console.error('Error fetching assignments:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e, assignmentId) => {
    e.preventDefault();
    if (!submissionUrl) return alert('Please provide a file URL or description');
    
    try {
      await axios.post('/assignment/submit', {
        assignmentId,
        fileUrl: submissionUrl
      });
      alert('Assignment submitted successfully!');
      setSubmittingId(null);
      setSubmissionUrl('');
      fetchAssignments(selectedEnrollment.course._id);
    } catch (err) {
      alert(err.response?.data?.message || 'Error submitting assignment');
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h2 className="text-4xl font-black italic uppercase tracking-tighter text-gray-900 leading-none">Curriculum Tasks</h2>
          <p className="text-gray-500 text-sm mt-3 font-bold uppercase tracking-widest flex items-center gap-2 px-1">
            <span className="w-2 h-2 bg-purple-500 rounded-full animate-pulse"></span>
            Assignments & Faculty Feedback
          </p>
        </div>
        
        {enrollments.length > 0 && (
          <div className="flex items-center gap-3">
            <button
              onClick={() => selectedEnrollment && fetchAssignments(selectedEnrollment.course._id)}
              disabled={loading || !selectedEnrollment}
              className="bg-white border border-gray-100 text-gray-400 p-4 rounded-2xl hover:text-purple-600 transition-all hover:shadow-lg"
              title="Refresh Assignments"
            >
               <Clock size={20} className={loading ? 'animate-spin' : ''} />
            </button>
            <div className="w-full md:w-80 bg-white p-4 rounded-2xl border border-gray-100 shadow-sm">
              <label className="block text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-2 ml-1">Academic Context</label>
              <div className="relative group">
                <FileText size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-purple-500 group-hover:scale-110 transition-transform" />
                <select
                  value={selectedEnrollment?.course?._id || ''}
                  onChange={(e) => setSelectedEnrollment(enrollments.find(enr => enr.course._id === e.target.value))}
                  className="w-full pl-10 pr-10 py-2 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-purple-500 font-bold text-gray-800 appearance-none cursor-pointer"
                >
                  {enrollments.filter(enr => enr.course).map(enr => (
                    <option key={enr._id} value={enr.course._id}>{enr.course.title} ({enr.course.category}) - By {enr.course.teacher?.name || 'Instructor'}</option>
                  ))}
                </select>
                <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 group-hover:text-purple-600 pointer-events-none transition-all" />
              </div>
            </div>
          </div>
        )}
      </div>

      {loading ? (
        <div className="p-20 text-center">
           <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto mb-4"></div>
           <p className="text-gray-400 font-bold uppercase tracking-widest text-xs">Accessing Assignment Vault...</p>
        </div>
      ) : assignments.length === 0 ? (
        <div className="p-24 text-center flex flex-col items-center bg-white rounded-[3rem] border-2 border-dashed border-gray-50">
          <div className="w-20 h-20 bg-gray-50 rounded-[2rem] flex items-center justify-center text-gray-200 mb-6">
             <FileText size={40} />
          </div>
          <p className="text-gray-400 font-black uppercase tracking-widest text-sm">No Active Assignments</p>
          <p className="text-gray-300 text-xs mt-1">Check back later for new tasks from your instructor.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6">
          {assignments.map(assignment => {
            const mySubmission = assignment.submissions?.find(s => (s.student._id || s.student).toString() === (user.id || user._id).toString());
            const isOverdue = new Date(assignment.dueDate) < new Date() && !mySubmission;

            return (
              <div key={assignment._id} className="bg-white rounded-[2.5rem] border border-gray-100 shadow-sm overflow-hidden hover:shadow-xl transition-all duration-500 group">
                <div className="p-8 flex flex-col md:flex-row justify-between gap-8">
                  <div className="flex-1">
                    <div className="flex items-center gap-4 mb-3">
                       <h4 className="font-black text-gray-900 text-2xl italic uppercase tracking-tighter group-hover:text-purple-600 transition-colors">{assignment.title}</h4>
                       {mySubmission ? (
                         <div className="flex items-center gap-2 text-green-600 bg-green-50 px-3 py-1 rounded-full border border-green-100">
                            <CheckCircle size={12} />
                            <span className="text-[10px] font-black uppercase tracking-[0.2em]">RECORDED</span>
                         </div>
                       ) : isOverdue ? (
                         <div className="flex items-center gap-2 text-red-600 bg-red-50 px-3 py-1 rounded-full border border-red-100">
                            <AlertCircle size={12} />
                            <span className="text-[10px] font-black uppercase tracking-[0.2em]">OVERDUE</span>
                         </div>
                       ) : (
                         <div className="flex items-center gap-2 text-blue-600 bg-blue-50 px-3 py-1 rounded-full border border-blue-100">
                            <Clock size={12} />
                            <span className="text-[10px] font-black uppercase tracking-[0.2em]">EXPECTED</span>
                         </div>
                       )}
                    </div>
                    <p className="text-gray-500 font-medium leading-relaxed max-w-2xl">{assignment.description}</p>
                    <div className="flex items-center gap-2 mt-6 text-red-500 bg-red-50 w-fit px-4 py-1.5 rounded-xl border border-red-100 italic transition-all">
                       <CountdownTimer deadline={assignment.dueDate} />
                    </div>
                  </div>

                  <div className="flex flex-col justify-center items-end min-w-[240px]">
                    {mySubmission ? (
                      <div className="w-full">
                        <div className="bg-[#1c1d1f] rounded-3xl p-6 text-white shadow-xl shadow-gray-200">
                          <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.25em] mb-3">Feedback Report</p>
                          {mySubmission.marks !== null ? (
                            <div className="space-y-3">
                               <div className="flex items-center justify-between">
                                  <p className="text-3xl font-black italic tracking-tighter text-purple-400">{mySubmission.marks} <span className="text-sm text-gray-500 not-italic">/ {assignment.maxMarks || 100}</span></p>
                                  <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">Score Awarded</span>
                               </div>
                               <p className="text-xs text-gray-300 font-medium leading-relaxed italic border-t border-white/10 pt-3">"{mySubmission.feedback || 'Exceptional work, keep up the momentum.'}"</p>
                            </div>
                          ) : (
                            <div className="flex flex-col items-center gap-2 py-4">
                               <div className="w-2 h-2 bg-blue-500 rounded-full animate-ping"></div>
                               <p className="text-xs font-black uppercase tracking-[0.2em] text-blue-400">Under Review</p>
                            </div>
                          )}
                        </div>
                      </div>
                    ) : (
                      <button
                        onClick={() => setSubmittingId(submittingId === assignment._id ? null : assignment._id)}
                        disabled={isOverdue}
                        className={`w-full md:w-auto px-10 py-5 rounded-2xl font-black uppercase tracking-widest transition-all shadow-xl shadow-gray-200 active:scale-95 group/btn ${
                          isOverdue ? 'bg-gray-100 text-gray-400 cursor-not-allowed grayscale border border-gray-200' :
                          'bg-[#1c1d1f] text-white hover:bg-black hover:scale-105'
                        }`}
                      >
                        {isOverdue ? 'Deadline Reached' : submittingId === assignment._id ? 'Discard Submission' : (
                          <div className="flex items-center gap-3">
                             <Upload size={18} className="group-hover/btn:-translate-y-1 transition-transform" />
                             <span>Upload Task</span>
                          </div>
                        )}
                      </button>
                    )}
                  </div>
                </div>

                {submittingId === assignment._id && !isOverdue && (
                  <div className="px-8 pb-8 pt-0 animate-in slide-in-from-top-4 duration-500">
                    <form onSubmit={(e) => handleSubmit(e, assignment._id)} className="bg-purple-50 rounded-[2rem] p-8 border border-purple-100 shadow-inner">
                      <div className="space-y-4">
                        <label className="block text-[10px] font-black text-purple-400 uppercase tracking-[0.2em] mb-2 ml-1">Asset URL (Google Drive / Dropbox / OneDrive)</label>
                        <div className="flex flex-col sm:flex-row gap-3">
                          <input
                            type="url"
                            required
                            placeholder="https://drive.google.com/your-submission-link"
                            value={submissionUrl}
                            onChange={(e) => setSubmissionUrl(e.target.value)}
                            className="flex-1 px-6 py-4 bg-white border-none rounded-2xl focus:ring-2 focus:ring-purple-500 font-bold text-gray-800 shadow-sm"
                          />
                          <button type="submit" className="bg-purple-600 text-white px-8 py-4 rounded-2xl font-black uppercase tracking-widest hover:bg-purple-700 shadow-lg shadow-purple-100 transition-all active:scale-95">Commit Upload</button>
                        </div>
                        <div className="flex items-center gap-2 mt-4 ml-1">
                           <AlertCircle size={14} className="text-purple-400" />
                           <p className="text-[10px] text-purple-400 font-bold uppercase tracking-widest">Ensure your link has 'anyone with link' permissions</p>
                        </div>
                      </div>
                    </form>
                  </div>
                )}

                {mySubmission && mySubmission.fileUrl && (
                   <div className="px-8 py-5 bg-gray-50 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                         <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center text-purple-600 shadow-sm border border-purple-50">
                            <FileText size={16} />
                         </div>
                         <span className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">Verified Submission File</span>
                      </div>
                      <a href={mySubmission.fileUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-[10px] font-black text-purple-600 hover:text-purple-800 uppercase tracking-[0.2em] transition-colors">
                        Inspect Asset <ExternalLink size={14} />
                      </a>
                   </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default StudentAssignments;
