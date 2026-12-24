const cloudinary = require('../../config/cloudinary');
const ApiError = require('../../utils/ApiError');
const { HTTP_STATUS } = require('../../utils/constants');

const POST_FOLDER = 'tech-archive/posts';
const AVATAR_FOLDER = 'tech-archive/avatars';
const ALLOWED_FORMATS = ['jpg', 'jpeg', 'png', 'gif', 'webp'];

function randomSuffix() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function uploadImage(file, options = {}) {
  return new Promise((resolve, reject) => {
    if (!file || !file.buffer || file.buffer.length === 0) {
      return reject(new ApiError(HTTP_STATUS.BAD_REQUEST, 'No image file provided'));
    }

    const uploadStream = cloudinary.uploader.upload_stream(
      {
        resource_type: 'image',
        allowed_formats: ALLOWED_FORMATS,
        ...options,
      },
      (error, result) => {
        if (error) {
          console.error('Cloudinary upload failed:', error.message || error);
          return reject(
            new ApiError(
              HTTP_STATUS.INTERNAL_SERVER_ERROR,
              error.message || 'Failed to upload image to Cloudinary',
            ),
          );
        }

        if (!result?.secure_url) {
          return reject(
            new ApiError(
              HTTP_STATUS.INTERNAL_SERVER_ERROR,
              'Cloudinary did not return an image URL',
            ),
          );
        }

        return resolve(result.secure_url);
      },
    );

    uploadStream.end(file.buffer);
  });
}

async function uploadPostThumbnail(file) {
  return uploadImage(file, {
    folder: POST_FOLDER,
    public_id: `thumbnail-${randomSuffix()}`,
  });
}

async function uploadPostImage(file) {
  return uploadImage(file, {
    folder: POST_FOLDER,
    public_id: `content-${randomSuffix()}`,
  });
}

async function uploadPostImages(files = []) {
  return Promise.all(files.map((file) => uploadPostImage(file)));
}

async function uploadAvatar(file) {
  return uploadImage(file, {
    folder: AVATAR_FOLDER,
    public_id: `avatar-${randomSuffix()}`,
    transformation: [{ width: 256, height: 256, crop: 'fill' }],
  });
}

module.exports = {
  uploadPostThumbnail,
  uploadPostImage,
  uploadPostImages,
  uploadAvatar,
};
