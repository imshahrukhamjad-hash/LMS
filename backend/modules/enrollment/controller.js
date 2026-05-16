const Enrollment = require("./model");
const Course = require("../course/model");
const Payment = require("../payment/model");
const User = require("../user/model");

exports.enrollInCourse = async (req, res) => {
    try {
        const { courseId } = req.body;
        const studentId = req.user._id;

        const course = await Course.findById(courseId);
        if (!course) {
            return res.status(404).json({ message: "Course not found" });
        }

        // Professional Restriction Check
        if (course.teacher && course.teacher.toString() === studentId.toString()) {
            return res.status(403).json({ 
                message: "Security Protocol: Instructors are prohibited from enrolling in their own proprietary curriculum to maintain data integrity." 
            });
        }

        const existingEnrollment = await Enrollment.findOne({ student: studentId, course: courseId });
        if (existingEnrollment) {
            return res.status(400).json({ message: "You are already enrolled in this course" });
        }

        // Create payment record
        const teacherEarnings = course.price * 0.7;
        const adminEarnings = course.price * 0.3;

        const payment = new Payment({
            student: studentId,
            course: courseId,
            amount: course.price,
            teacherEarnings,
            adminEarnings,
            status: 'completed'
        });

        await payment.save();

        // Update teacher earnings
        await User.findByIdAndUpdate(course.teacher, { $inc: { earnings: teacherEarnings } });

        // Create enrollment
        const enrollment = new Enrollment({
            student: studentId,
            course: courseId,
            paymentStatus: 'paid',
            courseTitle: course.title,
            teacherName: course.teacher ? (await User.findById(course.teacher)).name : 'Expert Instructor'
        });

        await enrollment.save();

        await Course.findByIdAndUpdate(courseId, { $inc: { totalStudents: 1 } });

        const { createNotification } = require('../notification/controller');
        // Notify Student
        createNotification(studentId, 'Course Enrolled', `You have successfully enrolled in "${course.title}". Happy learning!`, 'success');
        // Notify Teacher
        createNotification(course.teacher, 'New Enrollment!', `${req.user.name || 'A new student'} just enrolled in your course "${course.title}".`, 'success');

        res.status(201).json({ message: "Enrolled successfully", enrollment });
    } catch (err) {
        if (err.code === 11000) {
            return res.status(200).json({ message: "Enrolled successfully" });
        }
        res.status(500).json({ message: err.message });
    }
};


exports.getMyEnrollments = async (req, res) => {
    try {
        const enrollments = await Enrollment.find({ student: req.user._id, paymentStatus: 'paid' })
            .populate({ path: 'course', populate: { path: 'teacher', select: 'name email' } });
        res.status(200).json(enrollments);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

exports.getTeacherStudents = async (req, res) => {
    try {
        const courses = await Course.find({ teacher: req.user._id }).select('_id');
        const courseIds = courses.map(c => c._id);

        const enrollments = await Enrollment.find({ course: { $in: courseIds } })
            .populate('student', 'name email location firstName lastName phone')
            .populate('course', 'title category price thumbnail');

        res.status(200).json(enrollments);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

exports.getEnrollmentsByCourse = async (req, res) => {
    try {
        const enrollments = await Enrollment.find({ course: req.params.courseId }).populate('student', 'name email location');
        console.log('ENROLLMENTS POPULATED:', JSON.stringify(enrollments, null, 2));
        res.status(200).json(enrollments);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

exports.updateProgress = async (req, res) => {
    try {
        const { progress, completed } = req.body;
        const enrollment = await Enrollment.findOneAndUpdate(
            { student: req.user._id, course: req.params.courseId },
            { progress, completed },
            { new: true }
        );

        if (!enrollment) {
            return res.status(404).json({ message: "Enrollment not found" });
        }

        res.status(200).json({ message: "Progress updated", enrollment });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

exports.generateCertificate = async (req, res) => {
    try {
        const enrollment = await Enrollment.findOne({ student: req.user._id, course: req.params.courseId });

        if (!enrollment || !enrollment.completed) {
            return res.status(400).json({ message: "Course not completed" });
        }

        // Generate certificate URL (placeholder)
        const certificateUrl = `certificate-${enrollment._id}.pdf`;
        enrollment.certificateUrl = certificateUrl;
        await enrollment.save();

        res.status(200).json({ message: "Certificate generated", certificateUrl });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

exports.markComplete = async (req, res) => {
    try {
        const { enrollmentId } = req.params;
        const enrollment = await Enrollment.findById(enrollmentId);

        if (!enrollment) {
            return res.status(404).json({ message: "Enrollment not found" });
        }

        enrollment.completed = true;
        enrollment.completedAt = Date.now();
        // Generate a unique certificate ID
        enrollment.certificateUrl = `NTR-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;

        // Save snapshot for certificate if course still exists
        try {
            const courseData = await Course.findById(enrollment.course).populate('teacher', 'name');
            if (courseData) {
                enrollment.courseTitle = courseData.title;
                enrollment.teacherName = courseData.teacher?.name || 'Expert Instructor';
            }
        } catch (e) { console.error("Snapshot failed:", e); }

        await enrollment.save();
        res.status(200).json({ message: "Enrolment marked as complete", enrollment });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

exports.deleteEnrollment = async (req, res) => {
    try {
        const enrollment = await Enrollment.findById(req.params.id);
        if (!enrollment) {
            return res.status(404).json({ message: "Enrollment not found" });
        }

        // Verify if requesting user is an admin
        if (req.user.role !== 'admin') {
            return res.status(403).json({ message: "Security Concern: Only administrators can delete enrollments." });
        }

        await Enrollment.findByIdAndDelete(req.params.id);
        
        // Decrement course student count
        await Course.findByIdAndUpdate(enrollment.course, { $inc: { totalStudents: -1 } });

        res.status(200).json({ message: "Enrollment deleted successfully" });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

exports.issueCertificateAdmin = async (req, res) => {
    try {
        const { enrollmentId } = req.params;
        const enrollment = await Enrollment.findById(enrollmentId);

        if (!enrollment) {
            return res.status(404).json({ message: "Enrollment not found" });
        }

        // Even if not marked complete yet, admin can force issue (completes it)
        enrollment.completed = true;
        enrollment.completedAt = Date.now();
        enrollment.certificateUrl = `ADMIN-NTR-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;

        await enrollment.save();
        res.status(200).json({ message: "Certificate issued by Administrator", enrollment });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

exports.getAllEnrollments = async (req, res) => {
    try {
        const enrollments = await Enrollment.find()
            .populate('student', 'name email')
            .populate({ path: 'course', populate: { path: 'teacher', select: 'name' } })
            .sort({ createdAt: -1 });
        res.status(200).json(enrollments);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};