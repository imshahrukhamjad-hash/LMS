const Message = require('./model');
const User = require('../user/model');
const socketUtil = require('../../socket');

exports.sendMessage = async (req, res) => {
  try {
    const { receiverId, content, attachment } = req.body;
    const senderId = req.user._id;

    if (!receiverId || !content) {
      return res.status(400).json({ message: 'Receiver and content are required' });
    }

    const newMessage = new Message({
      sender: senderId,
      receiver: receiverId,
      content,
      attachment
    });

    await newMessage.save();

    // Auto-Delete oldest message if count > 15
    const messageCount = await Message.countDocuments({
      $or: [
        { sender: senderId, receiver: receiverId },
        { sender: receiverId, receiver: senderId }
      ]
    });

    if (messageCount > 15) {
      const oldestMessage = await Message.findOne({
        $or: [
          { sender: senderId, receiver: receiverId },
          { sender: receiverId, receiver: senderId }
        ]
      }).sort({ createdAt: 1 });
      
      if (oldestMessage) {
        await Message.findByIdAndDelete(oldestMessage._id);
      }
    }

    try {
      socketUtil.getIO().to(receiverId.toString()).emit("new_message", newMessage);
    } catch (socketErr) {
      console.log("Socket emit failed in chat:", socketErr);
    }

    res.status(201).json(newMessage);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getMessages = async (req, res) => {
  try {
    const { userId } = req.params;
    const currentUserId = req.user._id;

    const messages = await Message.find({
      $or: [
        { sender: currentUserId, receiver: userId },
        { sender: userId, receiver: currentUserId }
      ]
    }).sort({ createdAt: 1 });

    // Mark as read
    await Message.updateMany(
      { sender: userId, receiver: currentUserId, isRead: false },
      { $set: { isRead: true } }
    );

    res.json(messages);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getConversations = async (req, res) => {
  try {
    const currentUserId = req.user._id;

    // Find all unique users this user has messaged or received messages from
    const sentMessages = await Message.distinct('receiver', { sender: currentUserId });
    const receivedMessages = await Message.distinct('sender', { receiver: currentUserId });

    const userIds = [...new Set([...sentMessages, ...receivedMessages])];

    const conversations = await User.find({ _id: { $in: userIds } })
      .select('name email profilePicture role');

    // Add last message and unread count for each conversation
    const detailedConversations = await Promise.all(conversations.map(async (user) => {
      const lastMessage = await Message.findOne({
        $or: [
          { sender: currentUserId, receiver: user._id },
          { sender: user._id, receiver: currentUserId }
        ]
      }).sort({ createdAt: -1 });

      const unreadCount = await Message.countDocuments({
        sender: user._id,
        receiver: currentUserId,
        isRead: false
      });

      return {
        user,
        lastMessage,
        unreadCount
      };
    }));

    res.json(detailedConversations);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getContacts = async (req, res) => {
  try {
    const currentUserId = req.user._id;
    const role = req.user.role;
    const Enrollment = require('../enrollment/model');

    let contacts = [];

    if (role === 'student') {
      // Find all teachers of courses this student is enrolled in
      const enrollments = await Enrollment.find({ student: currentUserId })
        .populate({
          path: 'course',
          populate: { path: 'teacher', select: 'name email profilePicture role' }
        });
      
      const teachers = enrollments
        .filter(enr => enr.course && enr.course.teacher)
        .map(enr => enr.course.teacher);
      
      // Remove duplicates
      contacts = Array.from(new Map(teachers.map(t => [t._id.toString(), t])).values());
    } else if (role === 'teacher') {
      // Find all students enrolled in this teacher's courses
      const enrollments = await Enrollment.find()
        .populate({
          path: 'course',
          match: { teacher: currentUserId }
        })
        .populate('student', 'name email profilePicture role');
      
      const students = enrollments
        .filter(enr => enr.course && enr.student)
        .map(enr => enr.student);
      
      // Remove duplicates
      contacts = Array.from(new Map(students.map(s => [s._id.toString(), s])).values());
    }

    res.json(contacts);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
