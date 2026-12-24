const { Router } = require('express');
const bookmarkcontroller = require('./bookmark.controller');
const { authenticate } = require('../../middleware/auth.middleware');

const router = Router();

router.post("/:id/bookmarks",authenticate,bookmarkcontroller.useBookmark);
router.post("/:id/bookmark",authenticate,bookmarkcontroller.useBookmark);
router.get("/me/bookmarks",authenticate,bookmarkcontroller.getBookmarks);

module.exports = router