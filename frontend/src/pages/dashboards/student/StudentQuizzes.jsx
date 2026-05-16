import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { BookOpen, CheckCircle, Clock, AlertCircle, ChevronRight, ArrowLeft, ChevronDown } from 'lucide-react';
import CountdownTimer from '../../../components/CountdownTimer';

const StudentQuizzes = ({ user }) => {
  const [enrollments, setEnrollments] = useState([]);
  const [selectedEnrollment, setSelectedEnrollment] = useState(null);
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [attemptingQuiz, setAttemptingQuiz] = useState(null);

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
      fetchQuizzes(selectedEnrollment.course._id);
    }
  }, [selectedEnrollment]);

  const fetchQuizzes = async (courseId) => {
    setLoading(true);
    try {
      const res = await axios.get(`/quiz/course/${courseId}`);
      setQuizzes(res.data);
    } catch (err) {
      console.error('Error fetching quizzes:', err);
    } finally {
      setLoading(false);
    }
  };

  const startQuiz = async (quizId) => {
    try {
      const res = await axios.get(`/quiz/${quizId}`);
      setAttemptingQuiz(res.data);
    } catch (err) {
      alert(err.response?.data?.message || 'Error starting quiz');
    }
  };

  if (attemptingQuiz) {
    return (
      <QuizAttempt 
        quiz={attemptingQuiz} 
        onCancel={() => setAttemptingQuiz(null)} 
        onFinish={() => {
          setAttemptingQuiz(null);
          if (selectedEnrollment) fetchQuizzes(selectedEnrollment.course._id);
        }}
      />
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h2 className="text-4xl font-black italic uppercase tracking-tighter text-gray-900 leading-none">Assessment hub</h2>
          <p className="text-gray-500 text-sm mt-3 font-bold uppercase tracking-widest flex items-center gap-2 px-1">
            <span className="w-2 h-2 bg-purple-500 rounded-full animate-pulse"></span>
            Performance Metrics & Evaluations
          </p>
        </div>
        
        {enrollments.length > 0 && (
          <div className="w-full md:w-80 bg-white p-4 rounded-2xl border border-gray-100 shadow-sm">
            <label className="block text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-2 ml-1">Knowledge Domain</label>
            <div className="relative group">
              <BookOpen size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-purple-500 group-hover:scale-110 transition-transform" />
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
        )}
      </div>

      {loading ? (
        <div className="p-20 text-center">
           <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto mb-4"></div>
           <p className="text-gray-400 font-bold uppercase tracking-widest text-xs">Accessing Examination Protocol...</p>
        </div>
      ) : quizzes.length === 0 ? (
        <div className="p-24 text-center flex flex-col items-center bg-white rounded-[3rem] border-2 border-dashed border-gray-50">
          <div className="w-20 h-20 bg-gray-50 rounded-[2rem] flex items-center justify-center text-gray-200 mb-6">
             <BookOpen size={40} />
          </div>
          <p className="text-gray-400 font-black uppercase tracking-widest text-sm">No Active Assessments</p>
          <p className="text-gray-300 text-xs mt-1">Your instructor will publish quizzes when the module concludes.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {quizzes.map(quiz => {
                    const mySubmission = quiz.mySubmission;
                    const isOverdue = quiz.dueDate && new Date(quiz.dueDate) < new Date();
                    return (
                      <div key={quiz._id} className="bg-white rounded-[2.5rem] border border-gray-100 shadow-sm overflow-hidden hover:shadow-xl transition-all duration-500 group relative">
                        <div className={`absolute top-0 left-0 w-2 h-full ${mySubmission ? 'bg-green-500' : isOverdue ? 'bg-red-500' : 'bg-purple-600'}`}></div>
                        <div className="p-8">
                          <div className="flex items-center gap-4 mb-6">
                            <div className="w-14 h-14 rounded-2xl bg-gray-50 flex items-center justify-center text-gray-400 group-hover:bg-purple-600 group-hover:text-white transition-all duration-500 shadow-sm border border-gray-100">
                              <BookOpen size={24} />
                            </div>
                            <div>
                              <h4 className="font-black text-gray-900 text-xl italic uppercase tracking-tighter group-hover:text-purple-600 transition-colors uppercase leading-tight">{quiz.title}</h4>
                              <div className="flex items-center gap-3 mt-1.5 font-black uppercase tracking-widest text-[10px]">
                                <span className="flex items-center gap-1.5 text-purple-600 bg-purple-50 px-2.5 py-1 rounded-full border border-purple-100">
                                  <CheckCircle size={10} /> {quiz.questions?.length || 0} PTS
                                </span>
                                {mySubmission ? (
                                  <span className="flex items-center gap-1.5 text-green-600 bg-green-50 px-2.5 py-1 rounded-full border border-green-100 uppercase tracking-[0.2em] font-black">
                                    Score: {mySubmission.score}/{mySubmission.totalMarks}
                                  </span>
                                ) : quiz.dueDate && (
                                  <div className="flex items-center gap-2 text-red-500 bg-red-50 px-3 py-1 rounded-full border border-red-100">
                                     <CountdownTimer deadline={quiz.dueDate} />
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>

                           <button
                             onClick={() => startQuiz(quiz._id)}
                             disabled={isOverdue && !mySubmission}
                             className={`w-full flex items-center justify-center gap-3 px-8 py-4 rounded-2xl font-black uppercase tracking-[0.15em] transition-all hover:scale-[1.02] shadow-xl shadow-gray-200 active:scale-95 group/btn ${
                               mySubmission ? 'bg-green-50 text-green-600 border border-green-100 hover:bg-purple-600 hover:text-white' : 
                               isOverdue ? 'bg-gray-100 text-gray-400 border border-gray-100 cursor-not-allowed grayscale' :
                               'bg-[#1c1d1f] text-white hover:bg-black group/btn opacity-100'
                             }`}
                           >
                             <span>{mySubmission ? 'Inspect Transcript' : isOverdue ? 'Deadline Reached' : 'Begin Challenge'}</span>
                             {!mySubmission && !isOverdue && <ChevronRight size={18} className="group-hover/btn:translate-x-1 transition-transform" />}
                             {mySubmission && <CheckCircle size={18} />}
                             {isOverdue && !mySubmission && <AlertCircle size={18} />}
                           </button>
                        </div>
                      </div>
                    );
                  })}
        </div>
      )}
    </div>
  );
};

const QuizAttempt = ({ quiz, onCancel, onFinish }) => {
  const [answers, setAnswers] = useState(quiz.myAnswers || new Array(quiz.questions.length).fill(-1));
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const isReview = !!quiz.alreadySubmitted;

  const handleOptionSelect = (qIdx, oIdx) => {
    if (result || isReview) return;
    const newAnswers = [...answers];
    newAnswers[qIdx] = oIdx;
    setAnswers(newAnswers);
  };

  const handleSubmit = async () => {
    if (answers.includes(-1)) {
      if (!window.confirm('Some fields remain unanswered. Execute final submission?')) return;
    }

    setSubmitting(true);
    try {
      const res = await axios.post(`/quiz/${quiz._id}/submit`, { answers });
      setResult(res.data);
    } catch (err) {
      alert(err.response?.data?.message || 'Error processing protocol');
    } finally {
      setSubmitting(false);
    }
  };

  if (result) {
    const percentage = result.totalMarks ? Math.round((result.score / result.totalMarks) * 100) : 0;
    return (
      <div className="max-w-2xl mx-auto py-12 animate-in zoom-in-95 duration-700">
        <div className="bg-white rounded-[3rem] shadow-2xl overflow-hidden border border-gray-100 text-center relative overflow-hidden">
          <div className={`p-16 ${percentage >= 50 ? 'bg-[#1c1d1f]' : 'bg-[#1c1d1f]'} text-white relative z-10`}>
            <div className={`w-24 h-24 rounded-[2rem] flex items-center justify-center mx-auto mb-8 shadow-2xl ${percentage >= 50 ? 'bg-purple-600 text-white' : 'bg-red-500 text-white'}`}>
               {percentage >= 50 ? <CheckCircle size={48} /> : <AlertCircle size={48} />}
            </div>
            <h3 className="text-4xl font-black italic uppercase tracking-tighter leading-none mb-3">Assessment Finalized</h3>
            <p className="text-gray-400 font-bold uppercase tracking-widest text-[10px]">Your performance has been benchmarked</p>
          </div>
          
          <div className="p-16 space-y-10 bg-white">
            <div className="grid grid-cols-2 gap-8">
               <div className="text-center p-8 bg-gray-50 rounded-[2.5rem]">
                 <p className="text-gray-400 text-[10px] font-black uppercase tracking-[0.25em] mb-2 font-bold">Raw Score</p>
                 <p className="text-5xl font-black text-gray-900 italic tracking-tighter leading-none">{result.score}<span className="text-xl text-gray-300 not-italic ml-1">/{result.totalMarks}</span></p>
               </div>
               <div className="text-center p-8 bg-gray-50 rounded-[2.5rem]">
                 <p className="text-gray-400 text-[10px] font-black uppercase tracking-[0.25em] mb-2 font-bold">Efficiency</p>
                 <p className={`text-5xl font-black italic tracking-tighter leading-none ${percentage >= 50 ? 'text-purple-600' : 'text-red-500'}`}>{percentage}%</p>
               </div>
            </div>

            <div className="bg-purple-50 rounded-3xl p-8 border border-purple-100">
               <p className="text-sm font-black italic tracking-tighter text-purple-900 uppercase">
                 {percentage >= 70 ? "Exceptional proficiency. Your academic trajectory is on target." : 
                  percentage >= 50 ? "Satisfactory performance. Continue consistent application." :
                  "Sub-optimal result. Immediate review of core concepts recommended."}
               </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-4">
              <button
                onClick={onFinish}
                className="flex-1 bg-gray-50 hover:bg-gray-100 text-gray-500 py-5 rounded-[1.5rem] font-black uppercase tracking-[0.2em] transition-all border border-gray-100 italic"
              >
                Back to Hub
              </button>
              <button
                onClick={() => {
                   window.location.reload(); 
                }}
                className="flex-[2] bg-purple-600 hover:bg-purple-700 text-white py-5 rounded-[1.5rem] font-black uppercase tracking-[0.2em] transition-all shadow-xl shadow-purple-100 active:scale-95"
              >
                Performance Transcript
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-32 animate-in fade-in slide-in-from-right-4 duration-700">
      <div className="flex items-center justify-between">
        <button 
          onClick={onCancel}
          className="flex items-center gap-3 text-gray-400 hover:text-purple-600 font-black uppercase tracking-[0.2em] transition-all text-[10px] group"
        >
          <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform" /> Exit Session
        </button>

        <div className="flex items-center gap-2">
           <div className={`w-2 h-2 rounded-full animate-pulse ${isReview ? 'bg-green-500' : 'bg-purple-500'}`}></div>
           <span className={`text-[10px] font-black uppercase tracking-widest ${isReview ? 'text-green-400' : 'text-purple-400'}`}>
             {isReview ? 'Post-Submission Evaluation Review' : 'Active Examination Mode'}
           </span>
        </div>
      </div>

      <div className="bg-white rounded-[3rem] border border-gray-100 shadow-sm p-10 overflow-hidden relative">
        <div className="absolute top-0 right-0 p-8 opacity-5">
           <BookOpen size={120} />
        </div>
        <h2 className="text-4xl font-black italic uppercase tracking-tighter text-gray-900 leading-none">{quiz.title}</h2>
        <p className="text-gray-500 mt-4 font-medium max-w-2xl leading-relaxed">{quiz.description || "Deploy focus and precision. Ensure all criteria are met before commitment."}</p>
        
        <div className="flex flex-wrap items-center gap-3 mt-8">
           <div className="flex items-center gap-2 bg-[#1c1d1f] text-white px-5 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest">
              <BookOpen size={14} className="text-purple-400" /> {quiz.questions.length} Modules
           </div>
           <div className="flex items-center gap-2 bg-purple-50 text-purple-600 px-5 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest border border-purple-100">
              <CheckCircle size={14} /> 1.0 WT per Entry
           </div>
        </div>
      </div>

      <div className="space-y-8">
        {quiz.questions.map((q, qIdx) => (
          <div key={qIdx} className="bg-white rounded-[2.5rem] border border-gray-100 shadow-sm p-10 overflow-hidden relative group hover:border-purple-200 transition-colors">
            <div className="absolute top-0 left-0 w-2 h-full bg-gray-50 group-hover:bg-purple-600 transition-colors"></div>
            <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.25em] mb-4">Module {String(qIdx + 1).padStart(2, '0')}</p>
            <h4 className="text-2xl font-black italic uppercase tracking-tighter text-gray-900 mb-10 leading-tight">{q.question}</h4>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {q.options.map((opt, oIdx) => (
                <button
                  key={oIdx}
                  onClick={() => handleOptionSelect(qIdx, oIdx)}
                  className={`p-6 rounded-2xl text-left border-2 transition-all font-black uppercase tracking-tight flex items-center justify-between group/opt ${
                    isReview 
                      ? oIdx === q.correctAnswer 
                        ? 'border-green-600 bg-green-50 text-green-900 shadow-lg shadow-green-50'
                        : answers[qIdx] === oIdx
                          ? 'border-red-600 bg-red-50 text-red-900 shadow-lg shadow-red-50'
                          : 'border-gray-50 bg-gray-50 text-gray-400'
                    : answers[qIdx] === oIdx 
                      ? 'border-purple-600 bg-purple-50 text-purple-900 shadow-lg shadow-purple-50' 
                      : 'border-gray-50 bg-gray-50 text-gray-500 hover:border-purple-200 hover:bg-white hover:text-gray-900'
                  }`}
                >
                  <span className="text-sm">{opt}</span>
                  <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all ${
                    isReview
                      ? oIdx === q.correctAnswer
                        ? 'border-green-600 bg-green-600 text-white'
                        : answers[qIdx] === oIdx
                          ? 'border-red-600 bg-red-600 text-white'
                          : 'border-gray-200'
                    : answers[qIdx] === oIdx 
                      ? 'border-purple-600 bg-purple-600 text-white' 
                      : 'border-gray-200 group-hover/opt:border-purple-400'
                  }`}>
                    {isReview 
                      ? oIdx === q.correctAnswer ? <CheckCircle size={12} /> : answers[qIdx] === oIdx ? <AlertCircle size={12} /> : null
                      : answers[qIdx] === oIdx && <div className="w-2 h-2 bg-white rounded-full"></div>
                    }
                  </div>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      {!isReview && (
        <div className="fixed bottom-0 left-0 right-0 p-8 bg-white/80 backdrop-blur-3xl border-t border-gray-100 z-50 shadow-[0_-20px_50px_rgba(0,0,0,0.05)]">
          <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-6">
              <div className="h-2 w-48 bg-gray-100 rounded-full overflow-hidden hidden md:block">
                 <div 
                   className="h-full bg-purple-600 transition-all duration-700" 
                   style={{ width: `${(answers.filter(a => a !== -1).length / quiz.questions.length) * 100}%` }}
                 ></div>
              </div>
              <div className="text-[10px] font-black uppercase tracking-widest">
                <span className="text-gray-400 mr-2">Progression:</span>
                <span className="text-purple-600 italic text-xl tracking-tighter">{answers.filter(a => a !== -1).length}<span className="text-gray-300 not-italic ml-1">/{quiz.questions.length}</span></span>
              </div>
            </div>
            <button
              onClick={handleSubmit}
              disabled={submitting}
              className="w-full sm:w-auto bg-[#1c1d1f] hover:bg-black disabled:bg-gray-200 text-white px-12 py-5 rounded-[1.5rem] font-black uppercase tracking-[0.2em] transition-all shadow-2xl hover:scale-[1.05] active:scale-95 disabled:hover:scale-100"
            >
              {submitting ? "Processing Entry..." : "Execute Commitment"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default StudentQuizzes;
