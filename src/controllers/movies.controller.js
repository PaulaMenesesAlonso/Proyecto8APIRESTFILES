const mongoose = require('mongoose')
const Movie = require('../models/Movie')
const Review = require('../models/Review')
const { cloudinary } = require('../config/cloudinary')

const getAllMovies = async (req, res, next) => {
  try {
    const movies = await Movie.find().sort({ createdAt: -1 })
    return res.status(200).json(movies)
  } catch (error) {
    return next(error)
  }
}

const getMovieById = async (req, res, next) => {
  try {
    const { id } = req.params

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid movie id' })
    }

    const movie = await Movie.findById(id)
    if (!movie) {
      return res.status(404).json({ message: 'Movie not found' })
    }

    return res.status(200).json(movie)
  } catch (error) {
    return next(error)
  }
}

const createMovie = async (req, res, next) => {
  try {
    const { title, genre, year } = req.body

    if (!title) {
      return res.status(400).json({ message: 'title is required' })
    }

    const movieData = {
      title,
      genre,
      year: year ? Number(year) : undefined
    }

    if (req.file) {
      movieData.posterUrl = req.file.path
      movieData.posterPublicId = req.file.filename
    }

    const newMovie = await Movie.create(movieData)
    return res.status(201).json(newMovie)
  } catch (error) {
    return next(error)
  }
}

const updateMovie = async (req, res, next) => {
  try {
    const { id } = req.params
    const { title, genre, year } = req.body

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid movie id' })
    }

    const movie = await Movie.findById(id)
    if (!movie) {
      return res.status(404).json({ message: 'Movie not found' })
    }

    if (title !== undefined) movie.title = title
    if (genre !== undefined) movie.genre = genre
    if (year !== undefined && year !== '') movie.year = Number(year)

    if (req.file) {
      if (movie.posterPublicId) {
        await cloudinary.uploader.destroy(movie.posterPublicId)
      }
      movie.posterUrl = req.file.path
      movie.posterPublicId = req.file.filename
    }

    const updated = await movie.save()
    return res.status(200).json(updated)
  } catch (error) {
    return next(error)
  }
}

const deleteMovie = async (req, res) => {
  try {
    const { id } = req.params

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid movie id' })
    }

    const movie = await Movie.findById(id)
    if (!movie) {
      return res.status(404).json({ message: 'Movie not found' })
    }

    if (movie.posterPublicId) {
      await cloudinary.uploader.destroy(movie.posterPublicId)
    }

    const reviews = await Review.find({ movie: id })

    for (const review of reviews) {
      if (review.attachmentPublicId) {
        await cloudinary.uploader.destroy(review.attachmentPublicId)
      }
    }

    await Review.deleteMany({ movie: id })

    await Movie.findByIdAndDelete(id)

    return res
      .status(200)
      .json({ message: 'Movie and related reviews deleted' })
  } catch (error) {
    return next(error)
  }
}

module.exports = {
  createMovie,
  getAllMovies,
  getMovieById,
  updateMovie,
  deleteMovie
}
