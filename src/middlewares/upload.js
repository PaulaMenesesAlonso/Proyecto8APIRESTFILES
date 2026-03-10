const multer = require('multer')
const { buildStorage } = require('../config/cloudinaryStorage')

const moviesStorage = buildStorage('movies')
const reviewsStorage = buildStorage('reviews')

const uploadMoviePoster = multer({ storage: moviesStorage }).single('poster')

const uploadReviewAttachment = multer({ storage: reviewsStorage }).single(
  'attachment'
)

module.exports = { uploadMoviePoster, uploadReviewAttachment }
