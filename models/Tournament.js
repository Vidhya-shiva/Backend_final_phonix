// models/Tournament.js
import mongoose from 'mongoose';

const tournamentSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Tournament name is required'],
    trim: true
  },
  date: {
    type: Date,
    required: [true, 'Tournament date is required']
  },
  time: {
    type: String,
    required: [true, 'Tournament time is required']
  },
  location: {
    type: String,
    required: [true, 'Location is required'],
    trim: true
  },
  description: {
    type: String,
    required: [true, 'Description is required']
  },
  category: {
    type: String,
    required: [true, 'Category is required'],
    enum: ['Open', 'Junior', 'Rapid', 'Blitz', 'Classical', 'Team']
  },
  registrationDeadline: {
    type: Date,
    required: [true, 'Registration deadline is required']
  },
  maxParticipants: {
    type: Number,
    required: [true, 'Max participants is required'],
    min: 1
  },
  currentParticipants: {
    type: Number,
    default: 0,
    min: 0
  },
  entryFee: {
    type: String,
    required: [true, 'Entry fee is required']
  },
  prizes: {
    type: String,
    required: [true, 'Prizes information is required']
  },
  status: {
    type: String,
    enum: ['upcoming', 'ongoing', 'completed', 'cancelled'],
    default: 'upcoming'
  },
  
  // ✅ NEW: Payment QR Code field
  paymentQRCode: {
    type: String, // Base64 encoded image
    default: null
  },
  
  // Dynamic Registration Form Fields
  registrationFormFields: [{
    fieldName: {
      type: String,
      required: true,
      enum: [
        'name',
        'dateOfBirth',
        'school',
        'contactNo',
        'district',
        'category',
        'photoId',
        'aadharNo',
        'ageGroup',
        'rating',
        'aicfId',
        'transactionId',
        'tnsca',
        'screenshotUpload',
        'email'
      ]
    },
    fieldLabel: {
      type: String,
      required: true
    },
    fieldType: {
      type: String,
      required: true,
      enum: ['text', 'date', 'phone', 'file', 'number', 'select']
    },
    isRequired: {
      type: Boolean,
      default: true
    },
    options: [{
      type: String
    }]
  }],
  
  registrations: [{
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    registrationData: {
      type: mongoose.Schema.Types.Mixed,
      required: true
    },
    registeredAt: {
      type: Date,
      default: Date.now
    }
  }],
  
  registeredPlayers: [{
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    name: String,
    email: String,
    registeredAt: {
      type: Date,
      default: Date.now
    },
    formData: {
      type: Map,
      of: mongoose.Schema.Types.Mixed
    },
    uploadedFiles: {
      type: Map,
      of: String
    }
  }],
  
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true
});

tournamentSchema.index({ date: 1, category: 1 });
tournamentSchema.index({ status: 1 });

const Tournament = mongoose.model('Tournament', tournamentSchema);

export default Tournament;