const Category = require("./model");
const Course = require("../course/model");

exports.getAllCategories = async (req, res) => {
    try {
        const categories = await Category.find().sort({ createdAt: -1 });
        
        // Enhance with course counts
        const enhancedCategories = await Promise.all(categories.map(async (cat) => {
            const courseCount = await Course.countDocuments({ category: cat.name });
            return {
                ...cat.toObject(),
                courseCount
            };
        }));

        res.status(200).json(enhancedCategories);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

exports.addCategory = async (req, res) => {
    try {
        const { name, icon, image } = req.body;
        
        // Check if exists
        const existing = await Category.findOne({ name });
        if (existing) {
            return res.status(400).json({ message: "Category with this name already exists" });
        }

        const category = new Category({ name, icon, image });
        await category.save();
        res.status(201).json(category);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

exports.updateCategory = async (req, res) => {
    try {
        const { name, icon, image } = req.body;
        const category = await Category.findByIdAndUpdate(
            req.params.id,
            { name, icon, image },
            { new: true }
        );
        if (!category) return res.status(404).json({ message: "Category not found" });
        res.status(200).json(category);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

exports.deleteCategory = async (req, res) => {
    try {
        const category = await Category.findByIdAndDelete(req.params.id);
        if (!category) return res.status(404).json({ message: "Category not found" });
        res.status(200).json({ message: "Category deleted successfully" });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};
