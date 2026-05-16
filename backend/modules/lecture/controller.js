const Lecture = require("./model");
const Course = require("../course/model");
const multer = require("multer");
const path = require("path");
const jwt = require("jsonwebtoken");
const User = require("../user/model");

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads/videos/');
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + path.extname(file.originalname));
    }
});

const upload = multer({ storage });

exports.uploadVideo = upload.single('video');

exports.createLecture = async (req, res) => {
    try {
        const { courseId, title, description, duration, order } = req.body;
        const course = await Course.findById(courseId);

        if (!course) {
            return res.status(404).json({ message: "Course not found" });
        }

        if (course.teacher.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: "Not authorized" });
        }

        const videoUrl = req.file ? req.file.filename : (req.body.videoUrl || '');

        const newLecture = new Lecture({
            course: courseId,
            title,
            description,
            videoUrl,
            duration: duration || 0,
            order: order || 1
        });

        await newLecture.save();
        res.status(201).json({ message: "Lecture created", lecture: newLecture });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

exports.getLecturesByCourse = async (req, res) => {
    try {
        const { courseId } = req.params;
        
        // Manual auth check (since we removed shared auth middleware for public preview)
        let userId = null;
        const token = req.cookies?.token;
        if (token) {
            try {
                const decoded = jwt.verify(token, process.env.JWT_SECRET);
                userId = decoded.id;
            } catch (err) {
                // Ignore invalid tokens for public view
            }
        }

        // Fetch all lectures for this course, sorted by order
        const lectures = await Lecture.find({ course: courseId }).sort({ order: 1 });

        // Check enrollment status
        let isEnrolled = false;
        if (userId) {
            const enrollment = await require("../enrollment/model").findOne({ 
                student: userId, 
                course: courseId, 
                paymentStatus: 'paid' 
            });
            if (enrollment) isEnrolled = true;
        }

        // Add a 'locked' flag and conditionally remove 'videoUrl' for privacy
        const processedLectures = lectures.map((lecture, index) => {
            const isFreePreview = index < 2; // Pehli 2 videos free
            const isLocked = !isEnrolled && !isFreePreview;
            
            const lectureObj = lecture.toObject();
            if (isLocked) {
                delete lectureObj.videoUrl; // Security: Don't send URL if locked
            }
            return { ...lectureObj, isLocked, isFreePreview };
        });

        res.status(200).json(processedLectures);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

exports.updateLecture = async (req, res) => {
    try {
        const { title, description, duration, order } = req.body;
        const lecture = await Lecture.findById(req.params.id).populate('course');

        if (!lecture) {
            return res.status(404).json({ message: "Lecture not found" });
        }

        if (lecture.course.teacher.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: "Not authorized" });
        }

        lecture.title = title || lecture.title;
        lecture.description = description || lecture.description;
        lecture.duration = duration || lecture.duration;
        lecture.order = order || lecture.order;
        if (req.file) {
            lecture.videoUrl = req.file.filename;
        } else if (req.body.videoUrl) {
            lecture.videoUrl = req.body.videoUrl;
        }

        await lecture.save();
        res.status(200).json({ message: "Lecture updated", lecture });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

exports.deleteLecture = async (req, res) => {
    try {
        const lecture = await Lecture.findById(req.params.id).populate('course');

        if (!lecture) {
            return res.status(404).json({ message: "Lecture not found" });
        }

        if (lecture.course.teacher.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: "Not authorized" });
        }

        await Lecture.findByIdAndDelete(req.params.id);
        res.status(200).json({ message: "Lecture deleted" });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};