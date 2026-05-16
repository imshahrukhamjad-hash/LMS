const express = require('express');
const router = express.Router();
const chatController = require('./controller');
const { auth } = require('../../middleware/auth');

router.post('/send', auth, chatController.sendMessage);
router.get('/conversations', auth, chatController.getConversations);
router.get('/messages/:userId', auth, chatController.getMessages);
router.get('/contacts', auth, chatController.getContacts);

module.exports = router;
