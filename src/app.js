const express = require('express')
const cors = require('cors')
const multer = require('multer')

const moviesRoutes = require('./routes/movies.routes')
const reviewsRoutes = require('./routes/reviews.routes')

const createApp = () => {
  const app = express()

  app.use(cors())
  app.use(express.json())

  app.get('/health', (req, res) => {
    res.status(200).json({ ok: true, message: 'API is running' })
  })

  app.use('/movies', moviesRoutes)
  app.use('/reviews', reviewsRoutes)

  app.use((req, res) => {
    res.status(404).json({ message: 'Route not found' })
  })

  app.use((err, req, res, next) => {
    console.error('ERROR:', err)

    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({
          message: 'File too large. Maximum size allowed is 5MB'
        })
      }

      return res.status(400).json({
        message: err.message
      })
    }

    if (
      err.message ===
      'Invalid file type. Only JPG, JPEG, PNG and WEBP are allowed'
    ) {
      return res.status(400).json({
        message: err.message
      })
    }

    if (err.name === 'ValidationError') {
      return res.status(400).json({
        message: 'Validation error',
        error: err.message
      })
    }

    if (err.name === 'CastError') {
      return res.status(400).json({
        message: 'Invalid id format',
        error: err.message
      })
    }

    return res.status(err.status || 500).json({
      message: err.message || 'Internal Server Error'
    })
  })

  return app
}

module.exports = { createApp }
