const LiveClass = require("./model");
const Course = require("../course/model");
const Enrollment = require("../enrollment/model");
const Attendance = require("../attendance/model");
const { createNotification } = require("../notification/controller");
const { createZoomMeeting, deleteZoomMeeting, getMeetingParticipants } = require("../../services/zoom.service");
const socketUtil = require("../../socket");

// Teacher creates a live class → auto-creates Zoom meeting → notifies students
exports.createLiveClass = async (req, res) => {
    try {
        const { courseId, title, description, scheduledAt, duration, joinUrl: manualJoinUrl } = req.body;

        const course = await Course.findById(courseId);
        if (!course) return res.status(404).json({ message: "Course not found" });

        if (course.teacher.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: "Not authorized" });
        }

        // 1. Process Manual Zoom Link
        const joinUrl = manualJoinUrl || '';

        // 2. Save the live class
        const newLiveClass = new LiveClass({
            course: courseId,
            teacher: req.user._id,
            title,
            description,
            scheduledAt,
            duration: duration || 60,
            zoomMeetingId: '',
            joinUrl: joinUrl,
            startUrl: joinUrl
        });
        await newLiveClass.save();

        // 3. Notify all enrolled students
        const enrollments = await Enrollment.find({ course: courseId }).populate('student', '_id name');
        const scheduledDate = new Date(scheduledAt).toLocaleString();
        
        for (const enr of enrollments) {
            if (enr.student) {
                await createNotification(
                    enr.student._id,
                    `📹 Live Class Scheduled: ${title}`,
                    `Your teacher has scheduled a live class for "${course.title}" on ${scheduledDate}. Click to join.`,
                    'info'
                );
            }
        }

        // Emit real-time signal to all students watching/subscribed to this course
        try {
            socketUtil.getIO().to(`course_${courseId}`).emit("live_class_scheduled");
        } catch(socketErr) {
            console.log("Socket emit failed in createLiveClass:", socketErr);
        }

        res.status(201).json({ message: "Live class scheduled and students notified", liveClass: newLiveClass });
    } catch (err) {
        console.error('createLiveClass error:', err);
        res.status(500).json({ message: err.message });
    }
};


// Get all live classes for a course
exports.getLiveClassesByCourse = async (req, res) => {
    try {
        const liveClasses = await LiveClass.find({ course: req.params.courseId })
            .populate('teacher', 'name')
            .sort({ scheduledAt: 1 });
        res.status(200).json(liveClasses);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

// Get live classes for enrolled student (all their courses)
exports.getStudentLiveClasses = async (req, res) => {
    try {
        const enrollments = await Enrollment.find({ student: req.user._id });
        const courseIds = enrollments.map(e => e.course);
        const liveClasses = await LiveClass.find({ course: { $in: courseIds } })
            .populate('course', 'title category')
            .populate('teacher', 'name profilePicture')
            .sort({ scheduledAt: 1 });
        res.status(200).json(liveClasses);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

// Teacher: get own live classes
exports.getTeacherLiveClasses = async (req, res) => {
    try {
        const liveClasses = await LiveClass.find({ teacher: req.user._id })
            .populate('course', 'title category')
            .sort({ scheduledAt: -1 });
        res.status(200).json(liveClasses);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

// Keep old aliases for compatibility
exports.getMyLiveClasses = exports.getTeacherLiveClasses;
exports.getCourseLiveClasses = exports.getLiveClassesByCourse;

exports.updateLiveClass = async (req, res) => {
    try {
        const { title, description, scheduledAt, duration } = req.body;
        const liveClass = await LiveClass.findById(req.params.id);
        if (!liveClass) return res.status(404).json({ message: "Live class not found" });
        if (liveClass.teacher.toString() !== req.user._id.toString()) return res.status(403).json({ message: "Not authorized" });

        liveClass.title = title || liveClass.title;
        liveClass.description = description || liveClass.description;
        liveClass.scheduledAt = scheduledAt || liveClass.scheduledAt;
        liveClass.duration = duration || liveClass.duration;
        await liveClass.save();
        res.status(200).json({ message: "Live class updated", liveClass });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

exports.deleteLiveClass = async (req, res) => {
    try {
        const liveClass = await LiveClass.findById(req.params.id);
        if (!liveClass) return res.status(404).json({ message: "Live class not found" });
        if (liveClass.teacher.toString() !== req.user._id.toString()) return res.status(403).json({ message: "Not authorized" });

        // Delete live class

        await LiveClass.findByIdAndDelete(req.params.id);
        res.status(200).json({ message: "Live class deleted" });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

exports.getAllLiveClasses = async (req, res) => {
    try {
        const liveClasses = await LiveClass.find()
            .populate('course', 'title')
            .populate('teacher', 'name');
        res.status(200).json(liveClasses);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

exports.getLiveClassCount = async (req, res) => {
    try {
        const count = await LiveClass.countDocuments({ teacher: req.user._id });
        res.status(200).json({ count });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};
