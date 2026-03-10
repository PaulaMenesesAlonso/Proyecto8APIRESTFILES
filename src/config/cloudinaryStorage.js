const { CloudinaryStorage } = require('multer-storage-cloudinary')
const { cloudinary } = require('./cloudinary')

const buildStorage = (folderName) =>
  new CloudinaryStorage({
    cloudinary,
    params: {
      folder: folderName,
      allowed_formats: ['jpg', 'jpeg', 'png', 'webp']
    }
  })

module.exports = { buildStorage }
