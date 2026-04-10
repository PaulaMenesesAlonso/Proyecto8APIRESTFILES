require('dotenv').config()

const { configureCloudinary } = require('./src/config/cloudinary')
const { createApp } = require('./src/app')
const { connectDB } = require('./src/config/db')

const PORT = process.env.PORT || 3000
const MONGO_URI = process.env.MONGO_URI

if (!MONGO_URI) {
  console.error('Missing MONGO_URI in .env')
  process.exit(1)
}

;(async () => {
  try {
    await connectDB(MONGO_URI)

    configureCloudinary()

    const app = createApp()

    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`)
    })
  } catch (error) {
    console.error('Error starting server:', error)
    process.exit(1)
  }
})()
