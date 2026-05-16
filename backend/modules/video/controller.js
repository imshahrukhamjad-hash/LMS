const Video = require("./model");
const multer = require("multer");
const path = require("path");
const socketUtil = require("../../socket");

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads/videos/');
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + path.extname(file.originalname));
    }
});

const upload = multer({ storage });

exports.uploadVideo = upload.single('videoFile');

exports.createVideo = async (req, res) => {
    try {
        const { title, description, course, videoType, youtubeUrl } = req.body;
        const teacher = req.user._id;

        let videoUrl = req.file ? req.file.filename : (youtubeUrl || '');

        // Extract YouTube ID if it's a YouTube link
        if (videoType === 'youtube' && videoUrl.includes('youtube.com') || videoUrl.includes('youtu.be')) {
            const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
            const match = videoUrl.match(regExp);
            if (match && match[2].length === 11) {
                videoUrl = match[2];
            }
        }

        if (!title || !course || !videoUrl) {
            return res.status(400).json({ message: "All fields required (Title, Course, and Video File or YouTube Link)" });
        }

        const newVideo = new Video({
            title,
            description,
            videoUrl,
            videoType: videoType || (req.file ? 'file' : 'youtube'),
            course,
            teacher
        });

        await newVideo.save();

        // Emit real-time playlist update to all students watching this course
        try {
            const roomName = `course_${course.toString()}`;
            console.log(`Emitting playlist_updated to room: ${roomName}`);
            socketUtil.getIO().to(roomName).emit("playlist_updated");
        } catch(socketErr) {
            console.error("Socket emit failed in createVideo:", socketErr);
        }

        res.status(201).json({ message: "Video added successfully", video: newVideo });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

exports.getTeacherVideos = async (req, res) => {
    try {
        const teacher = req.user._id;
        const videos = await Video.find({ teacher }).populate('course', 'title');
        res.status(200).json(videos);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

exports.getCourseVideos = async (req, res) => {
    try {
        const { courseId } = req.params;
        const videos = await Video.find({ course: courseId }).sort({ order: 1 });
        res.status(200).json(videos);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

exports.updateVideo = async (req, res) => {
    try {
        const { id } = req.params;
        const { title, description, course, videoType, youtubeUrl, duration } = req.body;

        const video = await Video.findById(id);
        if (!video) {
            return res.status(404).json({ message: "Video not found" });
        }

        if (video.teacher.toString() !== req.user._id.toString()) {
            return res.status(403).json({ message: "Not authorized to edit this video" });
        }

        video.title = title || video.title;
        video.description = description || video.description;
        video.course = course || video.course;
        video.duration = duration || video.duration;

        if (req.file) {
            video.videoUrl = req.file.filename;
            video.videoType = 'file';
        } else if (youtubeUrl) {
            let processedUrl = youtubeUrl;
            if (youtubeUrl.includes('youtube.com') || youtubeUrl.includes('youtu.be')) {
                const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
                const match = youtubeUrl.match(regExp);
                if (match && match[2].length === 11) {
                    processedUrl = match[2];
                }
            }
            video.videoUrl = processedUrl;
            video.videoType = 'youtube';
        }

        await video.save();

        // Emit real-time playlist update to all students watching this course
        try {
            const roomName = `course_${video.course.toString()}`;
            console.log(`Emitting playlist_updated after update to room: ${roomName}`);
            socketUtil.getIO().to(roomName).emit("playlist_updated");
        } catch(socketErr) {
            console.error("Socket emit failed in updateVideo:", socketErr);
        }

        res.status(200).json({ message: "Video updated successfully", video });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

exports.deleteVideo = async (req, res) => {
    try {
        const { id } = req.params;
        const video = await Video.findById(id);
        if (video) {
            const courseId = video.course.toString();
            await Video.findByIdAndDelete(id);
            
            // Emit real-time playlist update 
            try {
                const roomName = `course_${courseId}`;
                console.log(`Emitting playlist_updated after delete to room: ${roomName}`);
                socketUtil.getIO().to(roomName).emit("playlist_updated");
            } catch(socketErr) {
                console.error("Socket emit failed in deleteVideo:", socketErr);
            }
        }
        res.status(200).json({ message: "Video deleted successfully" });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};