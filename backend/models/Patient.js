const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

/**
 * Patient Schema for Patient Management
 * Stores patient information, symptoms, vitals, and optional auth credentials
 */
const patientSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Patient name is required'],
      trim: true,
    },
    email: {
      type: String,
      lowercase: true,
    },
    phoneNumber: {
      type: String,
      required: [true, 'Contact number is required'],
      unique: true,
      index: true,
    },
    password: {
      type: String,
      minlength: [6, 'Password must be at least 6 characters'],
      select: false,
    },
    dateOfBirth: {
      type: Date,
      required: [true, 'Date of birth is required'],
    },
    gender: {
      type: String,
      enum: ['Male', 'Female', 'Other'],
      required: true,
    },
    department: {
      type: String,
      enum: [
        'OPD',
        'Lab',
        'Pharmacy',
        'General',
        'Cardiology',
        'Neurology',
        'Orthopedics',
        'Pediatrics',
        'Emergency',
        'ICU',
        'Surgery',
      ],
      required: true,
    },
    priority: {
      type: String,
      enum: ['Emergency', 'Urgent', 'Normal', 'Low'],
      default: 'Normal',
      required: true,
    },
    address: {
      type: String,
      trim: true,
    },
    patientId: {
      type: String,
      unique: true,
      index: true,
    },
    symptoms: [
      {
        text: String,
        reportedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    vitals: {
      bloodPressure: String,
      temperature: Number,
      heartRate: Number,
      respiratoryRate: Number,
      recordedAt: {
        type: Date,
        default: null,
      },
    },
    allergies: [String],
    medicalHistory: [String],
    registeredBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: false,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

/**
 * Hash patient password before saving if provided and modified
 */
patientSchema.pre('save', async function (next) {
  if (this.isModified('password') && this.password) {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
  }

  if (!this.patientId) {
    const count = await mongoose.model('Patient').countDocuments();
    const timestamp = Date.now().toString().slice(-6);
    this.patientId = `PAT${timestamp}${String(count + 1).padStart(5, '0')}`;
  }
  next();
});

/**
 * Compare entered password with hashed password
 */
patientSchema.methods.matchPassword = async function (enteredPassword) {
  if (!this.password) return false;
  return await bcrypt.compare(enteredPassword, this.password);
};

/**
 * Remove sensitive fields before sending the patient document
 */
patientSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  return obj;
};

const Patient = mongoose.model('Patient', patientSchema);

module.exports = Patient;
