require('dotenv').config()
const mongoose = require('mongoose')
const Movie = require('../src/models/Movie')
const { moviesSeed } = require('./movies.data')

const MONGO_URI = process.env.MONGO_URI

const seed = async () => {
  try {
    await mongoose.connect(MONGO_URI)
    console.log('Connected to DB')

    await Movie.deleteMany()
    console.log('Movies collection cleared')

    await Movie.insertMany(moviesSeed)
    console.log('Movies seeded')

    await mongoose.disconnect()
    console.log('Disconnected')
  } catch (error) {
    console.error('Seed error:', error)
    process.exit(1)
  }
}

seed()
