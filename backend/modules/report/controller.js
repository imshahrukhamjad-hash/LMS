const Report = require("./model");
const User = require("../user/model");
const Course = require("../course/model");
const socketUtil = require("../../socket");

const checkAndResetTeacherPenalty = async (reporteeId) => {
    if (!reporteeId) return;
    const reporteeUser = await User.findById(reporteeId);
    if (!reporteeUser || reporteeUser.role !== 'teacher') return;

    const activeReports = await Report.countDocuments({
        reportee: reporteeId,
        status: { $in: ['pending', 'in-progress'] }
    });

    // Sync violationsCount with active reports
    reporteeUser.violationsCount = activeReports;

    // Auto-unblock only if ALL active reports are gone
    if (activeReports === 0) {
        reporteeUser.dashboardBlocked = false;
        reporteeUser.reportResolveDeadline = null;
        reporteeUser.unblockAppealStatus = 'none';
        reporteeUser.unblockAppealText = '';
    } else if (activeReports < 10) {
        // If it was blocked due to 10 reports and now it is < 10, we could unblock optionally
        // but typically we keep it blocked until an appeal or it reaches 0.
        // However, looking at the user's logic, we should probably unblock if it drops below threshold
        // to be fair, unless manual block is intended.
        // For now, let's just sync the count and keep the block if it's already blocked.
    }
    
    await reporteeUser.save();
};

// Create a new report
exports.createReport = async (req, res) => {
    try {
        const { type, reporteeEmail, courseId, subject, description, priority } = req.body;
        const reporterId = req.user._id;

        let reporteeId = null;
        
        // 1. Resolve from courseId (highest priority for course reports)
        if (courseId) {
            const course = await Course.findById(courseId);
            if (course && course.teacher) {
                reporteeId = course.teacher;
            }
        }

        // 2. Resolve from email if still not found or specifically provided
        if (!reporteeId && reporteeEmail) {
            const reportee = await User.findOne({ email: reporteeEmail });
            if (reportee) reporteeId = reportee._id;
        }

        const report = new Report({
            reporter: reporterId,
            reportee: reporteeId,
            course: courseId || null,
            type: type || 'course',
            subject,
            description,
            priority: priority || 'high',
            evidence: req.file ? req.file.filename : null
        });

        await report.save();

        const { createNotification } = require('../notification/controller');

        if (reporteeId) {
            const reporteeUser = await User.findById(reporteeId);
            if (reporteeUser && reporteeUser.role === 'teacher') {
                const activeReports = await Report.countDocuments({
                    reportee: reporteeId,
                    status: { $in: ['pending', 'in-progress'] }
                });

                // Update violationsCount field in user model to match active reports
                reporteeUser.violationsCount = activeReports;

                if (activeReports >= 10) {
                    // Auto-block at 10 or more reports
                    reporteeUser.dashboardBlocked = true;
                    
                    await createNotification(
                        reporteeId,
                        '🚫 Dashboard Suspended',
                        `Your account has been suspended after receiving ${activeReports} student reports. Please submit an appeal.`,
                        'warning'
                    );
                } else {
                    // Regular report notification
                    await createNotification(
                        reporteeId,
                        `⚠️ New Report Filed (${activeReports}/10)`,
                        `A report has been filed against your course. You have ${activeReports} active reports. Reaching 10 will suspend your account.`,
                        'warning'
                    );
                }
                
                await reporteeUser.save();
                
                // Emit real-time warning to the teacher to update their dashboard warning banner
                try {
                    socketUtil.getIO().to(reporteeId.toString()).emit("profile_updated");
                } catch(socketErr) {
                    console.log("Socket emit failed", socketErr);
                }
            }
        }

        res.status(201).json({ message: "Report submitted successfully.", report });
    } catch (err) {
        console.error('Create Report Error:', err);
        res.status(500).json({ message: err.message });
    }
};

// Get personal reports
exports.getMyReports = async (req, res) => {
    try {
        const reports = await Report.find({ reporter: req.user._id })
            .populate('reportee', 'name email role')
            .populate('course', 'title')
            .sort({ createdAt: -1 });
        res.status(200).json(reports);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

// Admin: Get all reports
exports.getAllReports = async (req, res) => {
    try {
        const reports = await Report.find()
            .populate('reporter', 'name email role')
            .populate('reportee', 'name email role')
            .populate('course', 'title')
            .sort({ createdAt: -1 });
        res.status(200).json(reports);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

// Admin: Update status and add notes
exports.updateReportStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status, adminNotes } = req.body;
        
        const updateFields = { status };
        if (adminNotes !== undefined) {
            updateFields.adminNotes = adminNotes;
        }

        const report = await Report.findByIdAndUpdate(id, updateFields, { new: true });
        
        if (typeof checkAndResetTeacherPenalty === 'function' && report.reportee && (status === 'resolved' || status === 'dismissed')) {
            await checkAndResetTeacherPenalty(report.reportee);
        }

        res.status(200).json(report);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

// Student: Manually resolve/dismiss the report against a teacher
exports.resolveReportByStudent = async (req, res) => {
    try {
        const { id } = req.params;
        const report = await Report.findOne({ _id: id, reporter: req.user._id });
        if (!report) {
            return res.status(404).json({ message: "Report not found or not authorized to resolve." });
        }

        report.status = 'resolved';
        await report.save();

        const { createNotification } = require('../notification/controller');

        if (report.reportee) {
            await checkAndResetTeacherPenalty(report.reportee);

            // Count remaining active reports after resolution
            const remainingReports = await Report.countDocuments({
                reportee: report.reportee,
                status: { $in: ['pending', 'in-progress'] }
            });

            if (remainingReports === 0) {
                await createNotification(
                    report.reportee,
                    '✅ All Reports Resolved',
                    'A student has withdrawn their report against you. You now have 0 active reports. Your dashboard status has been reviewed.',
                    'success'
                );
            } else {
                await createNotification(
                    report.reportee,
                    `📉 Report Withdrawn (${remainingReports}/10)`,
                    `A student has withdrawn their report. You now have ${remainingReports} active report${remainingReports > 1 ? 's' : ''} remaining.`,
                    'info'
                );
            }

            // Emit real-time event to refresh profile
            try {
                socketUtil.getIO().to(report.reportee.toString()).emit("profile_updated");
            } catch(socketErr) {
                console.log("Socket emit failed", socketErr);
            }
        }

        res.status(200).json({ message: "Report has been successfully resolved.", report });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};
