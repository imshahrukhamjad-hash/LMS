const Assignment = require("./model");
const Enrollment = require("../enrollment/model");
const socketUtil = require("../../socket");

exports.createAssignment = async (req, res) => {
    try {
        const { courseId, title, description, dueDate, maxMarks } = req.body;
        const teacher = req.user._id;

        const newAssignment = new Assignment({
            course: courseId,
            teacher,
            title,
            description,
            dueDate,
            maxMarks
        });

        await newAssignment.save();
        
        // Emit real-time event to all students enrolled in this course
        try {
            socketUtil.getIO().to(`course_${courseId}`).emit("assignment_added");
        } catch(socketErr) {
            console.log("Socket emit failed in createAssignment:", socketErr);
        }

        res.status(201).json({ message: "Assignment created successfully", assignment: newAssignment });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

exports.getAssignmentsByCourse = async (req, res) => {
    try {
        const { courseId } = req.params;
        const assignments = await Assignment.find({ course: courseId })
            .populate('submissions.student', 'name email')
            .sort({ dueDate: 1 });
        res.status(200).json(assignments);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

exports.submitAssignment = async (req, res) => {
    try {
        const { assignmentId, fileUrl } = req.body;
        const student = req.user._id;

        const assignment = await Assignment.findById(assignmentId);
        if (!assignment) {
            return res.status(404).json({ message: "Assignment not found" });
        }

        // Check deadline
        if (assignment.dueDate && new Date() > new Date(assignment.dueDate)) {
            return res.status(403).json({ message: "Deadline has passed. Submission is no longer accepted." });
        }

        // Check if student already submitted
        const existingSubmissionIndex = assignment.submissions.findIndex(sub => sub.student.toString() === student.toString());
        
        if (existingSubmissionIndex !== -1) {
            assignment.submissions[existingSubmissionIndex].fileUrl = fileUrl;
            assignment.submissions[existingSubmissionIndex].submittedAt = Date.now();
        } else {
            assignment.submissions.push({ student, fileUrl });
        }

        await assignment.save();
        
        // Emit real-time event to the teacher about new submission
        try {
            socketUtil.getIO().to(assignment.teacher.toString()).emit("assignment_submitted");
        } catch(socketErr) {
            console.log("Socket emit failed in submitAssignment:", socketErr);
        }

        res.status(200).json({ message: "Assignment submitted successfully" });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

exports.gradeAssignment = async (req, res) => {
    try {
        const { assignmentId, studentId, marks, feedback } = req.body;

        const assignment = await Assignment.findOne({ _id: assignmentId, teacher: req.user._id });
        if (!assignment) {
            return res.status(404).json({ message: "Assignment not found or unauthorized" });
        }

        const submissionIndex = assignment.submissions.findIndex(sub => sub.student.toString() === studentId.toString());
        if (submissionIndex === -1) {
            return res.status(404).json({ message: "Student submission not found" });
        }

        assignment.submissions[submissionIndex].marks = marks;
        assignment.submissions[submissionIndex].feedback = feedback || '';

        await assignment.save();
        
        // Emit real-time event to the student about grade update
        try {
            socketUtil.getIO().to(studentId.toString()).emit("assignment_graded");
        } catch(socketErr) {
            console.log("Socket emit failed in gradeAssignment:", socketErr);
        }

        res.status(200).json({ message: "Assignment graded successfully" });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};
