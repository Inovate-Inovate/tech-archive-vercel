const { Router } = require('express');
const adminController = require('./admin.controller');
const { authenticate } = require('../../middleware/auth.middleware');
const { requireAdmin } = require('../../middleware/admin.middleware');

const router = Router();

router.use(authenticate, requireAdmin);

router.get('/stats', adminController.getStats);
router.get('/posts', adminController.listPosts);
router.delete('/posts/:id', adminController.deletePost);
router.post('/posts/:id/restore', adminController.restorePost);
router.get('/tags', adminController.listTags);
router.post('/tags', adminController.createTags);
router.delete('/tags/:id', adminController.deleteTag);

module.exports = router;
