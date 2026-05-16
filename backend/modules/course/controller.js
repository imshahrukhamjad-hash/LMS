const Course = require("./model");
const Video = require("../video/model");
const multer = require("multer");
const path = require("path");
const User = require("../user/model");
const socketUtil = require("../../socket");

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads/');
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + path.extname(file.originalname));
    }
});

const upload = multer({ storage });

exports.uploadThumbnail = upload.fields([
    { name: 'thumbnail', maxCount: 1 },
    { name: 'lectures', maxCount: 20 }
]);

exports.createCourse = async (req, res) => {
    try {
        const { 
            title, description, category, price, videoUrl, 
            zoomLink, zoomPassword, youtubeLinks, campusAddress, schedule, previewVideos,
            serviceArea, subjects, location, learningPoints
        } = req.body;
        const teacher = req.user._id;
        
        // Handle files from upload.fields
        const thumbnail = req.files && req.files['thumbnail'] ? req.files['thumbnail'][0].filename : '';

        const newCourse = new Course({
            title,
            description,
            teacher,
            category,
            price,
            thumbnail,
            videoUrl,
            zoomLink: zoomLink || '',
            zoomPassword: zoomPassword || '',
            youtubeLinks: youtubeLinks ? (typeof youtubeLinks === 'string' ? JSON.parse(youtubeLinks) : youtubeLinks) : [],
            campusAddress: campusAddress || '',
            serviceArea: serviceArea || '',
            subjects: subjects ? (typeof subjects === 'string' ? JSON.parse(subjects) : subjects) : [],
            schedule: schedule ? (typeof schedule === 'string' ? JSON.parse(schedule) : schedule) : [],
            previewVideos: previewVideos ? (typeof previewVideos === 'string' ? JSON.parse(previewVideos) : previewVideos) : [],
            learningPoints: learningPoints ? (typeof learningPoints === 'string' ? JSON.parse(learningPoints) : learningPoints) : [],
            location: location ? (typeof location === 'string' ? JSON.parse(location) : location) : undefined,
            isApproved: true
        });

        const savedCourse = await newCourse.save();

        // Process uploaded lectures if any
        if (req.files && req.files['lectures']) {
            const lectureFiles = req.files['lectures'];
            for (let i = 0; i < lectureFiles.length; i++) {
                const file = lectureFiles[i];
                const newVideo = new Video({
                    title: `Lecture ${i + 1}: ${file.originalname}`,
                    videoUrl: file.filename,
                    videoType: 'file',
                    course: savedCourse._id,
                    teacher: teacher,
                    order: i
                });
                await newVideo.save();
            }
        }

        res.status(201).json({ message: "Course created successfully with lectures", course: savedCourse });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

exports.getAllCourses = async (req, res) => {
    try {
        const courses = await Course.find({ isApproved: true }).populate('teacher', 'name');
        res.status(200).json(courses);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

exports.getCoursesByCategory = async (req, res) => {
    try {
        const { category } = req.params;
        const courses = await Course.find({ isApproved: true, category }).populate('teacher', 'name');
        res.status(200).json(courses);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

exports.getCourseById = async (req, res) => {
    try {
        const course = await Course.findById(req.params.id).populate('teacher', 'name').populate('reviews.student', 'name');
        if (!course) {
            return res.status(404).json({ message: "Course not found" });
        }

        res.status(200).json(course);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

exports.getCoursesByTeacher = async (req, res) => {
    try {
        const courses = await Course.find({ teacher: req.user._id });
        res.status(200).json(courses);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

exports.updateCourse = async (req, res) => {
    try {
        const { 
            title, description, category, price, videoUrl,
            zoomLink, zoomPassword, youtubeLinks, campusAddress, schedule, previewVideos,
            serviceArea, subjects, location, learningPoints
        } = req.body;
        const course = await Course.findById(req.params.id);

        if (!course) {
            return res.status(404).json({ message: "Course not found" });
        }

        if (course.teacher.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: "Not authorized" });
        }

        course.title = title || course.title;
        course.description = description || course.description;
        course.category = category || course.category;
        course.price = price || course.price;
        if (videoUrl !== undefined) course.videoUrl = videoUrl;
        if (zoomLink !== undefined) course.zoomLink = zoomLink;
        if (zoomPassword !== undefined) course.zoomPassword = zoomPassword;
        if (youtubeLinks !== undefined) course.youtubeLinks = typeof youtubeLinks === 'string' ? JSON.parse(youtubeLinks) : youtubeLinks;
        if (campusAddress !== undefined) course.campusAddress = campusAddress;
        if (serviceArea !== undefined) course.serviceArea = serviceArea;
        if (subjects !== undefined) course.subjects = typeof subjects === 'string' ? JSON.parse(subjects) : subjects;
        if (schedule !== undefined) course.schedule = typeof schedule === 'string' ? JSON.parse(schedule) : schedule;
        if (previewVideos !== undefined) course.previewVideos = typeof previewVideos === 'string' ? JSON.parse(previewVideos) : previewVideos;
        if (location !== undefined) course.location = typeof location === 'string' ? JSON.parse(location) : location;

        if (req.file) {
            course.thumbnail = req.file.filename;
        }

        await course.save();
        res.status(200).json({ message: "Course updated", course });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

exports.deleteCourse = async (req, res) => {
    try {
        const course = await Course.findById(req.params.id);

        if (!course) {
            return res.status(404).json({ message: "Course not found" });
        }

        // Allow deletion if user is the teacher who created it OR if user is an admin
        const isTeacher = course.teacher.toString() === req.user._id.toString();
        const isAdmin = req.user.role === 'admin';

        if (!isTeacher && !isAdmin) {
            return res.status(403).json({ message: "Not authorized" });
        }

        // Import models for cascading deletes
        const Enrollment = require("../enrollment/model");
        const Quiz = require("../quiz/model");
        const Assignment = require("../assignment/model");
        const Attendance = require("../attendance/model");
        const Lecture = require("../lecture/model");
        const LiveClass = require("../liveClass/model");
        const Video = require("../video/model");

        const courseId = req.params.id;

        // Perform cascading deletes
        await Enrollment.deleteMany({ course: courseId }).catch(e => console.error("Error deleting enrollments:", e));
        await Quiz.deleteMany({ course: courseId }).catch(e => console.error("Error deleting quizzes:", e));
        await Assignment.deleteMany({ course: courseId }).catch(e => console.error("Error deleting assignments:", e));
        await Attendance.deleteMany({ course: courseId }).catch(e => console.error("Error deleting attendance:", e));
        await Lecture.deleteMany({ course: courseId }).catch(e => console.error("Error deleting lectures:", e));
        await LiveClass.deleteMany({ course: courseId }).catch(e => console.error("Error deleting live classes:", e));
        await Video.deleteMany({ course: courseId }).catch(e => console.error("Error deleting videos:", e));

        await Course.findByIdAndDelete(courseId);

        res.status(200).json({ message: "Course deleted and all associated data cleared" });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

exports.approveCourse = async (req, res) => {
    try {
        const course = await Course.findByIdAndUpdate(req.params.id, { isApproved: true }, { new: true });
        if (course) {
            const { createNotification } = require('../notification/controller');
            createNotification(course.teacher, 'Course Approved', `Your course "${course.title}" has been approved and is now live!`, 'success');
        }
        res.status(200).json({ message: "Course approved", course });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

exports.getPendingCourses = async (req, res) => {
    try {
        const courses = await Course.find({ isApproved: false }).populate('teacher', 'name');
        res.status(200).json(courses);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

exports.addReview = async (req, res) => {
    try {
        const { rating, comment } = req.body;
        const course = await Course.findById(req.params.id);

        if (!course) {
            return res.status(404).json({ message: "Course not found" });
        }

        const newReview = {
            student: req.user._id,
            rating,
            comment
        };

        course.reviews.push(newReview);

        // Calculate average rating
        const totalRating = course.reviews.reduce((sum, review) => sum + review.rating, 0);
        course.rating = totalRating / course.reviews.length;

        await course.save();

        // Emit real-time event to the teacher about new review
        try {
            socketUtil.getIO().to(course.teacher.toString()).emit("review_updated");
        } catch(socketErr) {
            console.log("Socket emit failed in addReview:", socketErr);
        }

        res.status(201).json({ message: "Review added" });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

exports.getGlobalReviews = async (req, res) => {
    try {
        const courses = await Course.find()
            .populate('reviews.student', 'name firstName lastName email avatar')
            .populate('teacher', 'name firstName lastName') 
            .select('title reviews category teacher');
        
        let allReviews = [];
        courses.forEach(course => {
            const courseReviews = course.reviews.map(review => {
                const tr = course.teacher;
                const sr = review.student;
                
                // Construct Real Full Names
                const teacherFullName = (tr?.firstName || tr?.lastName) 
                    ? `${tr.firstName || ''} ${tr.lastName || ''}`.trim() 
                    : (tr?.name || 'Unknown Teacher');
                
                const studentFullName = (sr?.firstName || sr?.lastName)
                    ? `${sr.firstName || ''} ${sr.lastName || ''}`.trim()
                    : (sr?.name || 'Anonymous');

                return {
                    ...review.toObject(),
                    studentName: studentFullName,
                    courseTitle: course.title,
                    courseCategory: course.category,
                    teacherName: teacherFullName,
                    courseId: course._id
                };
            });
            allReviews = [...allReviews, ...courseReviews];
        });

        // Sort by newest first
        allReviews.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

        res.status(200).json(allReviews);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

exports.adminDeleteReview = async (req, res) => {
    try {
        const { courseId, reviewId } = req.params;
        const course = await Course.findById(courseId);
        
        if (!course) {
            return res.status(404).json({ message: "Course not found" });
        }

        course.reviews = course.reviews.filter(r => r._id.toString() !== reviewId);
        
        // Recalculate rating
        if (course.reviews.length > 0) {
            const totalRating = course.reviews.reduce((sum, review) => sum + review.rating, 0);
            course.rating = totalRating / course.reviews.length;
        } else {
            course.rating = 0;
        }

        await course.save();

        // Emit real-time event to the teacher about review deletion
        try {
            socketUtil.getIO().to(course.teacher.toString()).emit("review_updated");
        } catch(socketErr) {
            console.log("Socket emit failed in adminDeleteReview:", socketErr);
        }

        res.status(200).json({ message: "Review deleted successfully" });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};