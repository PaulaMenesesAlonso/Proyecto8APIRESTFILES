const express = require('express')
const {
  createMovie,
  getAllMovies,
  getMovieById,
  deleteMovie,
  updateMovie
} = require('../controllers/movies.controller')

const { uploadMoviePoster } = require('../middlewares/upload')

const router = express.Router()

router.get('/', getAllMovies)
router.get('/:id', getMovieById)
router.post('/', uploadMoviePoster, createMovie)
router.put('/:id', uploadMoviePoster, updateMovie)
router.delete('/:id', deleteMovie)

module.exports = router
