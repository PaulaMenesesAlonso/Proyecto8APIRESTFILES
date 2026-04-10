const mongoose = require('mongoose')

const movieSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    genre: { type: String, trim: true },
    year: { type: Number, min: 1888 },
    posterUrl: { type: String, default: '' },
    posterPublicId: { type: String, default: '' },
    reviews: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Review'
      }
    ]
  },
  { timestamps: true }
)

module.exports = mongoose.model('Movie', movieSchema)
