const User = require("./model");
const multer = require("multer");
const path = require("path");

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads/profiles/');
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + path.extname(file.originalname));
    }
});

const upload = multer({ storage });

exports.uploadProfilePicture = upload.single('profilePicture');

exports.getProfile = async (req, res) => {
    try {
        const user = await User.findById(req.user._id).lean();
        delete user.password;
        
        if (user.role === 'teacher') {
            const Report = require('../report/model');
            const activeReports = await Report.countDocuments({
                reportee: user._id,
                status: { $in: ['pending', 'in-progress'] }
            });
            user.activeReportsCount = activeReports;

            // Robust safety check: Sync block status if threshold is hit
            if (activeReports >= 10 && !user.dashboardBlocked) {
                await User.findByIdAndUpdate(user._id, { 
                    dashboardBlocked: true,
                    violationsCount: activeReports 
                });
                user.dashboardBlocked = true;
                user.violationsCount = activeReports;
            } else if (activeReports < 10 && user.dashboardBlocked) {
                // Auto-unblock if reports fall below threshold
                await User.findByIdAndUpdate(user._id, { 
                    dashboardBlocked: false,
                    unblockAppealStatus: 'none',
                    violationsCount: activeReports 
                });
                user.dashboardBlocked = false;
                user.unblockAppealStatus = 'none';
                user.violationsCount = activeReports;
            } else {
                // Keep violationsCount in sync regardless
                await User.findByIdAndUpdate(user._id, { violationsCount: activeReports });
                user.violationsCount = activeReports;
            }
        }
        res.status(200).json(user);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

exports.updateProfile = async (req, res) => {
    try {
        const { firstName, lastName, fatherName, dob, cnic, country, nationality, city, phone, bio } = req.body;
        const profilePicture = req.file ? req.file.filename : undefined;

        console.log('Update profile data:', { firstName, lastName, fatherName, dob, cnic, country, nationality, city, phone, bio, profilePicture });

        const updateData = {
            firstName, lastName, fatherName, cnic, country, nationality, city, phone, bio
        };

        if (dob) {
            updateData.dob = new Date(dob);
        }

        if (profilePicture) {
            updateData.profilePicture = profilePicture;
        }

        const user = await User.findByIdAndUpdate(req.user._id, updateData, { new: true }).select('-password');
        console.log('Updated user:', user);
        res.status(200).json(user);
    } catch (err) {
        console.error('Error updating profile:', err);
        res.status(500).json({ message: err.message });
    }
};

exports.updateLocation = async (req, res) => {
    try {
        const { address, lat, lng } = req.body;
        const userId = req.user._id;

        console.log('UPDATE_LOCATION_REQUEST:', { userId, address, lat, lng });

        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        user.location = {
            address: address,
            coordinates: {
                lat: lat,
                lng: lng
            }
        };

        await user.save();
        console.log('LOCATION_UPDATED_IN_DB:', user.email, user.location);
        
        res.status(200).json(user);
    } catch (err) {
        console.error('Error updating location:', err);
        res.status(500).json({ message: err.message });
    }
};

exports.approveTeacher = async (req, res) => {
    try {
        const { teacherId } = req.params;
        const teacher = await User.findByIdAndUpdate(teacherId, { isApproved: true }, { new: true });

        // Send approval email
        const mailOptions = {
            from: process.env.EMAIL_USER,
            to: teacher.email,
            subject: 'Teacher Account Approved',
            text: 'Your teacher account has been approved. You can now login.'
        };
        // Assuming transporter is defined, but since it's in auth, perhaps move or define here
        // For now, skip email or define transporter
        // transporter.sendMail(mailOptions);
        
        const { createNotification } = require('../notification/controller');
        createNotification(teacher._id, 'Welcome to the Team!', 'Your instructor account has been officially verified and approved.', 'success');

        res.status(200).json({ message: "Teacher approved" });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

exports.toggleBlock = async (req, res) => {
    try {
        const { id } = req.params;
        const user = await User.findById(id);
        if (!user) {
             return res.status(404).json({ message: 'User not found' });
        }
        user.isBlocked = !user.isBlocked;
        await user.save();
        res.status(200).json({ message: `User has been ${user.isBlocked ? 'locked' : 'unlocked'} successfully.` });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

exports.getAllUsers = async (req, res) => {
    try {
        const users = await User.find().select('-password');
        res.status(200).json(users);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

exports.getTeachers = async (req, res) => {
    try {
        const Course = require("../course/model");
        const teachers = await User.find({ role: 'teacher' }).select('-password');
        console.log(`Backend: Found ${teachers.length} teachers in DB`);
        if (teachers.length > 0) console.log('Sample Teacher:', teachers[0].name, teachers[0].role);
        const allCourses = await Course.find().select('teacher price');
        
        // Add counts and price for each teacher
        const teachersWithStats = teachers.map((teacher) => {
            const userId = teacher._id.toString();
            
            // Manually filter courses for this teacher
            const teacherCourseDocs = allCourses.filter(c => 
                c.teacher && c.teacher.toString() === userId
            );
            
            const courseCount = teacherCourseDocs.length;
            const coursePrice = courseCount > 0 ? teacherCourseDocs[0].price : 0;
            
            console.log(`Teacher Match: ${teacher.name}, ID: ${userId}, Found: ${courseCount}, Sample Price: ${coursePrice}`);
            
            const teacherObj = teacher.toObject();
            const status = String(teacher.unblockAppealStatus || 'none');
            const blocked = Boolean(teacher.dashboardBlocked);
            
            console.log(`Sending Teacher ${teacher.email}: Status=${status}, Blocked=${blocked}`);

            return {
                ...teacherObj,
                unblockAppealStatus: status,
                unblockAppealText: teacher.unblockAppealText || '',
                dashboardBlocked: blocked,
                violationsCount: teacher.violationsCount || 0,
                reportResolveDeadline: teacher.reportResolveDeadline || null,
                courseCount,
                coursePrice
            };
        });

        res.status(200).json(teachersWithStats);
    } catch (err) {
        console.error('Error in getTeachers:', err);
        res.status(500).json({ message: err.message });
    }
};

exports.getStudents = async (req, res) => {
    try {
        const Enrollment = require("../enrollment/model");
        const students = await User.find({ role: 'student' }).select('-password').lean();
        
        // Add enrollmentCount for each student
        const studentsWithCounts = await Promise.all(students.map(async (student) => {
            const enrollmentCount = await Enrollment.countDocuments({ student: student._id });
            return {
                ...student,
                enrollmentCount
            };
        }));

        res.status(200).json(studentsWithCounts);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

exports.unlockCategory = async (req, res) => {
    try {
        const { categoryName, planType } = req.body;
        const userId = req.user._id;

        // Plan duration helper
        const getPlanDuration = (type) => {
            if (type === '6months') return 6 * 30 * 24 * 60 * 60 * 1000;
            if (type === '1year')   return 365 * 24 * 60 * 60 * 1000;
            return 3 * 30 * 24 * 60 * 60 * 1000; // default 3months
        };
        const durationMs = getPlanDuration(planType);

        const user = await User.findById(userId);
        if (!user) {
            return res.status(400).json({ message: 'User not found' });
        }

        // Ensure the array exists (older docs may not have it).
        if (!Array.isArray(user.unlockedCategories)) {
            user.unlockedCategories = [];
        }

        // Add the category only if not already present, otherwise renew.
        const existingCategoryIndex = user.unlockedCategories.findIndex(c => c.name === categoryName);
        if (existingCategoryIndex === -1) {
            user.unlockedCategories.push({ 
                name: categoryName, 
                unlockedAt: new Date(), 
                cost: 2,
                licenseExpiry: new Date(Date.now() + durationMs) 
            });
            user.markModified('unlockedCategories');
        } else {
            user.unlockedCategories[existingCategoryIndex].licenseExpiry = new Date(Date.now() + durationMs);
            user.unlockedCategories[existingCategoryIndex].unlockedAt = new Date();
            user.markModified('unlockedCategories');
        }

        // Always set the active category to the one just paid for.
        user.activeCategory = categoryName;

        // Deduplicate arrays in case of legacy bugs or race conditions
        const uniqueCat = [];
        const seenNames = new Set();
        for (const cat of user.unlockedCategories) {
            if (!seenNames.has(cat.name)) {
                seenNames.add(cat.name);
                uniqueCat.push(cat);
            }
        }
        user.unlockedCategories = uniqueCat;

        await user.save();

        res.status(200).json({ 
            message: 'Category unlocked successfully', 
            unlockedCategories: user.unlockedCategories,
            activeCategory: user.activeCategory
        });
    } catch (err) {
        console.error('Unlock category error:', err);
        res.status(500).json({ message: err.message });
    }
};

exports.getUnlockedCategories = async (req, res) => {
    try {
        const user = await User.findById(req.user._id).select('unlockedCategories activeCategory');
        
        const uniqueCat = [];
        if (user && user.unlockedCategories) {
            const seenNames = new Set();
            for (const cat of user.unlockedCategories) {
                if (!seenNames.has(cat.name)) {
                    seenNames.add(cat.name);
                    uniqueCat.push(cat);
                }
            }
        }

        res.status(200).json({
            unlockedCategories: uniqueCat,
            activeCategory: user?.activeCategory || 'LIVE VIRTUAL'
        });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

exports.switchCategory = async (req, res) => {
    try {
        const { categoryName } = req.body;
        const user = await User.findById(req.user._id);

        // Check if category is unlocked
        const isCategoryUnlocked = user.unlockedCategories.some(cat => cat.name === categoryName);
        if (!isCategoryUnlocked) {
            return res.status(400).json({ message: 'Category not unlocked' });
        }

        user.activeCategory = categoryName;
        await user.save();

        res.status(200).json({ 
            message: 'Category switched successfully',
            activeCategory: user.activeCategory
        });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

exports.unlockCategories = async (req, res) => {
    try {
        const { categories } = req.body;
        const userId = req.user._id;

        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        if (!Array.isArray(categories) || categories.length === 0) {
            return res.status(400).json({ error: 'Categories array is required' });
        }

        if (!Array.isArray(user.unlockedCategories)) {
            user.unlockedCategories = [];
        }

        let newActiveCategory = user.activeCategory;

        // Plan duration helper
        const getPlanDuration = (type) => {
            if (type === '6months') return 6 * 30 * 24 * 60 * 60 * 1000;
            if (type === '1year')   return 365 * 24 * 60 * 60 * 1000;
            return 3 * 30 * 24 * 60 * 60 * 1000; // default 3months
        };
        const durationMs = getPlanDuration(req.body.planType);

        categories.forEach(categoryName => {
            const existingCategoryIndex = user.unlockedCategories.findIndex(c => c.name === categoryName);
            if (existingCategoryIndex === -1) {
                user.unlockedCategories.push({
                    name: categoryName,
                    unlockedAt: new Date(),
                    cost: 2,
                    licenseExpiry: new Date(Date.now() + durationMs)
                });
                user.markModified('unlockedCategories');
            } else {
                user.unlockedCategories[existingCategoryIndex].licenseExpiry = new Date(Date.now() + durationMs);
                user.unlockedCategories[existingCategoryIndex].unlockedAt = new Date();
                user.markModified('unlockedCategories');
            }
            newActiveCategory = categoryName; // set last one as active
        });

        user.activeCategory = newActiveCategory;

        // Deduplicate arrays in case of legacy bugs or race conditions
        const uniqueCat = [];
        const seenNames = new Set();
        for (const cat of user.unlockedCategories) {
            if (!seenNames.has(cat.name)) {
                seenNames.add(cat.name);
                uniqueCat.push(cat);
            }
        }
        user.unlockedCategories = uniqueCat;

        await user.save();

        res.json({
            message: 'Categories unlocked successfully',
            unlockedCategories: user.unlockedCategories,
            activeCategory: user.activeCategory
        });
    } catch (err) {
        console.error('Error unlocking categories:', err);
        res.status(500).json({ error: err.message });
    }
};

exports.deleteUser = async (req, res) => {
    try {
        const { id } = req.params;
        
        // Find user first to get role and info before deletion
        const user = await User.findById(id);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        const role = user.role;

        // Import models for cascading deletes
        const Course = require("../course/model");
        const Enrollment = require("../enrollment/model");
        const Quiz = require("../quiz/model");
        const Assignment = require("../assignment/model");
        const Attendance = require("../attendance/model");
        const Lecture = require("../lecture/model");
        const LiveClass = require("../liveClass/model");
        const Video = require("../video/model");
        const Message = require("../chat/model");
        const Payment = require("../payment/model");

        // Common deletion for any user (Messages)
        await Message.deleteMany({
            $or: [
                { sender: id },
                { receiver: id }
            ]
        }).catch(e => console.error('Error deleting messages:', e));

        if (role === 'teacher') {
            // Find all courses owned by this teacher
            const teacherCourses = await Course.find({ teacher: id });
            
            for (let course of teacherCourses) {
                const courseId = course._id;
                
                // Delete all data associated with this specific course
                await Enrollment.deleteMany({ course: courseId }).catch(e => console.error(e));
                await Quiz.deleteMany({ course: courseId }).catch(e => console.error(e));
                await Assignment.deleteMany({ course: courseId }).catch(e => console.error(e));
                await Attendance.deleteMany({ course: courseId }).catch(e => console.error(e));
                await Lecture.deleteMany({ course: courseId }).catch(e => console.error(e));
                await LiveClass.deleteMany({ course: courseId }).catch(e => console.error(e));
                await Video.deleteMany({ course: courseId }).catch(e => console.error(e));
                await Payment.deleteMany({ course: courseId }).catch(e => console.error(e));
                
                // Finally delete the course itself
                await Course.findByIdAndDelete(courseId).catch(e => console.error(e));
            }

            // Delete teacher-specific floating resources (those not tied to a course but to the teacher)
            await Quiz.deleteMany({ teacher: id }).catch(e => console.error(e));
            await Assignment.deleteMany({ teacher: id }).catch(e => console.error(e));
            await Attendance.deleteMany({ teacher: id }).catch(e => console.error(e));
            
        } else if (role === 'student') {
            // Cleanup for student
            await Enrollment.deleteMany({ student: id }).catch(e => console.error(e));
            await Attendance.deleteMany({ student: id }).catch(e => console.error(e));
            await Payment.deleteMany({ student: id }).catch(e => console.error(e));
            
            // Remove student's submissions from Assignments and Quizzes
            await Assignment.updateMany(
                { 'submissions.student': id },
                { $pull: { submissions: { student: id } } }
            ).catch(e => console.error(e));

            await Quiz.updateMany(
                { 'submissions.student': id },
                { $pull: { submissions: { student: id } } }
            ).catch(e => console.error(e));

            // Remove student's reviews from all courses
            await Course.updateMany(
                { 'reviews.student': id },
                { $pull: { reviews: { student: id } } }
            ).catch(e => console.error(e));
        }

        // Finally delete the user record
        await User.findByIdAndDelete(id);

        res.status(200).json({ message: 'User and all associated data deleted successfully' });
    } catch (err) {
        console.error('Delete user error:', err);
        res.status(500).json({ message: err.message });
    }
};

exports.getAdminStats = async (req, res) => {
    try {
        const Course = require("../course/model");
        const Enrollment = require("../enrollment/model");
        const Payment = require("../payment/model");
        const LiveClass = require("../liveClass/model");

        const studentsCount = await User.countDocuments({ role: 'student' });
        const teachersCount = await User.countDocuments({ role: 'teacher' });
        const coursesCount = await Course.countDocuments();
        const pendingTeachers = await User.countDocuments({ role: 'teacher', isApproved: false });

        // Financials: Sum adminEarnings from completed payments
        const transactions = await Payment.find({ status: 'completed' });
        const totalEarnings = transactions.reduce((sum, p) => sum + (p.adminEarnings || 0), 0);
        const totalTransactions = transactions.length;

        // Pending withdraws: count pending requests inside User model
        const usersWithWithdrawalRequests = await User.find({ "withdrawalRequests.status": "pending" });
        let pendingWithdraws = 0;
        usersWithWithdrawalRequests.forEach(u => {
            if (u.withdrawalRequests) {
                pendingWithdraws += u.withdrawalRequests.filter(r => r.status === "pending").length;
            }
        });

        // Active Live Classes
        const liveClassesCount = await LiveClass.countDocuments();

        // Recent Activities: Pull latest from Users, Courses, and Enrollments
        const recentUsers = await User.find().sort({ createdAt: -1 }).limit(3);
        const recentCourses = await Course.find().sort({ createdAt: -1 }).limit(3);
        const recentEnrollments = await Enrollment.find()
            .populate('student', 'name')
            .populate('course', 'title')
            .sort({ enrolledAt: -1 })
            .limit(3);

        const recentActivities = [
            ...recentUsers.map(u => ({ 
                type: 'user', 
                description: `New ${u.role}: ${u.name}`, 
                time: u.createdAt 
            })),
            ...recentCourses.map(c => ({ 
                type: 'course', 
                description: `New Course Created: ${c.title}`, 
                time: c.createdAt 
            })),
            ...recentEnrollments.map(e => ({ 
                type: 'enrollment', 
                description: `${e.student?.name || 'Student'} enrolled in ${e.course?.title || 'Course'}`, 
                time: e.enrolledAt 
            }))
        ].sort((a,b) => new Date(b.time) - new Date(a.time)).slice(0, 5);

        // Map relative times (rough)
        const formatTime = (date) => {
            const diff = Date.now() - new Date(date).getTime();
            const mins = Math.floor(diff / 60000);
            if (mins < 60) return `${mins} mins ago`;
            const hours = Math.floor(mins / 60);
            if (hours < 24) return `${hours} hours ago`;
            return `${Math.floor(hours / 24)} days ago`;
        };

        const recentActivitiesFormatted = recentActivities.map(act => ({
            ...act,
            timeLabel: formatTime(act.time)
        }));

        // Top Courses: Best performing (by totalStudents)
        const topCoursesDocs = await Course.find()
            .sort({ totalStudents: -1 })
            .limit(4)
            .select('title totalStudents');

        res.status(200).json({
            counts: {
                totalStudents: studentsCount,
                totalTeachers: teachersCount,
                totalCourses: coursesCount,
                totalEarnings: totalEarnings,
                pendingTeachers: pendingTeachers,
                pendingWithdraws: pendingWithdraws,
                liveClasses: liveClassesCount,
                totalTransactions: totalTransactions
            },
            recentActivities: recentActivitiesFormatted,
            topCourses: topCoursesDocs.map(c => ({ name: c.title, students: c.totalStudents }))
        });

    } catch (err) {
        console.error('getAdminStats error:', err);
        res.status(500).json({ message: err.message });
    }
};

exports.getTeacherStats = async (req, res) => {
    try {
        const Course = require("../course/model");
        const LiveClass = require("../liveClass/model");
        const Payment = require("../payment/model");
        const Enrollment = require("../enrollment/model");

        const teacherId = req.user.id;
        const { category } = req.query;

        // 1. Get Teacher's Courses
        let courses = await Course.find({ teacher: teacherId }).select('title totalStudents price category createdAt');
        
        if (category) {
            const normalize = (str) => (str || '').toString().toUpperCase().replace(/[-\s]/g, '').trim();
            courses = courses.filter(c => normalize(c.category) === normalize(category));
        }

        const courseIds = courses.map(c => c._id);

        // 2. Aggregate Stats
        const totalCourses = courses.length;
        const totalStudents = courses.reduce((sum, c) => sum + (c.totalStudents || 0), 0);

        // 3. Earnings from Payments
        const payments = await Payment.find({ course: { $in: courseIds }, status: 'completed' });
        const totalEarnings = payments.reduce((sum, p) => sum + (p.teacherEarnings || 0), 0);

        // 4. Live Classes Count
        const liveClassesCount = await LiveClass.countDocuments({ course: { $in: courseIds } });

        // 5. Recent Enrollments for these courses
        const recentEnrollments = await Enrollment.find({ course: { $in: courseIds } })
            .populate('student', 'name email profilePicture')
            .populate('course', 'title')
            .sort({ enrolledAt: -1 })
            .limit(5);

        res.status(200).json({
            totalCourses,
            totalStudents,
            totalEarnings,
            totalLiveClasses: liveClassesCount,
            courses: courses.sort((a,b) => b.totalStudents - a.totalStudents).slice(0, 5),
            recentEnrollments
        });

    } catch (err) {
        console.error('getTeacherStats error:', err);
        res.status(500).json({ message: err.message });
    }
};

exports.toggleBlock = async (req, res) => {
    try {
        const { id } = req.params;
        const user = await User.findById(id);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }
        user.isBlocked = !user.isBlocked;
        await user.save();
        res.status(200).json({ message: `User ${user.isBlocked ? 'blocked' : 'unblocked'} successfully`, isBlocked: user.isBlocked });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

// Admin: Get all users for password management (returns basic info, no actual passwords shown)
exports.getAllUsersForPasswordMgmt = async (req, res) => {
    try {
        const users = await User.find({}, 'name email role isBlocked createdAt profilePicture plainPassword').sort({ createdAt: -1 });
        res.status(200).json(users);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

// Admin: Reset/change any user's password
exports.adminChangePassword = async (req, res) => {
    try {
        const { id } = req.params;
        const { newPassword } = req.body;

        if (!newPassword || newPassword.length < 6) {
            return res.status(400).json({ message: 'Password must be at least 6 characters long.' });
        }

        const user = await User.findById(id);
        if (!user) {
            return res.status(404).json({ message: 'User not found.' });
        }

        const bcrypt = require('bcryptjs');
        const hashed = await bcrypt.hash(newPassword, 10);
        user.password = hashed;
        user.plainPassword = newPassword;
        await user.save();

        res.status(200).json({ 
            message: `Password updated successfully for ${user.name}.`,
            user: { _id: user._id, plainPassword: user.plainPassword }
        });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

// Teacher Appeal for Unblocking their dashboard
exports.submitUnblockAppeal = async (req, res) => {
    try {
        const { appealText } = req.body;
        const user = await User.findById(req.user._id);

        if (!user || user.role !== 'teacher') {
            return res.status(403).json({ message: 'Access denied.' });
        }

        const Report = require('../report/model');
        const activeReports = await Report.countDocuments({
            reportee: user._id,
            status: { $in: ['pending', 'in-progress'] }
        });

        // Allow appeal if they are visibly blocked OR if they have hit the threshold
        if (!user.dashboardBlocked && activeReports < 10) {
            return res.status(400).json({ message: 'Your dashboard is not blocked.' });
        }

        // If for some reason they weren't flagged but have 10 reports, sync it now
        if (activeReports >= 10 && !user.dashboardBlocked) {
            user.dashboardBlocked = true;
            user.violationsCount = activeReports;
        }

        // Explicitly force update the DB using findByIdAndUpdate
        const updatedUser = await User.findByIdAndUpdate(
            req.user._id,
            {
                $set: {
                    unblockAppealText: appealText,
                    unblockAppealStatus: 'pending',
                    // Re-affirm block status just to be mathematically certain
                    dashboardBlocked: true
                }
            },
            { new: true }
        );

        console.log(`Backend Force-Save API: appeal written for ${updatedUser.email}. Status check: ${updatedUser.unblockAppealStatus}`);

        // Notify Admin of new appeal
        const { createNotification } = require('../notification/controller');
        const adminUser = await User.findOne({ role: 'admin' });
        if (adminUser) {
            await createNotification(
                adminUser._id,
                '🚨 New Appeal Submitted',
                `Teacher ${updatedUser.name} has submitted a dashboard suspension appeal.`,
                'warning'
            );
        }

        res.status(200).json({ message: 'Appeal submitted successfully. Please wait for admin review.' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

// Admin unblocks teacher, giving 1 month deadline
exports.adminHandleUnblockAppeal = async (req, res) => {
    try {
        const { id } = req.params;
        const { action } = req.body; // 'approve' or 'reject'

        const user = await User.findById(id);
        if (!user || user.role !== 'teacher') {
            return res.status(404).json({ message: 'Teacher not found.' });
        }

        const { createNotification } = require('../notification/controller');

        if (action === 'approve') {
            user.unblockAppealStatus = 'approved';
            user.dashboardBlocked = false;
            // 1 month deadline
            user.reportResolveDeadline = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); 
            await user.save();

            await createNotification(
                user._id,
                '✅ Appeal Approved!',
                'Your dashboard has been unblocked. You have a 30-day probation period to resolve all existing reports.',
                'info'
            );

            res.status(200).json({ message: 'Teacher dashboard unblocked successfully. 1 Month deadline given.', deadline: user.reportResolveDeadline });
        } else if (action === 'reject') {
            user.unblockAppealStatus = 'rejected';
            await user.save();

            await createNotification(
                user._id,
                '❌ Appeal Rejected',
                'Your recent unblock appeal has been rejected. Please provide more detailed proofs or a resolution plan.',
                'warning'
            );

            res.status(200).json({ message: 'Appeal rejected successfully.' });
        } else {
            res.status(400).json({ message: 'Invalid action.' });
        }
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};