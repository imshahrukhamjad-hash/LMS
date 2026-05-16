const mongoose = require("mongoose");

const liveClassSchema = new mongoose.Schema({
    course: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Course',
        required: true
    },
    teacher: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    title: {
        type: String,
        required: true
    },
    description: {
        type: String,
        default: ''
    },
    scheduledAt: {
        type: Date,
        required: true
    },
    duration: {
        type: Number,
        default: 60
    },
    // Auto-populated by Zoom API
    zoomMeetingId: {
        type: String,
        default: ''
    },
    joinUrl: {        // For students
        type: String,
        default: ''
    },
    startUrl: {       // For teacher (host link)
        type: String,
        default: ''
    },
    isCompleted: {
        type: Boolean,
        default: false
    },
    attendees: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }],
    createdAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model("LiveClass", liveClassSchema, "liveclasses");