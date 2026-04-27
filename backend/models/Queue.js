const mongoose = require('mongoose');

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

const queueSchema = new mongoose.Schema(
  {
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Patient',
      required: true,
    },
    patientDetails: {
      name: String,
      phoneNumber: String,
    },
    department: {
      type: String,
      required: [true, 'Department is required'],
      enum: DEPARTMENTS,
    },
    priority: {
      type: String,
      enum: ['Emergency', 'Urgent', 'Normal', 'Low'],
      default: 'Normal',
      required: true,
    },
    tokenNumber: {
      type: Number,
      required: true,
      unique: true,
      index: true,
    },
    status: {
      type: String,
      enum: ['waiting', 'in-progress', 'completed', 'no-show', 'cancelled'],
      default: 'waiting',
    },
    arrivedAt: {
      type: Date,
      default: Date.now,
    },
    calledAt: {
      type: Date,
      default: null,
    },
    responseDeadlineAt: {
      type: Date,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    assignedDoctor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    estimatedWaitTime: {
      type: Number, // in minutes
      default: 0,
    },
    notes: String,
  },
  {
    timestamps: true,
  }
);

queueSchema.index({ department: 1, priority: 1, arrivedAt: 1 });
queueSchema.index({ status: 1 });
queueSchema.index({ tokenNumber: 1 });

queueSchema.methods.getQueuePosition = async function () {
  const QueueModel = mongoose.model('Queue');
  const aheadCount = await QueueModel.countDocuments({
    department: this.department,
    status: 'waiting',
    arrivedAt: { $lt: this.arrivedAt },
  });

  return aheadCount + 1;
};

const Queue = mongoose.model('Queue', queueSchema);

module.exports = Queue;
