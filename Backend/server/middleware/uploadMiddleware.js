const multer = require('multer');
const { CloudinaryStorage } = require('multer-storage-cloudinary');
const cloudinary = require('../config/cloudinary');

const storage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: 'project-management-tool',
    allowed_formats: ['jpg', 'png', 'jpeg', 'pdf', 'docx', 'xlsx', 'mp4', 'mov', 'webm', 'avi'],
    resource_type: 'auto', // Important for video and other non-image files
  },
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 20 * 1024 * 1024, // 20MB limit for videos and docs
  },
});

module.exports = upload;
