const multer = require('multer');
const { badRequest, AppError } = require('../errors/app-error');

const maxCoverBytes = 1024 * 1024;
const pngSignature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const jpegSignature = Buffer.from([255, 216, 255]);
const signatures = new Map([
  ['image/png', { bytes: pngSignature, extension: '.png' }],
  ['image/jpeg', { bytes: jpegSignature, extension: '.jpg' }],
]);

const receive = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: maxCoverBytes + 1, files: 1, fields: 0 },
  fileFilter(req, file, done) {
    if (!signatures.has(file.mimetype)) {
      return done(badRequest('INVALID_FILE_TYPE', 'cover must be a PNG or JPEG picture'));
    }
    return done(null, true);
  },
}).single('cover');

function uploadCover(req, res, next) {
  if (!req.is('multipart/form-data')) {
    return next(badRequest('COVER_REQUIRED', 'send one picture in the form field "cover"'));
  }
  receive(req, res, (error) => {
    if (error?.code === 'LIMIT_FILE_SIZE' || req.file?.size > maxCoverBytes) {
      return next(new AppError(413, 'FILE_TOO_LARGE', 'cover must be at most 1 MB'));
    }
    if (error?.status) return next(error);
    if (error) return next(badRequest('INVALID_UPLOAD', 'send one picture in the form field "cover"'));
    if (!req.file) return next(badRequest('COVER_REQUIRED', 'send one picture in the form field "cover"'));

    const { bytes, extension } = signatures.get(req.file.mimetype);
    if (!req.file.buffer.subarray(0, bytes.length).equals(bytes)) {
      return next(badRequest('INVALID_FILE_TYPE', 'cover must be a PNG or JPEG picture'));
    }
    req.file.extension = extension;
    return next();
  });
}

module.exports = uploadCover;
