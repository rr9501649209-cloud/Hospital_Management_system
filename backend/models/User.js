const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const DEPARTMENTS = [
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
];

/**
 * User Schema for Authentication
 * Supports three roles: Admin, Doctor, Receptionist
 */
const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Please provide a name'],
      trim: true,
      minlength: [3, 'Name must be at least 3 characters'],
    },
    email: {
      type: String,
      required: [true, 'Please provide an email'],
      unique: true,
      lowercase: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please provide a valid email'],
    },
    password: {
      type: String,
      required: [true, 'Please provide a password'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false, // Don't return password by default
    },
    role: {
      type: String,
      enum: ['Admin', 'Doctor', 'Receptionist'],
      default: 'Receptionist',
      required: [true, 'Please specify a role'],
    },
    department: {
      type: String,
      enum: DEPARTMENTS,
      default: undefined,
      required: function requiredDepartmentForDoctor() {
        return this.role === 'Doctor';
      },
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    lastLogin: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

/**
 * Hash password before saving (pre-save middleware)
 * Only hash if password is new or modified
 */
userSchema.pre('save', async function (next) {
  if (this.role !== 'Doctor') {
    this.department = undefined;
  }

  if (!this.isModified('password')) {
    return next();
  }

  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

/**
 * Method to compare entered password with hashed password
 * @param {string} enteredPassword - Password entered by user
 * @returns {boolean} - True if passwords match, false otherwise
 */
userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

/**
 * Remove sensitive data before sending response
 */
userSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  return obj;
};

const User = mongoose.model('User', userSchema);

module.exports = User;
