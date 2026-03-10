const Review = require('../models/Review')
const Movie = require('../models/Movie')
const { cloudinary } = require('../config/cloudinary')

const getAllReviews = async (req, res, next) => {
  try {
    const { movieId } = req.query

    const filter = {}
    if (movieId) filter.movie = movieId

    const reviews = await Review.find(filter)
      .populate('movie', 'title genre year posterUrl')
      .sort({ createdAt: -1 })

    return res.status(200).json(reviews)
  } catch (error) {
    return next(error)
  }
}

const getReviewById = async (req, res, next) => {
  try {
    const review = await Review.findById(req.params.id).populate(
      'movie',
      'title genre year posterUrl'
    )

    if (!review) return res.status(404).json({ message: 'Review not found' })

    return res.status(200).json(review)
  } catch (error) {
    return next(error)
  }
}

const createReview = async (req, res, next) => {
  try {
    const { movie, rating, comment } = req.body

    if (!movie || !rating) {
      if (req.file?.filename) {
        await cloudinary.uploader.destroy(req.file.filename)
      }
      return res.status(400).json({ message: 'movie and rating are required' })
    }

    const movieExists = await Movie.findById(movie)
    if (!movieExists) {
      if (req.file?.filename) {
        await cloudinary.uploader.destroy(req.file.filename)
      }
      return res.status(404).json({ message: 'Movie not found' })
    }

    const reviewData = {
      movie,
      rating: Number(rating),
      comment
    }

    if (req.file) {
      reviewData.attachmentUrl = req.file.path
      reviewData.attachmentPublicId = req.file.filename
    }

    const newReview = await Review.create(reviewData)
    const populated = await newReview.populate(
      'movie',
      'title genre year posterUrl'
    )

    return res.status(201).json(populated)
  } catch (error) {
    try {
      if (req.file?.filename)
        await cloudinary.uploader.destroy(req.file.filename)
    } catch (_) {}

    return next(error)
  }
}

const updateReview = async (req, res, next) => {
  try {
    const { id } = req.params
    const { movie, rating, comment } = req.body

    const review = await Review.findById(id)
    if (!review) {
      if (req.file?.filename)
        await cloudinary.uploader.destroy(req.file.filename)
      return res.status(404).json({ message: 'Review not found' })
    }

    if (movie !== undefined) {
      const movieExists = await Movie.findById(movie)
      if (!movieExists) {
        if (req.file?.filename)
          await cloudinary.uploader.destroy(req.file.filename)
        return res.status(404).json({ message: 'Movie not found' })
      }
      review.movie = movie
    }

    if (rating !== undefined && rating !== '') review.rating = Number(rating)
    if (comment !== undefined) review.comment = comment

    if (req.file) {
      if (review.attachmentPublicId) {
        await cloudinary.uploader.destroy(review.attachmentPublicId)
      }
      review.attachmentUrl = req.file.path
      review.attachmentPublicId = req.file.filename
    }

    const updated = await review.save()
    const populated = await updated.populate(
      'movie',
      'title genre year posterUrl'
    )

    return res.status(200).json(populated)
  } catch (error) {
    try {
      if (req.file?.filename)
        await cloudinary.uploader.destroy(req.file.filename)
    } catch (_) {}

    return next(error)
  }
}

const deleteReview = async (req, res, next) => {
  try {
    const { id } = req.params

    const review = await Review.findById(id)
    if (!review) return res.status(404).json({ message: 'Review not found' })

    if (review.attachmentPublicId) {
      await cloudinary.uploader.destroy(review.attachmentPublicId)
    }

    await Review.findByIdAndDelete(id)

    return res.status(200).json({ message: 'Review deleted' })
  } catch (error) {
    return next(error)
  }
}

module.exports = {
  createReview,
  getAllReviews,
  getReviewById,
  updateReview,
  deleteReview
}
