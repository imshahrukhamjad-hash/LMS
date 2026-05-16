const Notification = require('./model');
const socketUtil = require('../../socket');

exports.getMyNotifications = async (req, res) => {
    try {
        const notifications = await Notification.find({ userId: req.user.id })
            .sort({ createdAt: -1 })
            .limit(10);
        res.status(200).json(notifications);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

exports.markAsRead = async (req, res) => {
    try {
        const { id } = req.params;
        const notification = await Notification.findOneAndUpdate(
            { _id: id, userId: req.user.id },
            { isRead: true },
            { new: true }
        );
        res.status(200).json(notification);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

exports.markAllAsRead = async (req, res) => {
    try {
        await Notification.updateMany({ userId: req.user.id, isRead: false }, { isRead: true });
        res.status(200).json({ message: 'All marked as read' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

// Global helper for system to push notification to a user
exports.createNotification = async (userId, title, message, type = 'info') => {
    try {
        await Notification.create({ userId, title, message, type });
        // Enforce max 10
        const notifications = await Notification.find({ userId }).sort({ createdAt: -1 });
        if (notifications.length > 10) {
            const idsToDelete = notifications.slice(10).map(n => n._id);
            await Notification.deleteMany({ _id: { $in: idsToDelete } });
        }

        // Emit real-time notification via socket
        try {
            socketUtil.getIO().to(userId.toString()).emit("new_notification");
        } catch (socketErr) {
            console.log("Socket emit failed in notification:", socketErr);
        }
    } catch (err) {
        console.error('Error creating notification:', err.message);
    }
};
