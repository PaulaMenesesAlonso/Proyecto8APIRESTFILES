const mongoose = require('mongoose')
const Review = require('../models/Review')
const Movie = require('../models/Movie')
const { cloudinary } = require('../config/cloudinary')

const deleteUploadedFile = async (file) => {
  if (file?.filename) {
    await cloudinary.uploader.destroy(file.filename)
  }
}

const getAllReviews = async (req, res, next) => {
  try {
    const { movieId } = req.query

    const filter = {}

    if (movieId) {
      if (!mongoose.isValidObjectId(movieId)) {
        return res.status(400).json({ message: 'Invalid movie id' })
      }

      filter.movie = movieId
    }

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
    const { id } = req.params

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid review id' })
    }

    const review = await Review.findById(id).populate(
      'movie',
      'title genre year posterUrl'
    )

    if (!review) {
      return res.status(404).json({ message: 'Review not found' })
    }

    return res.status(200).json(review)
  } catch (error) {
    return next(error)
  }
}

const createReview = async (req, res, next) => {
  try {
    const { movie, rating, comment } = req.body

    if (!movie || rating === undefined || rating === '') {
      await deleteUploadedFile(req.file)
      return res.status(400).json({ message: 'movie and rating are required' })
    }

    if (!mongoose.isValidObjectId(movie)) {
      await deleteUploadedFile(req.file)
      return res.status(400).json({ message: 'Invalid movie id' })
    }

    const numericRating = Number(rating)

    if (Number.isNaN(numericRating)) {
      await deleteUploadedFile(req.file)
      return res.status(400).json({ message: 'Rating must be a number' })
    }

    const movieExists = await Movie.findById(movie)

    if (!movieExists) {
      await deleteUploadedFile(req.file)
      return res.status(404).json({ message: 'Movie not found' })
    }

    const reviewData = {
      movie,
      rating: numericRating,
      comment
    }

    if (req.file) {
      reviewData.attachmentUrl = req.file.path
      reviewData.attachmentPublicId = req.file.filename
    }

    const newReview = await Review.create(reviewData)

    await Movie.findByIdAndUpdate(movie, {
      $addToSet: { reviews: newReview._id }
    })

    const populated = await newReview.populate(
      'movie',
      'title genre year posterUrl'
    )

    return res.status(201).json(populated)
  } catch (error) {
    try {
      await deleteUploadedFile(req.file)
    } catch (_) {}

    return next(error)
  }
}

const updateReview = async (req, res, next) => {
  try {
    const { id } = req.params
    const { movie, rating, comment } = req.body

    if (!mongoose.isValidObjectId(id)) {
      await deleteUploadedFile(req.file)
      return res.status(400).json({ message: 'Invalid review id' })
    }

    const review = await Review.findById(id)

    if (!review) {
      await deleteUploadedFile(req.file)
      return res.status(404).json({ message: 'Review not found' })
    }

    const oldMovieId = review.movie?.toString()

    if (movie !== undefined) {
      if (!mongoose.isValidObjectId(movie)) {
        await deleteUploadedFile(req.file)
        return res.status(400).json({ message: 'Invalid movie id' })
      }

      const movieExists = await Movie.findById(movie)

      if (!movieExists) {
        await deleteUploadedFile(req.file)
        return res.status(404).json({ message: 'Movie not found' })
      }

      review.movie = movie
    }

    if (rating !== undefined && rating !== '') {
      const numericRating = Number(rating)

      if (Number.isNaN(numericRating)) {
        await deleteUploadedFile(req.file)
        return res.status(400).json({ message: 'Rating must be a number' })
      }

      review.rating = numericRating
    }

    if (comment !== undefined) {
      review.comment = comment
    }

    if (req.file) {
      if (review.attachmentPublicId) {
        await cloudinary.uploader.destroy(review.attachmentPublicId)
      }

      review.attachmentUrl = req.file.path
      review.attachmentPublicId = req.file.filename
    }

    const updated = await review.save()

    if (movie !== undefined && String(movie) !== String(oldMovieId)) {
      await Movie.findByIdAndUpdate(oldMovieId, {
        $pull: { reviews: updated._id }
      })

      await Movie.findByIdAndUpdate(movie, {
        $addToSet: { reviews: updated._id }
      })
    }

    const populated = await updated.populate(
      'movie',
      'title genre year posterUrl'
    )

    return res.status(200).json(populated)
  } catch (error) {
    try {
      await deleteUploadedFile(req.file)
    } catch (_) {}

    return next(error)
  }
}

const deleteReview = async (req, res, next) => {
  try {
    const { id } = req.params

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid review id' })
    }

    const review = await Review.findById(id)

    if (!review) {
      return res.status(404).json({ message: 'Review not found' })
    }

    if (review.attachmentPublicId) {
      await cloudinary.uploader.destroy(review.attachmentPublicId)
    }

    await Movie.findByIdAndUpdate(review.movie, {
      $pull: { reviews: review._id }
    })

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
