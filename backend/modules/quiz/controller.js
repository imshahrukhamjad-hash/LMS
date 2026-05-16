const Quiz = require("./model");
const Enrollment = require("../enrollment/model");

// Teacher: Create a new quiz for a course
exports.createQuiz = async (req, res) => {
    try {
        const { courseId, title, description, dueDate, questions } = req.body;
        const quiz = new Quiz({
            course: courseId,
            teacher: req.user._id,
            title,
            description: description || '',
            dueDate: dueDate || null,
            questions: questions || []
        });
        await quiz.save();
        res.status(201).json({ message: "Quiz created", quiz });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

// Get all quizzes for a course
exports.getQuizzesByCourse = async (req, res) => {
    try {
        const quizzes = await Quiz.find({ course: req.params.courseId });
        
        // If student, attach their specific submission status
        if (req.user.role === 'student') {
            const sanitized = quizzes.map(q => {
                const quizObj = q.toObject();
                // Find current student's submission
                const sub = quizObj.submissions?.find(s => (s.student._id || s.student).toString() === req.user._id.toString());
                
                // Keep ONLY their own submission in the submissions array for simplicity/security
                quizObj.submissions = sub ? [sub] : [];
                // Also add a explicit flag/object for easier frontend access
                quizObj.mySubmission = sub || null;
                
                return quizObj;
            });
            return res.status(200).json(sanitized);
        }

        // If teacher/admin, return basic quiz info without private submissions list
        res.status(200).json(quizzes.map(q => {
            const qo = q.toObject();
            delete qo.submissions;
            return qo;
        }));
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

// Get a single quiz (for student to attempt)
exports.getQuizById = async (req, res) => {
    try {
        const quiz = await Quiz.findById(req.params.id).populate('course', 'title category');
        if (!quiz) return res.status(404).json({ message: "Quiz not found" });

        // Check deadline for students
        if (req.user.role === 'student' && quiz.dueDate && new Date() > new Date(quiz.dueDate)) {
             // Let them see results if they submitted, but block new attempts
             const mySub = quiz.submissions.find(s => (s.student._id || s.student).toString() === req.user._id.toString());
             if (!mySub) {
                 return res.status(403).json({ message: "Deadline for this quiz has reached. You can no longer attempt it." });
             }
        }

        // Professional Privacy & Logic:
        const sanitized = quiz.toObject();
        if (req.user.role === 'student') {
            const mySubmission = quiz.submissions.find(
                s => (s.student._id || s.student).toString() === req.user._id.toString()
            );

            if (!mySubmission) {
                // Not submitted yet? Hide correct answers.
                sanitized.questions = sanitized.questions.map(q => {
                    const { correctAnswer, ...rest } = q;
                    return rest;
                });
            } else {
                // Already submitted? Allow review Mode by returning correct answers.
                sanitized.myAnswers = mySubmission.answers;
            }

            sanitized.alreadySubmitted = !!mySubmission;
            sanitized.myScore = mySubmission ? mySubmission.score : null;
            sanitized.myTotalMarks = mySubmission ? mySubmission.totalMarks : null;
            delete sanitized.submissions;
        }

        res.status(200).json(sanitized);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

// Student: Submit quiz answers
exports.submitQuiz = async (req, res) => {
    try {
        const { answers } = req.body; // array of selected option indexes
        const quiz = await Quiz.findById(req.params.id);
        if (!quiz) return res.status(404).json({ message: "Quiz not found" });

        // Check deadline
        if (quiz.dueDate && new Date() > new Date(quiz.dueDate)) {
            return res.status(403).json({ message: "Deadline has passed. No further submissions accepted." });
        }

        // Check if already submitted
        const existing = quiz.submissions.find(
            s => s.student.toString() === req.user._id.toString()
        );
        if (existing) return res.status(400).json({ message: "You have already submitted this quiz" });

        // Calculate score
        let score = 0;
        let totalMarks = 0;
        quiz.questions.forEach((q, i) => {
            totalMarks += (q.marks || 1);
            if (answers[i] !== undefined && answers[i] === q.correctAnswer) {
                score += (q.marks || 1);
            }
        });

        quiz.submissions.push({
            student: req.user._id,
            answers,
            score,
            totalMarks
        });

        await quiz.save();
        res.status(200).json({ message: "Quiz submitted", score, totalMarks });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

// Teacher: Get quiz results + all submissions
exports.getQuizResults = async (req, res) => {
    try {
        const quiz = await Quiz.findById(req.params.id)
            .populate('submissions.student', 'name email');
        if (!quiz) return res.status(404).json({ message: "Quiz not found" });
        if (quiz.teacher.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: "Not authorized" });
        }
        res.status(200).json(quiz);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

// Teacher: Delete a quiz
exports.deleteQuiz = async (req, res) => {
    try {
        const quiz = await Quiz.findById(req.params.id);
        if (!quiz) return res.status(404).json({ message: "Quiz not found" });
        if (quiz.teacher.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: "Not authorized" });
        }
        await Quiz.findByIdAndDelete(req.params.id);
        res.status(200).json({ message: "Quiz deleted" });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};
