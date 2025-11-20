// routes/tournamentRoutes.js
import express from 'express';
import multer from 'multer';
import {
  createTournament,
  getAllTournaments,
  getTournament,
  updateTournament,
  deleteTournament,
  registerForTournament,
  unregisterFromTournament,
  uploadTournamentQR,
  getTournamentQR
} from '../controllers/tournamentController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

// Set up multer for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/');
  },
  filename: function (req, file, cb) {
    cb(null, `tournament_qr_${Date.now()}_${file.originalname}`);
  }
});

const upload = multer({ 
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  },
  fileFilter: function (req, file, cb) {
    // Accept images only
    if (!file.originalname.match(/\.(jpg|jpeg|png|gif)$/)) {
      return cb(new Error('Only image files are allowed!'), false);
    }
    cb(null, true);
  }
});

// Public routes
router.get('/', getAllTournaments);
router.get('/:id', getTournament);
router.get('/:id/qr', getTournamentQR);

// Protected routes (require authentication)
router.delete('/:id/register', protect, unregisterFromTournament);

// Public registration (guest-friendly, no auth for QR payment)
router.post('/:id/register', registerForTournament);

// Admin only routes
router.post('/', protect, authorize('admin'), createTournament);
router.put('/:id', protect, authorize('admin'), updateTournament);
router.delete('/:id', protect, authorize('admin'), deleteTournament);

// QR code upload route
router.post('/:id/upload-qr', protect, authorize('admin'), upload.single('qrCode'), uploadTournamentQR);

export default router;