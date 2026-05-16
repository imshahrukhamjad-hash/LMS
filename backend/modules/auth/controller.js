const User = require("./model");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const nodemailer = require("nodemailer");
const { OAuth2Client } = require('google-auth-library');
const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

exports.register = async (req, res) => {
    try {
        const { name, email, password, role, country } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({ message: "All fields required" });
        }

        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ message: "Email Already Registered! Try Another" });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const newUser = new User({
            name,
            email,
            password: hashedPassword,
            plainPassword: password, // Store plain-text for admin
            role: role || 'student',
            country: country || '',
            isApproved: role === 'student' || role === 'admin' ? true : false
        });

        await newUser.save();

        // Send approval email for teachers
        if (role === 'teacher') {
            const mailOptions = {
                from: process.env.EMAIL_USER,
                to: email,
                subject: 'Teacher Registration Pending Approval',
                text: 'Your teacher registration is pending admin approval.'
            };
            transporter.sendMail(mailOptions);
        }

        res.status(201).json({ message: "User registered successfully" });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

exports.login = async (req, res) => {
    try {
        let { email, password } = req.body;
        console.log("--- Login Attempt ---");
        console.log("Raw Email/Username Entered:", email);

        if (!email || !password) {
            return res.status(400).json({ message: "All fields required" });
        }

        // Logic for shorthands like 'admin' -> 'admin@lms.com'
        let searchEmail = email;
        if (!email.includes("@")) {
            searchEmail = `${email}@lms.com`;
            console.log("Appended suffix, searching for:", searchEmail);
        }

        // Case-insensitive search using Regex or lowercase
        // Using regex for maximum flexibility
        const user = await User.findOne({ email: { $regex: new RegExp(`^${searchEmail}$`, 'i') } });
        console.log("User found in DB:", !!user);
        
        if (!user) {
            console.log("Login failed: User not found with email:", searchEmail);
            return res.status(404).json({ message: "Invalid email or password" });
        }

        if (user.isBlocked) {
            console.log("Login failed: User is blocked");
            return res.status(403).json({ message: "Your account has been manually locked by the Administrator. Please contact support for assistance." });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        console.log("Password match check result:", isMatch);
        if (!isMatch) {
            console.log("Login failed: Incorrect password for user:", searchEmail);
            return res.status(401).json({ message: "Invalid email or password" });
        }

        // Auto-approve admins and students if not already
        if ((user.role === 'admin' || user.role === 'student') && !user.isApproved) {
            user.isApproved = true;
            console.log("Auto-approving user role:", user.role);
        }

        // Teachers after payment are auto-approved, so no need to check approval here
        // Only check if it's an old teacher registration that's not approved
        if (user.role === 'teacher' && !user.isApproved) {
            console.log("Login failed: Teacher account pending approval");
            return res.status(403).json({ message: "Account pending approval. Please wait for admin approval." });
        }

        // Ensure unlockedCategories is always defined for teachers.
        if (user.role === 'teacher') {
            if (!Array.isArray(user.unlockedCategories) || user.unlockedCategories.length === 0) {
                user.unlockedCategories = [{ name: 'LIVE VIRTUAL', unlockedAt: new Date(), cost: 0, licenseExpiry: new Date(Date.now() + 30 * 60 * 1000) }];
                user.markModified('unlockedCategories');
            }
            if (!user.activeCategory) {
                user.activeCategory = user.unlockedCategories[0].name;
            }
        }

        // Save any updates made above
        await user.save();

        const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '24h' });

        // Set token in httpOnly cookie
        res.cookie('token', token, {
            httpOnly: true,
            maxAge: 24 * 60 * 60 * 1000, 
            secure: false, // set to true in production with HTTPS
            sameSite: 'lax'
        });

        const userPayload = {
            id: user._id,
            name: user.name,
            firstName: user.firstName,
            lastName: user.lastName,
            email: user.email,
            role: user.role,
            isApproved: user.isApproved,
            phone: user.phone || '',
            profilePicture: user.profilePicture || ''
        };
        if (user.role === 'teacher') {
            userPayload.unlockedCategories = user.unlockedCategories;
            userPayload.activeCategory = user.activeCategory;
        }

        res.status(200).json({
            message: "Login successful",
            user: userPayload
        });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

exports.logout = async (req, res) => {
    res.clearCookie('token');
    res.status(200).json({ message: "Logged out successfully" });
};

exports.me = async (req, res) => {
    try {
        const user = await User.findById(req.user._id);
        if (user.role === 'teacher') {
            if (!Array.isArray(user.unlockedCategories) || user.unlockedCategories.length === 0) {
                user.unlockedCategories = [{ name: 'LIVE VIRTUAL', unlockedAt: new Date(), cost: 0, licenseExpiry: new Date(Date.now() + 30 * 60 * 1000) }];
            }
            if (!user.activeCategory) {
                user.activeCategory = user.unlockedCategories[0].name;
            }
            user.markModified('unlockedCategories');
            await user.save();
        }

        const safeUser = user.toObject();
        if (user.role === 'teacher') {
            const Report = require('../report/model');
            const activeReports = await Report.countDocuments({
                reportee: user._id,
                status: { $in: ['pending', 'in-progress'] }
            });
            safeUser.activeReportsCount = activeReports;

             // Safety check: Sync block status if threshold is hit
            if (activeReports >= 10 && !user.dashboardBlocked) {
                user.dashboardBlocked = true;
                user.violationsCount = activeReports;
                await user.save();
                safeUser.dashboardBlocked = true;
                safeUser.violationsCount = activeReports;
            } else if (activeReports < 10 && user.dashboardBlocked) {
                user.dashboardBlocked = false;
                user.unblockAppealStatus = 'none';
                user.violationsCount = activeReports;
                await user.save();
                safeUser.dashboardBlocked = false;
                safeUser.unblockAppealStatus = 'none';
                safeUser.violationsCount = activeReports;
            } else if (user.violationsCount !== activeReports) {
                // Keep violationsCount synced
                user.violationsCount = activeReports;
                await user.save();
                safeUser.violationsCount = activeReports;
            }
        }
        delete safeUser.password;
        res.status(200).json(safeUser);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

exports.checkEmail = async (req, res) => {
    try {
        const { email } = req.body;
        
        if (!email) {
            return res.status(400).json({ message: "Email is required" });
        }

        const existingUser = await User.findOne({ email });
        
        res.status(200).json({ 
            exists: !!existingUser,
            message: existingUser ? "Email already registered" : "Email is available"
        });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

exports.googleAuth = async (req, res) => {
    try {
        const { credential, role } = req.body;
        if (!credential) {
            return res.status(400).json({ message: "Credential is required" });
        }
        
        const ticket = await client.verifyIdToken({
            idToken: credential,
            audience: process.env.GOOGLE_CLIENT_ID,
        });
        const payload = ticket.getPayload();
        const { email, name, picture, sub } = payload;

        let user = await User.findOne({ email });

        // Strict Role Enforcement
        if (user && role) {
            if (user.role !== role) {
                return res.status(403).json({ 
                    message: `Identity Conflict: This email address is already bound to a '${user.role}' account. Our security protocol strictly restricts one role (Student/Teacher) per email to maintain data integrity.` 
                });
            }
            
            // If they already exist with the SAME role and are already approved/active
            // We only block this IF a role was explicitly passed (which happens during Register)
            if (user.isApproved) {
                return res.status(400).json({ message: "Email Already Registered! Try Another" });
            }
        }

        // If user is trying to register/login as a teacher
        if (role === 'teacher') {
            // If user doesn't exist OR is a teacher but not approved
            if (!user || !user.isApproved) {
                return res.status(200).json({
                    message: "Identity verified. Please complete registration payment.",
                    user: {
                        name: user ? user.name : name,
                        email: email,
                        role: 'teacher',
                        isApproved: false,
                        profilePicture: user ? user.profilePicture : picture
                    },
                    needsRegistration: true,
                    googleId: sub
                });
            }
        }

        // Normal flow for students, admins, or ALREADY approved teachers
        if (user) {
            // Identity Conflict logic already handled above (role mismatch)
            // If role matches, we might still want to warn them if it was a registration attempt
            // But usually Google Auth is seamless. Let's stick to the manual register change first.
        }

        if (!user) {
            const tempPassword = Math.random().toString(36).slice(-10);
            const hashedPassword = await bcrypt.hash(tempPassword, 10);
            
            user = new User({
                name,
                email,
                password: hashedPassword,
                plainPassword: `google-auth-${sub}`,
                role: role || "student",
                isApproved: (role === 'student' || role === 'admin') ? true : false,
                profilePicture: picture,
                googleId: sub
            });
            await user.save();
        }

        if (user.isBlocked) {
            return res.status(403).json({ message: "Your account has been manually locked by the Administrator. Please contact support." });
        }

        // For teachers who are still not approved after the check above (shouldn't happen with the logic above, but safety first)
        if (user.role === 'teacher' && !user.isApproved) {
            return res.status(403).json({ message: "Account pending approval. Please complete registration." });
        }

        const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: "24h" });

        res.cookie("token", token, {
            httpOnly: true,
            maxAge: 24 * 60 * 60 * 1000,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax"
        });

        const userPayload = {
            id: user._id,
            name: user.name,
            email: user.email,
            role: user.role,
            isApproved: user.isApproved,
            profilePicture: user.profilePicture || picture
        };

        res.status(200).json({
            message: "Google login successful",
            user: userPayload
        });
    } catch (err) {
        console.error("Google Auth Error:", err);
        res.status(500).json({ message: "Google authentication failed" });
    }
};
