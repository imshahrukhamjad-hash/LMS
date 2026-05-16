const Attendance = require("./model");
const Course = require("../course/model");
const socketUtil = require("../../socket");

exports.markAttendance = async (req, res) => {
    try {
        const { courseId, date, studentId, isPresent } = req.body;

        const attendance = await Attendance.findOneAndUpdate(
            { course: courseId, date, student: studentId },
            { isPresent, status: 'APPROVED' },
            { new: true, upsert: true }
        );
        
        // Emit real-time update to the student
        try {
            socketUtil.getIO().to(studentId.toString()).emit("attendance_update");
        } catch(socketErr) {
            console.log("Socket emit failed in markAttendance:", socketErr);
        }

        res.status(200).json({ message: "Attendance marked", attendance });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

exports.requestAttendance = async (req, res) => {
    try {
        const { courseId, date } = req.body;
        const studentId = req.user._id;

        // Check if already exists for this date
        const existing = await Attendance.findOne({ course: courseId, date, student: studentId });
        if (existing) {
            return res.status(400).json({ message: "Attendance already requested or marked for this date." });
        }

        const attendance = new Attendance({
            course: courseId,
            date,
            student: studentId,
            isPresent: true,
            status: 'PENDING'
        });

        await attendance.save();

        const course = await Course.findById(courseId).select('teacher title');
        if (course) {
            const { createNotification } = require('../notification/controller');
            createNotification(course.teacher, 'Attendance Request', `${req.user.name || 'A student'} marked presence for ${course.title}. Pending your review.`, 'info');
            
            // Emit real-time update to the teacher
            try {
                socketUtil.getIO().to(course.teacher.toString()).emit("attendance_update");
            } catch(socketErr) {
                console.log("Socket emit failed in requestAttendance:", socketErr);
            }
        }

        res.status(201).json({ message: "Attendance request submitted.", attendance });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

exports.updateAttendanceStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body; // APPROVED or REJECTED

        const attendance = await Attendance.findById(id);
        if (!attendance) {
            return res.status(404).json({ message: "Attendance record not found." });
        }

        attendance.status = status;
        // If rejected, we might want to set isPresent to false
        if (status === 'REJECTED') {
            attendance.isPresent = false;
        } else if (status === 'APPROVED') {
            attendance.isPresent = true;
        }

        await attendance.save();

        const course = await Course.findById(attendance.course).select('title');
        if (course) {
            const { createNotification } = require('../notification/controller');
            const message = status === 'APPROVED' 
                ? `Your attendance for ${course.title} has been verified as Present.` 
                : `Your attendance request for ${course.title} was marked Absent.`;
            const type = status === 'APPROVED' ? 'success' : 'warning';
            createNotification(attendance.student, `Attendance ${status === 'APPROVED' ? 'Verified' : 'Rejected'}`, message, type);
            
            // Emit real-time update to the student
            try {
                socketUtil.getIO().to(attendance.student.toString()).emit("attendance_update");
            } catch(socketErr) {
                console.log("Socket emit failed in updateAttendanceStatus:", socketErr);
            }
        }

        res.status(200).json({ message: `Attendance ${status.toLowerCase()}`, attendance });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

exports.getAttendanceByCourse = async (req, res) => {
    try {
        const { courseId, date } = req.params;
        const query = { course: courseId };
        if (date) query.date = date;
        
        const attendance = await Attendance.find(query).populate('student', 'name email location');
        res.status(200).json(attendance);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

exports.getMyAttendance = async (req, res) => {
    try {
        const { courseId } = req.params;
        const query = { student: req.user._id };
        if (courseId) query.course = courseId;
        
        const attendance = await Attendance.find(query).populate('course', 'title category');
        res.status(200).json(attendance);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

exports.getAllAttendance = async (req, res) => {
    try {
        const attendance = await Attendance.find()
            .populate('student', 'name email')
            .populate('course', 'title category')
            .sort({ date: -1, createdAt: -1 })
            .limit(200);
        res.status(200).json(attendance);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};