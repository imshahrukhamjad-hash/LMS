const express = require('express');
const router = express.Router();
const controller = require('./controller');
const { auth } = require('../../middleware/auth');

router.get('/my', auth, controller.getMyNotifications);
router.put('/read/:id', auth, controller.markAsRead);
router.put('/read-all', auth, controller.markAllAsRead);

module.exports = router;
