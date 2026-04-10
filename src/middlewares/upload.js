const multer = require('multer')
const { buildStorage } = require('../config/cloudinaryStorage')

const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg']

const fileFilter = (req, file, cb) => {
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true)
  } else {
    cb(new Error('Invalid file type. Only JPG, JPEG, PNG and WEBP are allowed'))
  }
}

const moviesStorage = buildStorage('movies')
const reviewsStorage = buildStorage('reviews')

const uploadMoviePoster = multer({
  storage: moviesStorage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }
}).single('poster')

const uploadReviewAttachment = multer({
  storage: reviewsStorage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }
}).single('attachment')

module.exports = { uploadMoviePoster, uploadReviewAttachment }
