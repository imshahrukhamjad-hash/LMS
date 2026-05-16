import React, { useState, useEffect } from 'react';
import axios from 'axios';

const Dashboard = ({ user, activeCategory }) => {
  const [stats, setStats] = useState({
    totalCourses: 0,
    totalStudents: 0,
    totalLiveClasses: 0,
    courses: [],
    recentEnrollments: []
  });

  useEffect(() => {
    fetchStats();
  }, [activeCategory]);

  const fetchStats = async () => {
    try {
      const url = activeCategory 
        ? `/user/teacher-stats?category=${encodeURIComponent(activeCategory)}`
        : '/user/teacher-stats';
      const res = await axios.get(url);
      setStats(res.data);
    } catch (err) {
      console.error('Error fetching teacher stats:', err);
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="text-3xl font-bold text-gray-900">Dashboard Overview</h2>
      
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {/* Total Courses */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-500 text-sm font-medium">Total Courses</p>
              <p className="text-3xl font-bold text-gray-900 mt-2">{stats.totalCourses}</p>
            </div>
            <div className="bg-blue-100 rounded-full p-3">
              <svg className="w-8 h-8 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                <path d="M2 6a2 2 0 012-2h12a2 2 0 012 2v8a2 2 0 01-2 2H4a2 2 0 01-2-2V6zM14.553 7.106A1 1 0 0014 8v4a1 1 0 00.553.894l2 1A1 1 0 0018 13V7a1 1 0 00-1.447-.894l-2 1z" />
              </svg>
            </div>
          </div>
        </div>

        {/* Total Students */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-500 text-sm font-medium">Total Students</p>
              <p className="text-3xl font-bold text-gray-900 mt-2">{stats.totalStudents}</p>
            </div>
            <div className="bg-green-100 rounded-full p-3">
              <svg className="w-8 h-8 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                <path d="M10.5 1.5H5.75A2.25 2.25 0 003.5 3.75v12.5A2.25 2.25 0 005.75 18.5h8.5a2.25 2.25 0 002.25-2.25V6.5m-11-4v3m5.5-3v4.5m4-4.5v6" strokeWidth="1.5" />
              </svg>
            </div>
          </div>
        </div>


        {/* Total Live Classes */}
        {activeCategory !== 'HOME TUITION' && (
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm font-medium">Live Classes</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">{stats.totalLiveClasses}</p>
              </div>
              <div className="bg-purple-100 rounded-full p-3">
                <svg className="w-8 h-8 text-purple-600" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M15 8a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path fillRule="evenodd" d="M0 8a8 8 0 1116 0A8 8 0 010 8zm16 6a8 8 0 01-16 0 8 8 0 0116 0z" clipRule="evenodd" />
                </svg>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Courses Details Section */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-100 overflow-hidden mb-6">
        <div className="p-6 border-b border-gray-50 flex justify-between items-center">
            <h3 className="text-lg font-black italic uppercase tracking-tight text-gray-900">Top Performing Courses</h3>
            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-purple-600 bg-purple-50 px-3 py-1 rounded-full">by Student Count</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-gray-50 text-[10px] font-black uppercase tracking-widest text-gray-400">
              <tr>
                <th className="px-6 py-4">Course Title</th>
                <th className="px-6 py-4">Category</th>
                <th className="px-6 py-4">Total Students</th>
                <th className="px-6 py-4">Price</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {stats.courses?.length > 0 ? stats.courses.map((course) => (
                <tr key={course._id} className="hover:bg-gray-50/50 transition-colors">
                  <td className="px-6 py-4 font-bold text-gray-800">{course.title}</td>
                  <td className="px-6 py-4 text-sm text-gray-500">{course.category}</td>
                  <td className="px-6 py-4">
                    <span className="bg-green-50 text-green-600 px-3 py-1 rounded-full text-xs font-black">{course.totalStudents} Enrollments</span>
                  </td>
                  <td className="px-6 py-4 font-bold text-gray-900">${course.price}</td>
                </tr>
              )) : (
                <tr>
                  <td colSpan="4" className="px-6 py-10 text-center text-gray-400 text-sm italic">No courses published in this category yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-6 overflow-hidden">
          <h3 className="text-lg font-black italic uppercase tracking-tight text-gray-900 mb-4">Recent Students</h3>
          <div className="space-y-4">
            {stats.recentEnrollments?.length > 0 ? stats.recentEnrollments.map((enr) => (
              <div key={enr._id} className="flex items-center gap-4 p-3 rounded-2xl hover:bg-gray-50 transition-colors">
                <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-600 flex items-center justify-center font-bold">
                  {enr.student?.profilePicture ? (
                    <img src={`http://localhost:5000/uploads/profiles/${enr.student.profilePicture}`} className="w-full h-full object-cover rounded-xl" />
                  ) : enr.student?.name?.charAt(0) || 'S'}
                </div>
                <div className="flex-1">
                   <p className="text-sm font-bold text-gray-800">{enr.student?.name}</p>
                   <p className="text-[10px] text-gray-400 uppercase font-black tracking-widest">{enr.course?.title}</p>
                </div>
                <span className="text-[9px] font-black text-gray-400">{new Date(enr.enrolledAt).toLocaleDateString()}</span>
              </div>
            )) : (
              <p className="text-gray-400 text-sm italic">No recent enrollments to show.</p>
            )}
          </div>
        </div>

        {activeCategory !== 'HOME TUITION' && (
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-4">Pending Reviews</h3>
            <div className="space-y-4">
              <p className="text-gray-500 text-sm">No pending reviews</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
