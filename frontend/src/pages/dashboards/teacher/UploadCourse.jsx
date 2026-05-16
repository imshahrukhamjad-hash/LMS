import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { ChevronDown, CheckCircle, Video, Trash2 } from 'lucide-react';
import LocationPicker from '../../../components/LocationPicker';

const UploadCourse = ({ user, editingCourse = null, onEditComplete = null, activeCategory = null }) => {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: activeCategory || 'LIVE VIRTUAL',
    price: '',
    videoUrl: '',
    youtubeLinks: [''],
    subjectsInput: '', // comma-separated string, converted to array on submit
    location: { lat: 24.8607, lng: 67.0011, address: '' },
    learningPoints: [''] // Dynamic list of bullet points
  });
  
  // Weekly timetable schedule (simpler for UI)
  const [schedule, setSchedule] = useState([
    { day: 'Monday', time: '10:00 AM', topic: '' }
  ]);
  const [thumbnail, setThumbnail] = useState(null);
  const [courseLectures, setCourseLectures] = useState([]);
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(1);
  const topRef = useRef(null);

  const scrollToTop = () => {
    if (topRef.current) {
      topRef.current.scrollIntoView({ behavior: 'smooth' });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const nextStep = () => {
    setStep(prev => prev + 1);
    scrollToTop();
  };
  const prevStep = () => {
    setStep(prev => prev - 1);
    scrollToTop();
  };

  useEffect(() => {
    if (editingCourse) {
      setFormData({
        title: editingCourse.title || '',
        description: editingCourse.description || '',
        category: editingCourse.category || activeCategory || 'LIVE VIRTUAL',
        price: editingCourse.price || '',
        videoUrl: editingCourse.videoUrl || (editingCourse.previewVideos && editingCourse.previewVideos[0]) || '',
        youtubeLinks: (editingCourse.youtubeLinks && editingCourse.youtubeLinks.length > 0) ? editingCourse.youtubeLinks : [''],
        subjectsInput: editingCourse.subjects ? editingCourse.subjects.join(', ') : '',
        location: editingCourse.location || { lat: 24.8607, lng: 67.0011, address: editingCourse.serviceArea || editingCourse.campusAddress || '' },
        learningPoints: (editingCourse.learningPoints && editingCourse.learningPoints.length > 0) ? editingCourse.learningPoints : ['']
      });
      if (editingCourse.schedule && editingCourse.schedule.length > 0) {
        setSchedule(editingCourse.schedule);
      }
    } else if (activeCategory) {
      setFormData(prev => ({ ...prev, category: activeCategory }));
    }
  }, [editingCourse, activeCategory]);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleYoutubeLinkChange = (index, value) => {
    const newYoutubeLinks = [...formData.youtubeLinks];
    newYoutubeLinks[index] = value;
    setFormData({ ...formData, youtubeLinks: newYoutubeLinks });
  };

  const addYoutubeLink = () => {
    setFormData({ ...formData, youtubeLinks: [...formData.youtubeLinks, ''] });
  };

  const removeYoutubeLink = (index) => {
    const newYoutubeLinks = formData.youtubeLinks.filter((_, i) => i !== index);
    setFormData({ ...formData, youtubeLinks: newYoutubeLinks });
  };

  const handleScheduleChange = (index, field, value) => {
    const newSchedule = [...schedule];
    newSchedule[index][field] = value;
    setSchedule(newSchedule);
  };

  const addScheduleRow = () => {
    setSchedule([...schedule, { day: 'Monday', time: '10:00 AM', topic: '' }]);
  };

  const removeScheduleRow = (index) => {
    const newSchedule = schedule.filter((_, i) => i !== index);
    setSchedule(newSchedule);
  };
  
  const handlePointChange = (index, value) => {
    const newPoints = [...formData.learningPoints];
    newPoints[index] = value;
    setFormData({ ...formData, learningPoints: newPoints });
  };

  const addPointRow = () => {
    setFormData({ ...formData, learningPoints: [...formData.learningPoints, ''] });
  };

  const removePointRow = (index) => {
    const newPoints = formData.learningPoints.filter((_, i) => i !== index);
    setFormData({ ...formData, learningPoints: newPoints });
  };

  const handleThumbnailChange = (e) => {
    setThumbnail(e.target.files[0]);
  };

  const handleLecturesChange = (e) => {
    const newFiles = Array.from(e.target.files);
    setCourseLectures(prev => [...prev, ...newFiles]);
  };

  const removeLectureFile = (index) => {
    setCourseLectures(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      const data = new FormData();
      data.append('title', formData.title);
      data.append('description', formData.description);
      data.append('category', formData.category);
      data.append('price', formData.price);
      data.append('videoUrl', formData.videoUrl); // Primary preview
      
      // We will set videoUrl as the first element of previewVideos natively
      data.append('previewVideos', JSON.stringify([formData.videoUrl]));
      
      // Category Specific Data
      if (formData.category === 'ON-CAMPUS') {
        data.append('campusAddress', formData.location.address);
        data.append('location', JSON.stringify(formData.location));
        data.append('schedule', JSON.stringify(schedule));
      } else if (formData.category === 'HOME TUITION') {
        data.append('serviceArea', formData.location.address);
        data.append('location', JSON.stringify(formData.location));
        data.append('schedule', JSON.stringify(schedule));
      } else if (formData.category === 'LIVE VIRTUAL') {
        data.append('schedule', JSON.stringify(schedule));
      }

      // Process subjects for all categories
      const subjectsArray = formData.subjectsInput
        .split(',')
        .map(s => s.trim())
        .filter(s => s !== '');
      data.append('subjects', JSON.stringify(subjectsArray));
      
      const validPoints = formData.learningPoints.filter(p => p.trim() !== '');
      data.append('learningPoints', JSON.stringify(validPoints));
      
      if (thumbnail) {
        data.append('thumbnail', thumbnail);
      }

      // Multi-file Lectures
      if (courseLectures.length > 0) {
        courseLectures.forEach(file => {
          data.append('lectures', file);
        });
      }

      if (editingCourse) {
        await axios.put(`/course/${editingCourse._id}`, data, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        alert('Course updated successfully!');
        if (onEditComplete) onEditComplete();
      } else {
        await axios.post('/course', data, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });

        alert('Course published successfully! Waiting for admin approval.');
        setFormData({
          title: '',
          description: '',
          category: activeCategory || 'LIVE VIRTUAL',
          price: '',
          videoUrl: '',
          youtubeLinks: [''],
          subjectsInput: '',
          location: { lat: 24.8607, lng: 67.0011, address: '' },
          learningPoints: ['']
        });
        setSchedule([{ day: 'Monday', time: '10:00 AM', topic: '' }]);
        setThumbnail(null);
        setCourseLectures([]);
        setStep(1);
      }
    } catch (err) {
      alert(`Error ${editingCourse ? 'updating' : 'uploading'} course: ` + (err.response?.data?.message || err.message));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div ref={topRef} className="space-y-6">
      <h2 className="text-3xl font-bold text-gray-900">{editingCourse ? 'Edit Course' : 'Publish Course'}</h2>

      {/* STEPPER UI */}
      <div className="flex items-center justify-between mb-8 max-w-2xl px-4">
        <div className={`flex-1 text-center font-bold pb-2 border-b-4 ${step >= 1 ? 'border-blue-600 text-blue-600' : 'border-gray-200 text-gray-400'}`}>1. Basic Info</div>
        <div className={`flex-1 text-center font-bold pb-2 border-b-4 ${step >= 2 ? 'border-blue-600 text-blue-600' : 'border-gray-200 text-gray-400'}`}>2. Media & Details</div>
        <div className={`flex-1 text-center font-bold pb-2 border-b-4 ${step >= 3 ? 'border-green-500 text-green-500' : 'border-gray-200 text-gray-400'}`}>3. Review & Publish</div>
      </div>

      <div className="bg-white rounded-lg shadow p-8 max-w-2xl text-left">
        <form onSubmit={(e) => {
          e.preventDefault();
          if (step < 3) {
            nextStep();
          } else {
            handleSubmit(e);
          }
        }} className="space-y-6">

          {/* STEP 1: Basic Information & Media Preview */}
          {step === 1 && (
            <div className="space-y-6 animate-fade-in">
              <h3 className="text-xl font-black italic uppercase tracking-tighter border-b pb-4 text-gray-900">1. Details & Promo</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="md:col-span-2">
                  <label className="block text-[10px] font-black uppercase tracking-widest text-gray-400 mb-2 ml-1">Course Title</label>
                  <input
                    type="text"
                    name="title"
                    value={formData.title}
                    onChange={handleChange}
                    required
                    className="w-full px-5 py-4 bg-gray-50 border border-gray-100 rounded-2xl focus:outline-none focus:ring-2 focus:ring-purple-500 font-bold text-gray-800"
                    placeholder="e.g. Advanced Web Development"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-[10px] font-black uppercase tracking-widest text-gray-400 mb-2 ml-1">Description</label>
                  <textarea
                    name="description"
                    value={formData.description}
                    onChange={handleChange}
                    required
                    rows="4"
                    className="w-full px-5 py-4 bg-gray-50 border border-gray-100 rounded-2xl focus:outline-none focus:ring-2 focus:ring-purple-500 font-medium text-gray-700"
                    placeholder="Describe your course in detail..."
                  />
                </div>

                <div>
                   <label className="block text-[10px] font-black uppercase tracking-widest text-gray-400 mb-2 ml-1">YouTube Preview URL</label>
                   <input
                     type="url"
                     name="videoUrl"
                     value={formData.videoUrl}
                     onChange={handleChange}
                     required
                     className="w-full px-5 py-4 bg-gray-50 border border-gray-100 rounded-2xl focus:outline-none focus:ring-2 focus:ring-purple-500 font-bold text-gray-800"
                     placeholder="https://youtu.be/..."
                   />
                </div>

                <div>
                   <label className="block text-[10px] font-black uppercase tracking-widest text-gray-400 mb-2 ml-1">Display Thumbnail</label>
                   <div className="relative h-[60px]">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleThumbnailChange}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                      />
                      <div className="absolute inset-0 bg-gray-50 border border-dashed border-gray-200 rounded-2xl flex items-center justify-center px-4">
                         <span className="text-xs font-bold text-gray-400 truncate">
                            {thumbnail ? thumbnail.name : 'Upload image (JPG/PNG)'}
                         </span>
                      </div>
                   </div>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-[10px] font-black uppercase tracking-widest text-gray-400 mb-2 ml-1">Category</label>
                  <div className="relative">
                    <input
                      type="text"
                      value={formData.category}
                      readOnly
                      className="w-full px-5 py-4 bg-gray-100 border border-gray-100 rounded-2xl text-purple-600 font-black italic cursor-not-allowed"
                    />
                    <div className="absolute right-4 top-1/2 -translate-y-1/2 text-purple-500">
                      <CheckCircle size={18} />
                    </div>
                  </div>
                </div>
              </div>

              {/* Price & Subjects */}
              <div className="grid grid-cols-2 gap-6 p-6 bg-purple-50/50 rounded-3xl border border-purple-100">
                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-widest text-gray-400 mb-2 ml-1">Course Price ($)</label>
                    <input
                      type="number"
                      name="price"
                      value={formData.price}
                      onChange={handleChange}
                      required
                      min="0"
                      className="w-full px-5 py-4 bg-white border border-purple-100 rounded-2xl focus:outline-none focus:ring-2 focus:ring-purple-500 font-black italic text-gray-900"
                      placeholder="99.99"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-widest text-gray-400 mb-2 ml-1">Subjects (Comma separated)</label>
                    <input
                      type="text"
                      name="subjectsInput"
                      value={formData.subjectsInput}
                      onChange={handleChange}
                      className="w-full px-5 py-4 bg-white border border-purple-100 rounded-2xl focus:outline-none focus:ring-2 focus:ring-purple-500 font-bold"
                      placeholder="e.g. React, Node, CSS"
                    />
                  </div>
              </div>
            </div>
          )}

          {/* STEP 2: Lectures & Details */}
          {step === 2 && (
            <div className="space-y-8 animate-fade-in">
              <h3 className="text-xl font-black italic uppercase tracking-tighter border-b pb-4 text-gray-900">2. Lectures & Extra Details</h3>
              
              {/* Course Videos (Lectures) - ONLY FOR OFFLINE */}
              {formData.category === 'OFFLINE' && (
                <div className="p-8 bg-[#1c1d1f] rounded-[2.5rem] text-white shadow-2xl relative overflow-hidden group">
                   <div className="absolute top-0 right-0 w-32 h-32 bg-purple-600/10 rounded-full -mr-16 -mt-16 blur-3xl group-hover:bg-purple-600/20 transition-all duration-700"></div>
                   <h4 className="text-sm font-black uppercase tracking-widest mb-2 flex items-center gap-3">
                      <span className="w-8 h-8 rounded-lg bg-purple-600 flex items-center justify-center text-[10px]">01</span>
                      Course Lectures (Direct Upload)
                   </h4>
                   <p className="text-gray-400 text-xs mb-6 font-medium">Select one or more MP4/MOV files to upload as your course content. These will appear in the student's playlist.</p>
                   
                   <div className="space-y-4">
                      <div className="relative group">
                         <input
                           type="file"
                           multiple
                           accept="video/mp4,video/x-m4v,video/*"
                           onChange={handleLecturesChange}
                           className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                         />
                         <div className="w-full py-12 border-2 border-dashed border-white/20 rounded-3xl flex flex-col items-center justify-center bg-white/5 group-hover:bg-white/10 transition-all">
                            <Video className="text-purple-500 mb-3" size={32} />
                            <span className="text-sm font-black uppercase tracking-widest">
                               {courseLectures.length > 0 ? `${courseLectures.length} Videos Selected` : 'Click to Browse Files'}
                            </span>
                            <span className="text-[10px] text-gray-500 mt-2">MP4, MOV, WebM (Max 500MB each)</span>
                         </div>
                      </div>

                      {courseLectures.length > 0 && (
                        <div className="grid grid-cols-1 gap-2 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar mt-4">
                           {courseLectures.map((file, idx) => (
                              <div key={idx} className="flex items-center justify-between p-4 bg-white/5 rounded-2xl border border-white/10 group/item hover:border-purple-500/50 transition-all">
                                 <div className="flex items-center gap-3 overflow-hidden">
                                    <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center text-purple-400 group-hover/item:bg-purple-600 group-hover/item:text-white transition-all">
                                       <Video size={14} />
                                    </div>
                                    <div className="flex flex-col overflow-hidden">
                                       <span className="text-[10px] font-black truncate text-gray-200">{file.name}</span>
                                       <span className="text-[8px] text-gray-500 font-bold uppercase tracking-widest">{(file.size / (1024 * 1024)).toFixed(1)} MB</span>
                                    </div>
                                 </div>
                                 <button 
                                   type="button" 
                                   onClick={() => removeLectureFile(idx)}
                                   className="p-2 text-gray-500 hover:text-red-500 transition-colors"
                                 >
                                    <Trash2 size={16} />
                                 </button>
                              </div>
                           ))}
                        </div>
                      )}
                   </div>
                </div>
              )}

              {/* Category Specific Details Remoced */}

              {/* Learning Points */}
              <div className="p-8 bg-white rounded-[2.5rem] border border-gray-100 shadow-sm">
                <label className="block text-[10px] font-black uppercase tracking-widest text-gray-400 mb-6">Course Highlights (What students will gain)</label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {formData.learningPoints.map((point, index) => (
                    <div key={index} className="flex gap-2">
                      <input
                        type="text"
                        value={point}
                        onChange={(e) => handlePointChange(index, e.target.value)}
                        className="flex-1 px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:outline-none font-medium text-sm"
                        placeholder={`Success point ${index + 1}`}
                      />
                      {formData.learningPoints.length > 1 && (
                        <button type="button" onClick={() => removePointRow(index)} className="text-red-300 hover:text-red-500 transition-colors px-2 font-black">×</button>
                      )}
                    </div>
                  ))}
                </div>
                <button type="button" onClick={addPointRow} className="text-[10px] font-black text-blue-600 uppercase tracking-widest mt-6 hover:underline">
                  + Add Another Highlight
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: Review & Publish */}
          {step === 3 && (
            <div className="space-y-6 animate-fade-in">
              <h3 className="text-xl font-black italic uppercase tracking-tighter border-b pb-4 text-gray-900">3. Review & Launch</h3>
              
              <div className="bg-gray-50 border border-gray-200 rounded-lg p-6 space-y-4">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="block text-gray-500 font-medium">Course Title</span>
                    <span className="font-bold text-gray-900">{formData.title || 'Not provided'}</span>
                  </div>
                  <div>
                    <span className="block text-gray-500 font-medium">Category</span>
                    <span className="font-bold text-gray-900">{formData.category}</span>
                  </div>
                  <div>
                    <span className="block text-gray-500 font-medium">Price</span>
                    <span className="font-bold text-gray-900">${formData.price || '0.00'}</span>
                  </div>
                  <div>
                    <span className="block text-gray-500 font-medium">Highlights</span>
                    <span className="font-bold text-gray-900">{formData.learningPoints.filter(p=>p.trim()).length} Points</span>
                  </div>
                </div>
                
                <div className="pt-4 border-t border-gray-200">
                  <span className="block text-gray-500 font-medium text-sm mb-1">Thumbnail Status</span>
                  <span className="text-sm font-bold text-gray-900">
                    {thumbnail ? thumbnail.name : (editingCourse ? 'Using existing thumbnail' : 'No thumbnail selected (Requires one)')}
                  </span>
                </div>
              </div>

              <div className="p-4 bg-blue-50 border-l-4 border-blue-500 text-blue-800 rounded">
                <p className="font-medium text-sm">Almost there! Review your course details above.</p>
                <p className="text-xs mt-1">Once you click publish, the course will be submitted to administrators for review and approval.</p>
              </div>
            </div>
          )}

          {/* Navigation Buttons */}
          <div className="flex justify-between pt-6 border-t border-gray-200 mt-8">
            {step > 1 ? (
              <button 
                type="button" 
                onClick={prevStep} 
                className="bg-gray-100 text-gray-700 py-2 px-6 rounded-lg font-medium hover:bg-gray-200 transition-colors"
              >
                Back
              </button>
            ) : (
              <div></div> // Placeholder to push Next button to right
            )}
            
            <div className="flex gap-4">
              {editingCourse && (
                <button
                  type="button"
                  onClick={() => { if (onEditComplete) onEditComplete(); }}
                  className="bg-gray-200 text-gray-700 py-2 px-6 rounded-lg font-medium hover:bg-gray-300 transition-colors"
                >
                  Cancel Edit
                </button>
              )}

              {step < 3 ? (
                <button 
                  type="submit" 
                  className="bg-blue-600 text-white py-2 px-8 rounded-lg font-medium hover:bg-blue-700 transition-colors shadow-sm"
                >
                  Next Step
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={loading}
                  className="bg-green-600 text-white py-3 px-8 rounded-lg font-bold hover:bg-green-700 disabled:bg-gray-400 transition-colors shadow-md text-lg"
                >
                  {loading ? (editingCourse ? 'Updating...' : 'Publishing...') : (editingCourse ? 'Update Course' : 'Publish Course')}
                </button>
              )}
            </div>
          </div>

        </form>
      </div>
    </div>
  );
};

export default UploadCourse;
