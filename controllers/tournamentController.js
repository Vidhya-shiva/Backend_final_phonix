// controllers/tournamentController.js
import Tournament from '../models/Tournament.js';
import User from '../models/User.js';
import fs from 'fs';
import path from 'path';

// @desc    Upload QR code for tournament
// @route   POST /api/tournaments/:id/upload-qr
// @access  Private (Admin only)
export const uploadTournamentQR = async (req, res, next) => {
  try {
    const tournament = await Tournament.findById(req.params.id);

    if (!tournament) {
      return res.status(404).json({
        success: false,
        message: 'Tournament not found'
      });
    }

    // Check if file is uploaded
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded'
      });
    }

    // Store the file path
    const qrCodePath = `/uploads/${req.file.filename}`;
    
    // Update tournament with QR code
    tournament.paymentQRCode = qrCodePath;
    await tournament.save();

    res.status(200).json({
      success: true,
      data: { qrCodePath },
      message: 'QR code uploaded successfully'
    });
  } catch (error) {
    console.error('Upload QR code error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to upload QR code'
    });
  }
};

// @desc    Get tournament QR code
// @route   GET /api/tournaments/:id/qr
// @access  Public
export const getTournamentQR = async (req, res, next) => {
  try {
    const tournament = await Tournament.findById(req.params.id);

    if (!tournament) {
      return res.status(404).json({
        success: false,
        message: 'Tournament not found'
      });
    }

    if (!tournament.paymentQRCode) {
      return res.status(404).json({
        success: false,
        message: 'QR code not found for this tournament'
      });
    }

    res.status(200).json({
      success: true,
      data: { qrCode: tournament.paymentQRCode }
    });
  } catch (error) {
    console.error('Get QR code error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to fetch QR code'
    });
  }
};

// @desc    Create new tournament
// @route   POST /api/tournaments
// @access  Private (Admin only)
export const createTournament = async (req, res, next) => {
  try {
    const {
      name,
      date,
      time,
      location,
      description,
      category,
      registrationDeadline,
      maxParticipants,
      entryFee,
      prizes,
      registrationFormFields,
      paymentQRCode  // Accept QR code from frontend
    } = req.body;

    const userId = req.user.id;

    const tournament = await Tournament.create({
      name,
      date,
      time,
      location,
      description,
      category,
      registrationDeadline,
      maxParticipants,
      currentParticipants: 0,
      entryFee,
      prizes,
      registrationFormFields: registrationFormFields || [],
      paymentQRCode: paymentQRCode || null,  // Store QR code
      createdBy: userId
    });

    res.status(201).json({
      success: true,
      data: tournament,
      message: 'Tournament created successfully'
    });
  } catch (error) {
    console.error('Create tournament error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to create tournament'
    });
  }
};

// @desc    Get all tournaments
// @route   GET /api/tournaments
// @access  Public
export const getAllTournaments = async (req, res, next) => {
  try {
    const { status, category, upcoming } = req.query;
    
    let query = {};
    
    if (status) {
      query.status = status;
    }
    
    if (category) {
      query.category = category;
    }
    
    if (upcoming === 'true') {
      query.date = { $gte: new Date() };
      query.status = 'upcoming';
    }

    const tournaments = await Tournament.find(query)
      .sort({ date: 1 })
      .populate('createdBy', 'username role');

    res.status(200).json({
      success: true,
      count: tournaments.length,
      data: tournaments
    });
  } catch (error) {
    console.error('Get tournaments error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to fetch tournaments'
    });
  }
};

// @desc    Get single tournament
// @route   GET /api/tournaments/:id
// @access  Public
export const getTournament = async (req, res, next) => {
  try {
    const tournament = await Tournament.findById(req.params.id)
      .populate('createdBy', 'username role')
      .populate('registrations.userId', 'username');

    if (!tournament) {
      return res.status(404).json({
        success: false,
        message: 'Tournament not found'
      });
    }

    res.status(200).json({
      success: true,
      data: tournament
    });
  } catch (error) {
    console.error('Get tournament error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to fetch tournament'
    });
  }
};

// @desc    Update tournament
// @route   PUT /api/tournaments/:id
// @access  Private (Admin only)
export const updateTournament = async (req, res, next) => {
  try {
    let tournament = await Tournament.findById(req.params.id);

    if (!tournament) {
      return res.status(404).json({
        success: false,
        message: 'Tournament not found'
      });
    }

    tournament = await Tournament.findByIdAndUpdate(
      req.params.id,
      req.body,
      {
        new: true,
        runValidators: true
      }
    );

    res.status(200).json({
      success: true,
      data: tournament,
      message: 'Tournament updated successfully'
    });
  } catch (error) {
    console.error('Update tournament error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to update tournament'
    });
  }
};

// @desc    Delete tournament
// @route   DELETE /api/tournaments/:id
// @access  Private (Admin only)
export const deleteTournament = async (req, res, next) => {
  try {
    const tournament = await Tournament.findById(req.params.id);

    if (!tournament) {
      return res.status(404).json({
        success: false,
        message: 'Tournament not found'
      });
    }

    await tournament.deleteOne();

    res.status(200).json({
      success: true,
      data: {},
      message: 'Tournament deleted successfully'
    });
  } catch (error) {
    console.error('Delete tournament error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to delete tournament'
    });
  }
};

// @desc    Register for tournament
// @route   POST /api/tournaments/:id/register
// @access  Public
export const registerForTournament = async (req, res, next) => {
  try {
    const tournament = await Tournament.findById(req.params.id);

    if (!tournament) {
      return res.status(404).json({
        success: false,
        message: 'Tournament not found'
      });
    }

    if (new Date() > new Date(tournament.registrationDeadline)) {
      return res.status(400).json({
        success: false,
        message: 'Registration deadline has passed'
      });
    }

    if (tournament.currentParticipants >= tournament.maxParticipants) {
      return res.status(400).json({
        success: false,
        message: 'Tournament is full'
      });
    }

    const registrationData = { ...req.body };
    const paymentScreenshot = registrationData.paymentScreenshot;

    const entryFee = tournament.entryFee.toString().toLowerCase().trim();
    const isPaid = !(entryFee === 'free' || entryFee === '0' || entryFee.includes('free'));

    if (isPaid && paymentScreenshot) {
      const matches = paymentScreenshot.match(/^data:image\/([a-zA-Z]+);base64,(.+)$/);
      if (matches && matches.length === 3) {
        const ext = matches[1];
        const data = matches[2];
        const buffer = Buffer.from(data, 'base64');

        const filename = `payment_${Date.now()}.${ext}`;
        const filePath = `/uploads/${filename}`;
        const absolutePath = path.join(process.cwd(), 'uploads', filename);

        fs.writeFileSync(absolutePath, buffer);
        registrationData.paymentScreenshot = filePath;
      }
    }

    if (tournament.registrationFormFields) {
      for (const field of tournament.registrationFormFields) {
        if (field.fieldType === 'file' && registrationData[field.fieldName]) {
          const fileData = registrationData[field.fieldName];
          const matches = fileData.match(/^data:([A-Za-z-+\/]+);base64,(.+)$/);
          
          if (matches && matches.length === 3) {
            const type = matches[1];
            const data = matches[2];
            const ext = type.split('/')[1] || 'png';
            const buffer = Buffer.from(data, 'base64');

            const filename = `${field.fieldName}_${Date.now()}.${ext}`;
            const filePath = `/uploads/${filename}`;
            const absolutePath = path.join(process.cwd(), 'uploads', filename);

            fs.writeFileSync(absolutePath, buffer);
            registrationData[field.fieldName] = filePath;
          }
        }
      }
    }

    const playerEmail = registrationData.email || registrationData.contactNo;
    if (!playerEmail) {
      return res.status(400).json({
        success: false,
        message: 'Email or Contact Number is required'
      });
    }

    const alreadyRegistered = tournament.registrations?.some(reg => {
      const existingEmail = reg.registrationData?.email || reg.registrationData?.contactNo;
      return existingEmail === playerEmail;
    });

    if (alreadyRegistered) {
      return res.status(400).json({
        success: false,
        message: 'You are already registered for this tournament'
      });
    }

    if (!tournament.registrations) {
      tournament.registrations = [];
    }

    tournament.registrations.push({
      userId: null,
      registrationData: registrationData,
      registeredAt: new Date()
    });

    tournament.currentParticipants += 1;
    await tournament.save();

    res.status(200).json({
      success: true,
      data: tournament,
      message: 'Successfully registered! Your details have been submitted.'
    });
  } catch (error) {
    console.error('Register tournament error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to register for tournament'
    });
  }
};

// @desc    Unregister from tournament
// @route   DELETE /api/tournaments/:id/register
// @access  Private
export const unregisterFromTournament = async (req, res, next) => {
  try {
    const tournament = await Tournament.findById(req.params.id);

    if (!tournament) {
      return res.status(404).json({
        success: false,
        message: 'Tournament not found'
      });
    }

    const userId = req.user.id;

    const playerIndex = tournament.registrations?.findIndex(
      reg => reg.userId && reg.userId.toString() === userId.toString()
    );

    if (playerIndex === -1) {
      return res.status(400).json({
        success: false,
        message: 'You are not registered for this tournament'
      });
    }

    tournament.registrations.splice(playerIndex, 1);
    tournament.currentParticipants -= 1;
    await tournament.save();

    res.status(200).json({
      success: true,
      data: tournament,
      message: 'Successfully unregistered from tournament'
    });
  } catch (error) {
    console.error('Unregister tournament error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to unregister from tournament'
    });
  }
};