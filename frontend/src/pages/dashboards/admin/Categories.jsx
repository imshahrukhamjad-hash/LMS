import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Trash2, Edit3, Plus, X, Check, BookOpen } from 'lucide-react';

const Categories = () => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({ name: '', icon: '📚' });
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      setLoading(true);
      const res = await axios.get('/category/all');
      setCategories(res.data);
    } catch (err) {
      console.error('Error fetching categories:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) return;

    try {
      if (editingId) {
        await axios.put(`/category/${editingId}`, formData);
        alert('Category updated successfully!');
      } else {
        await axios.post('/category/add', formData);
        alert('Category added successfully!');
      }
      setFormData({ name: '', icon: '📚' });
      setShowForm(false);
      setEditingId(null);
      fetchCategories();
    } catch (err) {
      alert(err.response?.data?.message || 'Error saving category');
    }
  };

  const handleEdit = (category) => {
    setFormData({ name: category.name, icon: category.icon || '📚' });
    setEditingId(category._id);
    setShowForm(true);
  };

  const deleteCategory = async (id) => {
    if (window.confirm('Are you sure you want to delete this category?')) {
      try {
        await axios.delete(`/category/${id}`);
        alert('Category deleted successfully!');
        fetchCategories();
      } catch (err) {
        alert('Error deleting category');
      }
    }
  };

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-4xl font-black text-gray-900 tracking-tight">Project Categories</h2>
          <p className="text-gray-500 font-medium">Manage course subject categories across the platform</p>
        </div>
        <button
          onClick={() => {
            setShowForm(!showForm);
            if (showForm) {
              setEditingId(null);
              setFormData({ name: '', icon: '📚' });
            }
          }}
          className={`flex items-center gap-2 py-3 px-6 rounded-2xl font-bold transition-all ${
            showForm ? 'bg-gray-100 text-gray-600 hover:bg-gray-200' : 'bg-blue-600 text-white hover:bg-blue-700 shadow-lg shadow-blue-200'
          }`}
        >
          {showForm ? <X size={20} /> : <Plus size={20} />}
          {showForm ? 'Cancel' : 'Add New Category'}
        </button>
      </div>

      {showForm && (
        <div className="bg-white rounded-[2rem] shadow-xl shadow-gray-100 border border-gray-100 p-8 transform transition-all animate-slide-up">
          <form onSubmit={handleSubmit} className="flex flex-col md:flex-row gap-6 items-end">
            <div className="flex-1 space-y-2">
              <label className="block text-sm font-bold text-gray-700 ml-1">Icon (Emoji)</label>
              <input
                type="text"
                value={formData.icon}
                onChange={(e) => setFormData({ ...formData, icon: e.target.value })}
                placeholder="📚"
                className="w-full px-5 py-4 bg-gray-50 border-none rounded-2xl focus:ring-2 focus:ring-blue-500 text-2xl text-center"
              />
            </div>
            <div className="flex-[4] space-y-2 w-full">
              <label className="block text-sm font-bold text-gray-700 ml-1">Category Name</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g. Graphic Design"
                required
                className="w-full px-6 py-4 bg-gray-50 border-none rounded-2xl focus:ring-2 focus:ring-blue-500 font-medium"
              />
            </div>
            <button
              type="submit"
              className="w-full md:w-auto bg-green-600 text-white py-4 px-10 rounded-2xl hover:bg-green-700 font-black shadow-lg shadow-green-100 transition-all flex items-center justify-center gap-2"
            >
              {editingId ? <Check size={20} /> : <Plus size={20} />}
              {editingId ? 'Update Category' : 'Create Category'}
            </button>
          </form>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-44 bg-gray-50 rounded-[2rem] animate-pulse" />
          ))}
        </div>
      ) : categories.length === 0 ? (
        <div className="text-center py-20 bg-gray-50 rounded-[3rem] border-2 border-dashed border-gray-200">
          <BookOpen size={48} className="mx-auto text-gray-300 mb-4" />
          <h3 className="text-xl font-bold text-gray-400">No categories found</h3>
          <p className="text-gray-400">Start by adding your first project category above.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {categories.map(category => (
            <div 
              key={category._id} 
              className="group bg-white rounded-[2.5rem] shadow-xl shadow-gray-100/50 border border-transparent hover:border-blue-100 p-8 transition-all hover:shadow-2xl hover:shadow-blue-500/5"
            >
              <div className="flex justify-between items-start mb-6">
                <div className="w-16 h-16 bg-blue-50 rounded-2xl flex items-center justify-center text-3xl group-hover:scale-110 transition-transform">
                  {category.icon || '📚'}
                </div>
                <div className="flex gap-2">
                  <button 
                    onClick={() => handleEdit(category)}
                    className="p-3 text-blue-600 hover:bg-blue-50 rounded-xl transition-colors"
                  >
                    <Edit3 size={18} />
                  </button>
                  <button
                    onClick={() => deleteCategory(category._id)}
                    className="p-3 text-red-600 hover:bg-red-50 rounded-xl transition-colors"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
              
              <h3 className="text-2xl font-black text-gray-900 mb-2 leading-tight">
                {category.name}
              </h3>
              
              <div className="mt-4 flex flex-wrap gap-4 items-center">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-green-500"></span>
                  <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">Active Status</span>
                </div>
                {category.courseCount !== undefined && (
                  <div className="flex items-center gap-2 bg-blue-50 px-3 py-1 rounded-full">
                    <span className="text-xs font-black text-blue-600 uppercase tracking-wider">{category.courseCount} Courses</span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Categories;
