import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Plus, Trash2, ChevronDown, ChevronUp, Users, CheckCircle, Clock, BookOpen, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import CountdownTimer from '../../../components/CountdownTimer';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const emptyQuestion = () => ({ question: '', options: ['', '', '', ''], correctAnswer: 0, marks: 1 });

const Quizzes = ({ user, activeCategory }) => {
  const [courses, setCourses] = useState([]);
  const [selectedCourse, setSelectedCourse] = useState('');
  const [quizzes, setQuizzes] = useState([]);
  const [enrolledStudents, setEnrolledStudents] = useState([]);
  const [loadingQuizzes, setLoadingQuizzes] = useState(false);
  const [creating, setCreating] = useState(false);
  const [expandedQuiz, setExpandedQuiz] = useState(null);

  const [form, setForm] = useState({
    title: '',
    description: '',
    dueDate: '',
    questions: [emptyQuestion()]
  });

  useEffect(() => { fetchCourses(); }, [activeCategory]);
  useEffect(() => { if (selectedCourse) fetchQuizzes(); }, [selectedCourse]);

  const fetchCourses = async () => {
    try {
      const res = await axios.get('/course/my-courses');
      const normalize = (str) => (str || '').toString().toUpperCase().replace(/[-\s]/g, '').trim();
      
      const filtered = activeCategory 
        ? res.data.filter(c => normalize(c.category) === normalize(activeCategory))
        : res.data;
        
      setCourses(filtered);
      if (filtered.length > 0) setSelectedCourse(filtered[0]._id);
      else {
        setSelectedCourse('');
        setQuizzes([]);
        setEnrolledStudents([]);
      }
    } catch (err) { console.error(err); }
  };

  const fetchEnrolledStudents = async () => {
    try {
      const res = await axios.get(`/enrollment/course/${selectedCourse}`);
      setEnrolledStudents(res.data.map(enr => enr.student));
    } catch (err) {
      console.error('Error fetching enrolled students:', err);
    }
  };

  useEffect(() => {
    if (selectedCourse) {
        fetchQuizzes();
        fetchEnrolledStudents();
    }
  }, [selectedCourse]);

  const fetchQuizzes = async () => {
    setLoadingQuizzes(true);
    try {
      const res = await axios.get(`/quiz/course/${selectedCourse}`);
      setQuizzes(res.data);
    } catch (err) { console.error(err); }
    finally { setLoadingQuizzes(false); }
  };

  const handleQuestionChange = (qi, field, value) => {
    const qs = [...form.questions];
    qs[qi] = { ...qs[qi], [field]: value };
    setForm({ ...form, questions: qs });
  };

  const handleOptionChange = (qi, oi, value) => {
    const qs = [...form.questions];
    const opts = [...qs[qi].options];
    opts[oi] = value;
    qs[qi] = { ...qs[qi], options: opts };
    setForm({ ...form, questions: qs });
  };

  const addQuestion = () => setForm({ ...form, questions: [...form.questions, emptyQuestion()] });
  const removeQuestion = (i) => setForm({ ...form, questions: form.questions.filter((_, qi) => qi !== i) });

  const handleSubmitQuiz = async (e) => {
    e.preventDefault();
    if (!selectedCourse) {
      return alert('Please select a valid course first.');
    }
    try {
      await axios.post('/quiz', {
        ...form, // Changed from quizData to form to match existing state variable
        courseId: selectedCourse
      });
      setCreating(false);
      setForm({ title: '', description: '', dueDate: '', questions: [emptyQuestion()] }); // Changed from setQuizData to setForm and added description
      fetchQuizzes();
      alert('Quiz published successfully');
    } catch (err) {
      alert('Error publishing quiz: ' + (err.response?.data?.message || err.message));
    }
  };

  const handleDelete = async (quizId) => {
    if (!window.confirm('Are you sure you want to delete this quiz?')) return;
    try {
      await axios.delete(`/quiz/${quizId}`);
      fetchQuizzes();
    } catch (err) { alert('Error deleting quiz'); }
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="text-4xl font-black italic uppercase tracking-tighter text-gray-900 leading-none">Assessment Lab</h2>
          <p className="text-gray-500 text-sm mt-2 font-bold uppercase tracking-widest flex items-center gap-2">
            <span className="w-2 h-2 bg-purple-500 rounded-full animate-pulse"></span>
            Quizzes & Results • {activeCategory || 'All Categories'}
          </p>
        </div>
        <button
          onClick={() => {
            if (courses.length === 0) {
              alert('You must have at least one course in this category to create a quiz.');
              return;
            }
            setCreating(c => !c);
          }}
          className={`flex items-center gap-3 text-white px-8 py-4 rounded-2xl font-black uppercase tracking-widest transition-all hover:scale-105 shadow-xl shadow-gray-200 active:scale-95 group ${courses.length === 0 ? 'bg-gray-400 cursor-not-allowed' : 'bg-[#1c1d1f] hover:bg-black'}`}
        >
          {creating ? 'Discard Draft' : (
            <>
              <Plus size={20} className="group-hover:rotate-90 transition-transform duration-300" />
              <span>New Assessment</span>
            </>
          )}
        </button>
      </div>

      {/* Context Bar */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 bg-white p-6 rounded-[2rem] border border-gray-100 shadow-sm flex items-center gap-6">
           <div className="w-16 h-16 bg-purple-50 rounded-2xl flex items-center justify-center text-purple-600 shrink-0">
              <BookOpen size={30} />
           </div>
           <div className="flex-1">
              <label className="block text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-1.5 ml-1">Target Course</label>
              <select
                value={selectedCourse}
                onChange={e => setSelectedCourse(e.target.value)}
                className="w-full bg-transparent border-none focus:ring-0 font-black text-2xl p-0 text-gray-900 appearance-none cursor-pointer uppercase italic tracking-tighter leading-none pr-10"
              >
                {courses.length === 0 && <option value="">No courses available</option>}
                {courses.map(c => <option key={c._id} value={c._id} className="normal-case not-italic tracking-normal text-base">{c.title}</option>)}
              </select>
              <ChevronDown size={24} className="absolute right-0 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none group-hover:text-purple-600 transition-colors" />
           </div>
        </div>

        <div className="bg-gradient-to-br from-indigo-600 to-purple-700 p-6 rounded-[2rem] text-white shadow-xl shadow-purple-100 flex flex-col justify-center">
           <p className="text-[10px] font-black uppercase tracking-[0.2em] opacity-70 mb-1">Active Quizzes</p>
           <p className="text-4xl font-black italic uppercase leading-none">{quizzes.length}</p>
        </div>
      </div>

      {/* Create Quiz Form */}
      {creating && (
        <form onSubmit={handleSubmitQuiz} className="bg-white rounded-[2.5rem] border border-purple-100 shadow-2xl p-8 space-y-8 animate-in zoom-in-95 duration-500">
          <div className="flex items-center gap-4">
             <div className="w-12 h-12 bg-purple-600 rounded-2xl flex items-center justify-center text-white shadow-lg">
                <Plus size={24} />
             </div>
             <h3 className="text-2xl font-black italic uppercase tracking-tight text-purple-900">Configure New Assessment</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Quiz Title *</label>
              <input required value={form.title} onChange={e => setForm({ ...form, title: e.target.value })}
                className="w-full px-6 py-4 bg-gray-50 border-none rounded-2xl focus:outline-none focus:ring-2 focus:ring-purple-500 font-bold text-gray-800"
                placeholder="e.g. Mid-Term Proficiency Test" />
            </div>
            <div>
              <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Deadline Date & Time</label>
              <input type="datetime-local" value={form.dueDate} onChange={e => setForm({ ...form, dueDate: e.target.value })}
                className="w-full px-6 py-4 bg-gray-50 border-none rounded-2xl focus:outline-none focus:ring-2 focus:ring-purple-500 font-bold text-gray-800" />
            </div>
          </div>
          <div>
            <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Instructions for Students</label>
            <textarea rows={2} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })}
              className="w-full px-6 py-4 bg-gray-50 border-none rounded-2xl focus:outline-none focus:ring-2 focus:ring-purple-500 font-bold text-gray-800 resize-none"
              placeholder="e.g. Read each question carefully before submitting." />
          </div>

          {/* Question Builder */}
          <div className="space-y-6">
            <div className="flex items-center justify-between border-b border-gray-100 pb-4">
              <h4 className="text-xs font-black text-gray-400 uppercase tracking-[0.25em]">Question Builder</h4>
              <button type="button" onClick={addQuestion}
                className="text-xs font-black text-purple-600 hover:text-purple-800 flex items-center gap-2 bg-purple-50 px-4 py-2 rounded-xl transition-all">
                <Plus size={16} /> Add Another
              </button>
            </div>

            {form.questions.map((q, qi) => (
              <div key={qi} className="relative border-l-4 border-purple-500 bg-gray-50/50 rounded-r-[2rem] p-6 space-y-4 shadow-sm">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-[10px] font-black text-purple-400 uppercase tracking-widest bg-white px-3 py-1 rounded-full border border-purple-50"># {qi + 1} Question</span>
                    <div className="flex items-center gap-2 bg-white px-3 py-1 rounded-full border border-gray-100">
                        <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Points:</span>
                        <input 
                            type="number" 
                            min="1" 
                            value={q.marks} 
                            onChange={e => handleQuestionChange(qi, 'marks', parseInt(e.target.value) || 1)}
                            className="w-12 bg-transparent border-none p-0 text-[10px] font-black text-purple-600 focus:ring-0"
                        />
                    </div>
                  </div>
                  {form.questions.length > 1 && (
                    <button type="button" onClick={() => removeQuestion(qi)} className="text-red-300 hover:text-red-500 p-1">
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>
                <input required value={q.question} onChange={e => handleQuestionChange(qi, 'question', e.target.value)}
                  className="w-full px-5 py-3 border-none bg-white rounded-xl focus:ring-2 focus:ring-purple-500 font-bold text-gray-800"
                  placeholder="Enter the challenge text..." />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {q.options.map((opt, oi) => (
                    <div key={oi} className={`flex items-center gap-3 p-2 rounded-2xl transition-all ${q.correctAnswer === oi ? 'bg-green-50' : 'bg-white'}`}>
                      <input type="radio" name={`correct-${qi}`} checked={q.correctAnswer === oi}
                        onChange={() => handleQuestionChange(qi, 'correctAnswer', oi)}
                        className="w-5 h-5 accent-green-600 cursor-pointer" title="Correct Answer" />
                      <input value={opt} onChange={e => handleOptionChange(qi, oi, e.target.value)}
                        className={`flex-1 px-4 py-2 border-none rounded-xl text-sm focus:outline-none font-bold ${q.correctAnswer === oi ? 'bg-green-100/50 text-green-900 placeholder-green-400' : 'bg-gray-50 text-gray-600'}`}
                        placeholder={`Option ${oi + 1}`} />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <button type="submit"
            className="w-full bg-purple-600 hover:bg-purple-700 text-white py-5 rounded-[1.5rem] font-black uppercase tracking-[0.2em] shadow-xl shadow-purple-100 transition-all hover:scale-[1.02] active:scale-95">
            Publish Assessment
          </button>
        </form>
      )}

      {/* Quiz List */}
      <div className="grid grid-cols-1 gap-6">
        {loadingQuizzes ? (
          <div className="p-20 text-center">
             <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto mb-4"></div>
             <p className="text-gray-400 font-bold uppercase tracking-widest text-xs">Accessing Question Bank...</p>
          </div>
        ) : quizzes.length === 0 ? (
          <div className="bg-white p-20 rounded-[2.5rem] border-2 border-dashed border-gray-100 text-center">
            <BookOpen size={60} className="mx-auto text-gray-100 mb-6" />
            <p className="text-gray-400 font-black uppercase tracking-widest text-sm text-center">No Assessments Published</p>
            <p className="text-gray-300 text-xs mt-1 text-center font-bold">Launch your first quiz using the button above</p>
          </div>
        ) : (
          quizzes.map(quiz => (
            <div key={quiz._id} className="bg-white rounded-[2.5rem] border border-gray-100 shadow-sm overflow-hidden hover:shadow-xl transition-all duration-500 group">
              <div className="p-8 flex flex-col md:flex-row items-center justify-between gap-6">
                <div className="flex items-center gap-6">
                   <div className="w-16 h-16 bg-gray-50 rounded-2xl flex items-center justify-center text-gray-400 group-hover:bg-purple-600 group-hover:text-white transition-all duration-500 shadow-sm">
                      <BookOpen size={28} />
                   </div>
                   <div>
                      <h4 className="text-2xl font-black italic uppercase tracking-tighter text-gray-900">{quiz.title}</h4>
                      <div className="flex items-center gap-4 mt-2">
                        <span className="flex items-center gap-1.5 text-[10px] font-black text-purple-600 bg-purple-50 px-3 py-1 rounded-full tracking-widest border border-purple-100 uppercase">
                          <CheckCircle size={10} /> {quiz.questions?.reduce((sum, q) => sum + (q.marks || 1), 0)} Points
                        </span>
                        {quiz.dueDate && (
                          <div className="flex items-center gap-2 text-red-500 bg-red-50 px-3 py-1 rounded-full border border-red-100 italic transition-all">
                             <CountdownTimer deadline={quiz.dueDate} />
                          </div>
                        )}
                      </div>
                   </div>
                </div>
                <div className="flex items-center gap-3">
                  <button onClick={() => setExpandedQuiz(expandedQuiz === quiz._id ? null : quiz._id)}
                    className="flex items-center gap-2 px-8 py-4 text-xs font-black uppercase tracking-widest text-white bg-[#1c1d1f] rounded-2xl hover:bg-black transition-all shadow-lg hover:-translate-y-0.5">
                    <Users size={18} /> {expandedQuiz === quiz._id ? 'Hide Scores' : 'View Scores'}
                    {expandedQuiz === quiz._id ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                  </button>
                </div>
              </div>

              {expandedQuiz === quiz._id && (
                <div className="animate-in slide-in-from-top duration-500">
                  <QuizResults quizId={quiz._id} enrolledStudents={enrolledStudents} dueDate={quiz.dueDate} />
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};

// Refactored Sub-component: load and show quiz results
const QuizResults = ({ quizId, enrolledStudents, dueDate }) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [inspectingSub, setInspectingSub] = useState(null);

  useEffect(() => {
    axios.get(`/quiz/${quizId}/results`)
      .then(r => setData(r.data))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [quizId]);

  if (loading) return (
    <div className="px-8 pb-8 pt-4">
       <div className="animate-pulse flex space-x-4">
          <div className="flex-1 space-y-4 py-1">
             <div className="h-4 bg-gray-100 rounded-full w-3/4"></div>
             <div className="h-4 bg-gray-100 rounded-full"></div>
          </div>
       </div>
    </div>
  );

  if (!data) return <div className="px-8 pb-8 pt-4 text-sm font-bold text-red-400 uppercase tracking-widest">Could not sync result data.</div>;

  return (
    <div className="border-t border-gray-100 px-8 pb-8 bg-gray-50/30">
      <div className="flex items-center justify-between py-6">
        <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.25em]">
           Activity Report • {data.submissions?.length || 0} Submissions / {enrolledStudents.length} Students
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Submitted */}
        {data.submissions?.map((sub, i) => {
           const percent = sub.totalMarks ? Math.round((sub.score / sub.totalMarks) * 100) : 0;
           return (
            <div key={i} className="flex flex-col p-5 bg-white rounded-3xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow group/sub">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-purple-100 text-purple-600 font-black text-lg flex items-center justify-center shadow-inner">
                    {sub.student?.name?.charAt(0) || '?'}
                  </div>
                  <div>
                    <p className="text-sm font-black text-gray-900 uppercase tracking-tight">{sub.student?.name || 'Anonymous'}</p>
                    <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">{sub.student?.email}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-black text-gray-900 leading-none">{sub.score}<span className="text-xs text-gray-400 font-bold">/{sub.totalMarks}</span></p>
                  <p className={`text-[10px] font-black mt-1 uppercase tracking-widest ${percent >= 50 ? 'text-green-500' : 'text-red-500'}`}>
                    {percent}% PRODUCENCY
                  </p>
                </div>
              </div>
              
              <button 
                onClick={() => setInspectingSub(inspectingSub === sub ? null : sub)}
                className="mt-4 w-full py-2 bg-gray-50 text-gray-400 text-[10px] font-black uppercase tracking-widest rounded-xl hover:bg-purple-600 hover:text-white transition-all border border-gray-100 hover:border-purple-600"
              >
                {inspectingSub === sub ? 'Close Transcript' : 'Inspect Transcript'}
              </button>

              {inspectingSub === sub && (
                <div className="mt-4 pt-4 border-t border-gray-100 space-y-4 animate-in fade-in slide-in-from-top-2 duration-300">
                   {data.questions.map((q, qi) => (
                     <div key={qi} className="space-y-2">
                        <p className="text-xs font-bold text-gray-700">Q{qi+1}: {q.question}</p>
                        <div className="grid grid-cols-2 gap-2">
                           {q.options.map((opt, oi) => {
                             const isCorrect = oi === q.correctAnswer;
                             const isSelected = oi === sub.answers[qi];
                             return (
                               <div key={oi} className={`p-2 rounded-lg text-[10px] font-medium border ${
                                 isCorrect ? 'bg-green-50 border-green-200 text-green-700' : 
                                 isSelected ? 'bg-red-50 border-red-200 text-red-700' : 
                                 'bg-white border-gray-100 text-gray-400 opacity-60'
                               }`}>
                                 {opt}
                                 {isCorrect && ' ✓'}
                                 {isSelected && !isCorrect && ' ✗'}
                               </div>
                             );
                           })}
                        </div>
                     </div>
                   ))}
                </div>
              )}
            </div>
           );
        })}

        {/* Missing */}
        {enrolledStudents.filter(s => !data.submissions?.some(sub => (sub.student?._id || sub.student).toString() === s._id.toString())).map(student => {
          const isOverdue = dueDate && new Date(dueDate) < new Date();
          return (
            <div key={student._id} className={`flex items-center justify-between p-5 rounded-3xl border shadow-sm ${isOverdue ? 'bg-red-50 border-red-100' : 'bg-white border-gray-100 opacity-60'}`}>
              <div className="flex items-center gap-4">
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center font-black text-lg shadow-inner ${isOverdue ? 'bg-red-200 text-red-700' : 'bg-gray-100 text-gray-400'}`}>
                  {student.name?.charAt(0) || '?'}
                </div>
                <div>
                  <p className={`text-sm font-black uppercase tracking-tight ${isOverdue ? 'text-red-900' : 'text-gray-500'}`}>{student.name || 'Anonymous'}</p>
                  <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">Pending Evaluation</p>
                </div>
              </div>
              <div className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest ${isOverdue ? 'bg-red-600 text-white animate-pulse' : 'bg-gray-200 text-gray-500'}`}>
                 {isOverdue ? 'MISSING' : 'NOT STARTED'}
              </div>
            </div>
          )
        })}

        {enrolledStudents.length === 0 && (
          <div className="col-span-full p-8 bg-white rounded-[2rem] border border-gray-100 text-center italic text-gray-400 text-sm font-medium">No students enrolled.</div>
        )}
      </div>
    </div>
  );
};

export default Quizzes;
