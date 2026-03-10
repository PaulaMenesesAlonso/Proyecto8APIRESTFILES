const express = require('express')
const cors = require('cors')
const moviesRoutes = require('../routes/movies.routes')
const reviewsRoutes = require('../routes/reviews.routes')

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
    return res.status(err.status || 500).json({
      message: err.message || 'Internal Server Error'
    })
  })

  return app
}

module.exports = { createApp }
