import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { ValidationError } from '../exceptions/ValidationError.js';

// Ensure upload directories exist
const licenseDir = path.resolve('uploads/licenses');
if (!fs.existsSync(licenseDir)) {
  fs.mkdirSync(licenseDir, { recursive: true });
}

const photoDir = path.resolve('uploads/photos');
if (!fs.existsSync(photoDir)) {
  fs.mkdirSync(photoDir, { recursive: true });
}

// Storage for hospital license PDFs
const licenseStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, licenseDir);
  },
  filename: (req, file, cb) => {
    const randomHex = crypto.randomBytes(6).toString('hex');
    const safeName = `licence-${Date.now()}-${randomHex}.pdf`;
    cb(null, safeName);
  }
});

const licenseFilter = (req, file, cb) => {
  const isPdfMime = file.mimetype === 'application/pdf';
  const isPdfExt = path.extname(file.originalname).toLowerCase() === '.pdf';

  if (isPdfMime && isPdfExt) {
    cb(null, true);
  } else {
    cb(
      new ValidationError(
        'Invalid file type: Only PDF documents are allowed for hospital license verification'
      ),
      false
    );
  }
};

export const uploadLicence = multer({
  storage: licenseStorage,
  fileFilter: licenseFilter,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB max
  }
});

// Storage for donor profile photos (JPG/PNG, 2MB max, random filename)
const photoStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, photoDir);
  },
  filename: (req, file, cb) => {
    const randomHex = crypto.randomBytes(8).toString('hex');
    const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
    const safeName = `donor-${Date.now()}-${randomHex}${ext}`;
    cb(null, safeName);
  }
});

const photoFilter = (req, file, cb) => {
  const allowedMimes = ['image/jpeg', 'image/png', 'image/jpg'];
  const ext = path.extname(file.originalname).toLowerCase();
  const allowedExts = ['.jpg', '.jpeg', '.png'];

  if (allowedMimes.includes(file.mimetype) && allowedExts.includes(ext)) {
    cb(null, true);
  } else {
    cb(
      new ValidationError(
        'Invalid file type: Only JPG and PNG image files (max 2 MB) are allowed for donor photos.'
      ),
      false
    );
  }
};

export const uploadPhoto = multer({
  storage: photoStorage,
  fileFilter: photoFilter,
  limits: {
    fileSize: 2 * 1024 * 1024 // 2MB max limit
  }
});
