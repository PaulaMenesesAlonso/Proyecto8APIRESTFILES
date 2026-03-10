require('dotenv').config()

const { configureCloudinary } = require('../config/cloudinary')
const { createApp } = require('./app')
const { connectDB } = require('../config/db')

const PORT = process.env.PORT || 3000
const MONGO_URI = process.env.MONGO_URI

if (!MONGO_URI) {
  console.error('Missing MONGO_URI in .env')
  process.exit(1)
}

;(async () => {
  await connectDB(MONGO_URI)

  configureCloudinary()

  const app = createApp()

  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`)
  })
})()
