const Counter = require('../models/Counter');
const User = require('../models/User');

// Initialize counter safely from existing EMPxxx records without overwriting existing sequences
async function ensureEmployeeCounterInitialized() {
  const existingCounter = await Counter.findById('employeeId');
  if (existingCounter) {
    return;
  }

  const users = await User.find({}, 'employeeId');
  let maxNumber = 0;

  for (const user of users) {
    const match = /^EMP(\d+)$/i.exec(user.employeeId || '');
    if (match) {
      const num = parseInt(match[1], 10);
      if (num > maxNumber) {
        maxNumber = num;
      }
    }
  }

  await Counter.findOneAndUpdate(
    { _id: 'employeeId' },
    { $setOnInsert: { seq: maxNumber } },
    { upsert: true, new: true }
  );
}

// Atomically increment and format sequential Employee IDs (EMP001, EMP002, ...)
async function generateEmployeeId() {
  await ensureEmployeeCounterInitialized();

  // Retry loop prevents collisions even if manual/seed records exist ahead of the counter
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const counter = await Counter.findOneAndUpdate(
      { _id: 'employeeId' },
      { $inc: { seq: 1 } },
      { new: true, upsert: true }
    );
    const candidate = `EMP${String(counter.seq).padStart(3, '0')}`;
    const alreadyExists = await User.exists({ employeeId: candidate });
    if (!alreadyExists) {
      return candidate;
    }
  }

  throw new Error('Unable to generate a unique Employee ID.');
}

async function syncEmployeeCounterAtLeast(minSeq) {
  await Counter.findOneAndUpdate(
    { _id: 'employeeId' },
    { $max: { seq: minSeq } },
    { upsert: true, new: true }
  );
}

module.exports = {
  generateEmployeeId,
  syncEmployeeCounterAtLeast,
};
