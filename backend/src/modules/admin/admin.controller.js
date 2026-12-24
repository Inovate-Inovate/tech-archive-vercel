const adminService = require('./admin.service');
const { ApiResponse } = require('../../utils/ApiResponse');
const { HTTP_STATUS } = require('../../utils/constants');

async function getStats(req, res, next) {
  try {
    const stats = await adminService.getStats();
    res.status(HTTP_STATUS.OK).json(new ApiResponse(HTTP_STATUS.OK, stats));
  } catch (err) {
    next(err);
  }
}

async function listPosts(req, res, next) {
  try {
    const result = await adminService.listPosts(req.query);
    res.status(HTTP_STATUS.OK).json(new ApiResponse(HTTP_STATUS.OK, result));
  } catch (err) {
    next(err);
  }
}

async function deletePost(req, res, next) {
  try {
    const result = await adminService.deletePost(req.params.id, req.user.id);
    res.status(HTTP_STATUS.OK).json(
      new ApiResponse(HTTP_STATUS.OK, result, 'Post deleted successfully')
    );
  } catch (err) {
    next(err);
  }
}

async function restorePost(req, res, next) {
  try {
    const result = await adminService.restorePost(req.params.id);
    res.status(HTTP_STATUS.OK).json(
      new ApiResponse(HTTP_STATUS.OK, result, 'Post restored successfully')
    );
  } catch (err) {
    next(err);
  }
}

async function listTags(req, res, next) {
  try {
    const result = await adminService.listTags(req.query);
    res.status(HTTP_STATUS.OK).json(new ApiResponse(HTTP_STATUS.OK, result));
  } catch (err) {
    next(err);
  }
}

async function createTags(req, res, next) {
  try {
    const result = await adminService.createTagsBulk(req.body);
    const message =
      result.created.length > 0
        ? `${result.created.length} tag${result.created.length === 1 ? '' : 's'} added`
        : 'No new tags were added';
    res.status(HTTP_STATUS.CREATED).json(new ApiResponse(HTTP_STATUS.CREATED, result, message));
  } catch (err) {
    next(err);
  }
}

async function deleteTag(req, res, next) {
  try {
    const result = await adminService.deleteTag(req.params.id);
    res.status(HTTP_STATUS.OK).json(
      new ApiResponse(HTTP_STATUS.OK, result, 'Tag deleted successfully')
    );
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getStats,
  listPosts,
  deletePost,
  restorePost,
  listTags,
  createTags,
  deleteTag,
};
