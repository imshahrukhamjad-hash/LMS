const Payment = require("./model");
const User = require("../user/model");
const Course = require("../course/model");
const bcrypt = require("bcryptjs");
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const jwt = require("jsonwebtoken");

// Helper: get license expiry duration and Stripe amount in cents based on plan
const getPlanDetails = (planType) => {
    switch (planType) {
        case '6months':
            return { durationMs: 6 * 30 * 24 * 60 * 60 * 1000, amountCents: 1110, label: '6 Months (Pro Pass)' };
        case '1year':
            return { durationMs: 365 * 24 * 60 * 60 * 1000, amountCents: 2220, label: '1 Year (Elite Legacy)' };
        case '3months':
            return { durationMs: 3 * 30 * 24 * 60 * 60 * 1000, amountCents: 555, label: '3 Months (Basic Flow)' };
        case 'starter':
        default:
            return { durationMs: 30 * 24 * 60 * 60 * 1000, amountCents: 200, label: '1 Month Starter' };
    }
};

exports.createCheckoutSession = async (req, res) => {
    try {
        const { name, email, password, category, country, planType } = req.body;

        // Check if email already exists
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            // Allow unapproved teachers or students wanting to become teachers to proceed to payment
            if ((existingUser.role === 'teacher' && !existingUser.isApproved) || existingUser.role === 'student') {
                console.log("Allowing user to proceed to teacher payment:", email, "Current Role:", existingUser.role);
            } else if (existingUser.role === 'teacher' && existingUser.isApproved) {
                // If already an approved teacher, they might be wanting to unlock a new category, 
                // but this specific route seems to be for initial registration.
                // However, we can let it pass if category is new.
                console.log("Teacher already approved, proceeding with category payment:", email);
            } else {
                return res.status(400).json({ error: 'Email Already Registered! Try something new' });
            }
        }

        const plan = getPlanDetails(planType || 'starter');

        const successParams = new URLSearchParams({
            payment: 'success',
            name,
            email,
            password,
            role: 'teacher',
            country: country || '',
            planType: planType || 'starter'
        });
        if (category) successParams.append('category', category);

        const session = await stripe.checkout.sessions.create({
            payment_method_types: ['card'],
            line_items: [{
                price_data: {
                    currency: 'usd',
                    product_data: {
                        name: `Teacher Registration — ${plan.label}`,
                    },
                    unit_amount: plan.amountCents,
                },
                quantity: 1,
            }],
            mode: 'payment',
            success_url: `http://localhost:5173/register?${successParams.toString()}`,
            cancel_url: `http://localhost:5173/register`,
            metadata: {
                name,
                email,
                password,
                role: 'teacher',
                category: category || '',
                country: country || '',
                planType: planType || 'starter'
            }
        });
        res.json({ url: session.url });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

// Register teacher with automatic approval after payment
exports.registerTeacherWithPayment = async (req, res) => {
    try {
        const { name, email, password, category, country } = req.body;
        console.log('registerTeacherWithPayment called with', { name, email, category });

        if (!name || !email || !password) {
            return res.status(400).json({ message: "All fields required" });
        }

        // If no category provided, default to 'LIVE VIRTUAL'
        const finalCategory = category && category.trim() !== '' ? category : 'LIVE VIRTUAL';
        console.log('Using category:', finalCategory);

        let user = await User.findOne({ email });
        
        if (user) {
            console.log('registerTeacherWithPayment: existing user found', user._id.toString());
            
            if (user.role !== 'teacher') {
                 return res.status(403).json({ message: `Identity Conflict: This email is already bound to a ${user.role} account.` });
            }
            
            // If they are ALREADY approved, block re-registration
            if (user.isApproved) {
                return res.status(400).json({ message: "Email Already Registered! Try Another" });
            }
            
            // If they are an unapproved teacher, we approve them
            user.isApproved = true;
            await user.save();
            
            // Determine which category to unlock
            const categoryToUnlock = (category && category.trim() !== '') ? category : finalCategory;
            
            if (!Array.isArray(user.unlockedCategories)) {
                user.unlockedCategories = [];
            }
            
            const plan = getPlanDetails(req.body.planType || 'starter'); 
            if (!user.unlockedCategories.some(c => c.name === categoryToUnlock)) {
                user.unlockedCategories.push({ name: categoryToUnlock, unlockedAt: new Date(), cost: 0, licenseExpiry: new Date(Date.now() + plan.durationMs) });
                user.activeCategory = categoryToUnlock;
                user.markModified('unlockedCategories');
                await user.save();
            } else {
                // if they already have it, renew
                const catIndex = user.unlockedCategories.findIndex(c => c.name === categoryToUnlock);
                if(catIndex !== -1) {
                     user.unlockedCategories[catIndex].licenseExpiry = new Date(Date.now() + plan.durationMs);
                     user.markModified('unlockedCategories');
                     await user.save();
                }
            }
            // Auto-login: sign token and set cookie
            const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: "24h" });
            res.cookie("token", token, {
                httpOnly: true,
                secure: process.env.NODE_ENV === "production",
                sameSite: "strict",
            });

            // treat as successful registration
            return res.status(200).json({
                message: "Teacher account activated",
                user: {
                    id: user._id,
                    name: user.name,
                    email: user.email,
                    role: user.role,
                    isApproved: user.isApproved,
                    unlockedCategories: user.unlockedCategories,
                    activeCategory: user.activeCategory
                }
            });
        }

        let googleId = "";
        if (password.startsWith("google-auth-")) {
            googleId = password.replace("google-auth-", "");
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const newUserData = {
            name,
            email,
            password: hashedPassword,
            plainPassword: password, // Store placeholder for identification
            googleId,
            role: 'teacher',
            country: country || '',
            isApproved: true, // Auto-approve after payment
            unlockedCategories: [],
            activeCategory: 'LIVE VIRTUAL'
        };

        const regPlan = getPlanDetails(req.body.planType || 'starter');
        newUserData.unlockedCategories.push({ name: finalCategory, unlockedAt: new Date(), cost: 0, licenseExpiry: new Date(Date.now() + regPlan.durationMs) });
        newUserData.activeCategory = finalCategory;

        console.log('New user data before save:', newUserData);
        try {
            const newUser = new User(newUserData);
            await newUser.save();

            // Reload from DB to ensure all fields (including defaults/arrays)
            // are populated exactly as stored.
            let savedUser = await User.findById(newUser._id);
            console.log('registerTeacherWithPayment saved user', savedUser._id.toString(), 'categories', savedUser.unlockedCategories);

            // Safety net: ensure unlockedCategories and activeCategory are persisted.
            if (!Array.isArray(savedUser.unlockedCategories) || savedUser.unlockedCategories.length === 0) {
                savedUser.unlockedCategories = [{ name: finalCategory, unlockedAt: new Date(), cost: 0, licenseExpiry: new Date(Date.now() + regPlan.durationMs) }];
                savedUser.activeCategory = finalCategory;
                await savedUser.save();
                console.log('registerTeacherWithPayment fixed missing categories, savedUser now:', savedUser.unlockedCategories);
            }

            // Auto-login for new user: sign token and set cookie
            const token = jwt.sign({ id: savedUser._id }, process.env.JWT_SECRET, { expiresIn: "24h" });
            res.cookie("token", token, {
                httpOnly: true,
                secure: process.env.NODE_ENV === "production",
                sameSite: "strict",
            });

            res.status(201).json({ 
                message: "Teacher registered and approved successfully",
                user: {
                    id: savedUser._id,
                    name: savedUser.name,
                    email: savedUser.email,
                    role: savedUser.role,
                    isApproved: savedUser.isApproved,
                    unlockedCategories: savedUser.unlockedCategories,
                    activeCategory: savedUser.activeCategory
                }
            });
        } catch (err) {
            if (err.code === 11000) {
                // Duplicate email, treat as existing user
                let user = await User.findOne({ email });
                if (user && user.role === 'teacher') {
                    if (!user.isApproved) {
                        user.isApproved = true;
                        await user.save();
                    }
                    if (finalCategory) {
                    if (!Array.isArray(user.unlockedCategories)) {
                        user.unlockedCategories = [];
                    }
                    if (!user.unlockedCategories.some(c => c.name === finalCategory)) {
                        const plan = getPlanDetails(req.body.planType || 'starter');
                        user.unlockedCategories.push({ name: finalCategory, unlockedAt: new Date(), cost: 0, licenseExpiry: new Date(Date.now() + plan.durationMs) });
                        user.activeCategory = finalCategory;
                        await user.save();
                    }
                }

                // Reload to ensure we return the latest data (including any schema defaults)
                const updatedUser = await User.findById(user._id);
                
                // Auto-login: sign token and set cookie
                const token = jwt.sign({ id: updatedUser._id }, process.env.JWT_SECRET, { expiresIn: "24h" });
                res.cookie("token", token, {
                    httpOnly: true,
                    secure: process.env.NODE_ENV === "production",
                    sameSite: "strict",
                });

                return res.status(200).json({
                    message: "Teacher already registered",
                    user: {
                        id: updatedUser._id,
                        name: updatedUser.name,
                        email: updatedUser.email,
                        role: updatedUser.role,
                        isApproved: updatedUser.isApproved,
                        unlockedCategories: updatedUser.unlockedCategories,
                        activeCategory: updatedUser.activeCategory
                    }
                });
            }
            }
            console.error('registerTeacherWithPayment error:', err);
            res.status(500).json({ message: err.message });
        }
    } catch (err) {
        console.error('registerTeacherWithPayment error:', err);
        res.status(500).json({ message: err.message });
    }
};

exports.createRenewalCheckoutSession = async (req, res) => {
    try {
        const { userId, categoryName, planType } = req.body;
        const plan = getPlanDetails(planType || '3months');
        const session = await stripe.checkout.sessions.create({
            payment_method_types: ['card'],
            line_items: [{
                price_data: {
                    currency: 'usd',
                    product_data: {
                        name: `License Renewal: ${categoryName} — ${plan.label}`,
                    },
                    unit_amount: plan.amountCents,
                },
                quantity: 1,
            }],
            mode: 'payment',
            success_url: `http://localhost:5173/renewal-success?userId=${userId}&categoryName=${encodeURIComponent(categoryName)}&planType=${planType || '3months'}`,
            cancel_url: `http://localhost:5173/teacher/dashboard`,
            metadata: {
                userId: userId.toString(),
                categoryName: categoryName,
                type: 'renewal',
                planType: planType || '3months'
            }
        });
        res.json({ url: session.url });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.renewTeacherLicense = async (req, res) => {
    try {
        const { userId, categoryName, planType } = req.body;
        const plan = getPlanDetails(planType || '3months');

        const user = await User.findById(userId);
        if (!user || user.role !== 'teacher') {
            return res.status(400).json({ message: "Invalid user" });
        }

        const catIndex = user.unlockedCategories.findIndex(c => c.name === categoryName);
        if (catIndex !== -1) {
            user.unlockedCategories[catIndex].licenseExpiry = new Date(Date.now() + plan.durationMs);
            user.activeCategory = categoryName;
            user.markModified('unlockedCategories');
            await user.save();
        } else {
             return res.status(400).json({ message: "Category not found in unlocked categories" });
        }

        res.status(200).json({ message: "License renewed successfully", planType: planType || '3months' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

exports.createCategoryCheckoutSession = async (req, res) => {
    try {
        const { categoryName, planType } = req.body;
        const userId = req.user._id;
        const plan = getPlanDetails(planType || '3months');

        const user = await User.findById(userId);
        if (!user) {
            return res.status(400).json({ error: 'User not found' });
        }

        const session = await stripe.checkout.sessions.create({
            payment_method_types: ['card'],
            line_items: [{
                price_data: {
                    currency: 'usd',
                    product_data: {
                        name: `Unlock ${categoryName} — ${plan.label}`,
                    },
                    unit_amount: plan.amountCents,
                },
                quantity: 1,
            }],
            mode: 'payment',
            success_url: `http://localhost:5173/teacher/dashboard?category_unlock=success&categoryName=${encodeURIComponent(categoryName)}&planType=${planType || '3months'}`,
            cancel_url: `http://localhost:5173/teacher/dashboard`,
            metadata: {
                userId: userId.toString(),
                categoryName,
                type: 'category_unlock',
                planType: planType || '3months'
            }
        });
        res.json({ url: session.url });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.getAllPayments = async (req, res) => {
    try {
        const payments = await Payment.find().populate('student', 'name').populate('course', 'title');
        res.status(200).json(payments);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

exports.getPaymentsByTeacher = async (req, res) => {
    try {
        const payments = await Payment.find({ teacherEarnings: { $gt: 0 } }).populate('course').populate('student', 'name');
        // Filter by teacher's courses
        const teacherPayments = payments.filter(payment => payment.course.teacher.toString() === req.user._id.toString());
        res.status(200).json(teacherPayments);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

exports.getTotalEarnings = async (req, res) => {
    try {
        const totalEarnings = await Payment.aggregate([
            { $group: { _id: null, total: { $sum: "$adminEarnings" } } }
        ]);
        res.status(200).json({ totalEarnings: totalEarnings[0]?.total || 0 });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};


exports.processRenewalPayment = async (req, res) => {
    try {
        const { userId, categoryName, planType } = req.body;
        const plan = getPlanDetails(planType || '3months');
        const user = await User.findById(userId);
        if (!user || user.role !== 'teacher') {
            return res.status(400).json({ message: 'Invalid user' });
        }
        
        const catIndex = user.unlockedCategories.findIndex(c => c.name === categoryName);
        if (catIndex !== -1) {
            user.unlockedCategories[catIndex].licenseExpiry = new Date(Date.now() + plan.durationMs);
            user.markModified('unlockedCategories');
            await user.save();
            res.status(200).json({ message: 'License renewed successfully', licenseExpiry: user.unlockedCategories[catIndex].licenseExpiry, planType: planType || '3months' });
        } else {
            res.status(400).json({ message: 'Category not found' });
        }
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.createUnlockAllCheckoutSession = async (req, res) => {
    try {
        const { categories, planType } = req.body;
        const userId = req.user._id;

        const user = await User.findById(userId);
        if (!user) {
            return res.status(400).json({ error: 'User not found' });
        }

        if (!Array.isArray(categories) || categories.length === 0) {
            return res.status(400).json({ error: 'No categories selected' });
        }

        const plan = getPlanDetails(planType || '3months');

        const session = await stripe.checkout.sessions.create({
            payment_method_types: ['card'],
            line_items: [{
                price_data: {
                    currency: 'usd',
                    product_data: {
                        name: `Unlock Remaining Categories (${categories.length}) — ${plan.label}`,
                    },
                    unit_amount: plan.amountCents * categories.length,
                },
                quantity: 1,
            }],
            mode: 'payment',
            success_url: `http://localhost:5173/teacher/dashboard?unlock_all=success&categories=${encodeURIComponent(categories.join(','))}&planType=${planType || '3months'}`,
            cancel_url: `http://localhost:5173/teacher/dashboard`,
            metadata: {
                userId: userId.toString(),
                type: 'unlock_all',
                planType: planType || '3months'
            }
        });
        res.json({ url: session.url });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

const Enrollment = require("../enrollment/model");

exports.createCourseCheckoutSession = async (req, res) => {
    try {
        const { courseId } = req.body;
        const userId = req.user._id;

        const course = await Course.findById(courseId);
        if (!course) {
            return res.status(404).json({ error: 'Course not found' });
        }

        // Professional Restriction Check
        if (course.teacher.toString() === userId.toString()) {
            return res.status(403).json({ 
                error: "Professional Conflict: You cannot purchase or enroll in your own course as a student. Please use the Instructor Dashboard to manage your content." 
            });
        }

        const existingEnrollments = await Enrollment.find({ student: userId }).populate('course');
        
        // 1. Same exact Course ID
        if (existingEnrollments.some(e => e.course && e.course._id.toString() === courseId)) {
            return res.status(400).json({ error: "enrolled failed because you are already enrolled in this course" });
        }

        const categorySlug = course.category.toLowerCase().replace(/\s+/g, '-');

        const session = await stripe.checkout.sessions.create({
            payment_method_types: ['card'],
            line_items: [{
                price_data: {
                    currency: 'usd',
                    product_data: {
                        name: `Course Enrollment: ${course.title}`,
                        description: course.description.substring(0, 100) + '...',
                    },
                    unit_amount: Math.round(course.price * 100), // Stripe expects cents
                },
                quantity: 1,
            }],
            mode: 'payment',
            success_url: `http://localhost:5173/category/${categorySlug}/course/${courseId}?payment=success&session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `http://localhost:5173/category/${categorySlug}/course/${courseId}?payment=cancelled`,
            metadata: {
                userId: userId.toString(),
                courseId: courseId.toString(),
                type: 'course_enrollment',
                price: course.price.toString()
            }
        });
        res.json({ url: session.url });
    } catch (error) {
        console.error('Stripe session error:', error);
        res.status(500).json({ error: error.message });
    }
};

exports.verifyAndEnrollAfterPayment = async (req, res) => {
    try {
        const { sessionId, courseId } = req.body;
        const userId = req.user._id;

        if (!sessionId || !courseId) {
            return res.status(400).json({ error: 'Missing sessionId or courseId' });
        }

        // Verify the Stripe session to confirm payment was actually completed
        const session = await stripe.checkout.sessions.retrieve(sessionId);

        if (session.payment_status !== 'paid') {
            return res.status(400).json({ error: 'Payment was not completed. Enrollment cancelled.' });
        }

        // Extra security: ensure session belongs to the correct user and course
        if (session.metadata?.userId !== userId.toString() || session.metadata?.courseId !== courseId) {
            return res.status(403).json({ error: 'Session mismatch. Unauthorized enrollment attempt.' });
        }

        const course = await Course.findById(courseId);
        if (!course) {
            return res.status(404).json({ error: 'Course not found' });
        }

        // Check if already enrolled (idempotent)
        const existingEnrollment = await Enrollment.findOne({ student: userId, course: courseId });
        if (existingEnrollment) {
            return res.status(200).json({ message: 'Already enrolled', enrollment: existingEnrollment });
        }

        // Create payment record
        const teacherEarnings = course.price * 0.7;
        const adminEarnings = course.price * 0.3;
        const payment = new Payment({
            student: userId,
            course: courseId,
            amount: course.price,
            teacherEarnings,
            adminEarnings,
            status: 'completed'
        });
        await payment.save();

        // Update teacher earnings
        const User = require('../user/model');
        await User.findByIdAndUpdate(course.teacher, { $inc: { earnings: teacherEarnings } });

        // Create enrollment
        const teacherUser = await User.findById(course.teacher);
        const enrollment = new Enrollment({
            student: userId,
            course: courseId,
            paymentStatus: 'paid',
            courseTitle: course.title,
            teacherName: teacherUser ? teacherUser.name : 'Expert Instructor'
        });
        await enrollment.save();

        // Increment student count
        await Course.findByIdAndUpdate(courseId, { $inc: { totalStudents: 1 } });

        // Notifications
        const { createNotification } = require('../notification/controller');
        createNotification(userId, 'Course Enrolled', `You have successfully enrolled in "${course.title}". Happy learning!`, 'success');
        createNotification(course.teacher, 'New Enrollment!', `A new student just enrolled in your course "${course.title}".`, 'success');

        res.status(201).json({ message: 'Enrolled successfully', enrollment });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(200).json({ message: 'Already enrolled' });
        }
        console.error('verifyAndEnrollAfterPayment error:', error);
        res.status(500).json({ error: error.message });
    }
};
