const express = require('express')
const {
  createReview,
  getAllReviews,
  getReviewById,
  updateReview,
  deleteReview
} = require('../controllers/reviews.controller')

const { uploadReviewAttachment } = require('../middlewares/upload')

const router = express.Router()

router.get('/', getAllReviews)
router.get('/:id', getReviewById)
router.post('/', uploadReviewAttachment, createReview)
router.put('/:id', uploadReviewAttachment, updateReview)
router.delete('/:id', deleteReview)

module.exports = router
