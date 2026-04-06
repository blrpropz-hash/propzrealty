const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
    },
    phone: {
      type: String,
      required: [true, 'Phone is required'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: 6,
      select: false,
    },
    role: {
      type: String,
      enum: ['user', 'admin', 'agent', 'developer'],
      default: 'user',
    },
    shortlist: {
      type: [String],
      default: [],
    },
    savedSearches: {
      type: [
        {
          name: {
            type: String,
            required: true,
            trim: true,
          },
          filters: {
            type: {
              type: String,
              default: 'all',
              trim: true,
            },
            status: {
              type: String,
              default: 'all',
              trim: true,
            },
            area: {
              type: String,
              default: 'all',
              trim: true,
            },
            bhk: {
              type: String,
              default: 'all',
              trim: true,
            },
            possession: {
              type: String,
              default: 'all',
              trim: true,
            },
            searchQuery: {
              type: String,
              default: '',
              trim: true,
            },
            priceMin: {
              type: Number,
              default: 0,
            },
            priceMax: {
              type: Number,
              default: 500,
            },
          },
          createdAt: {
            type: Date,
            default: Date.now,
          },
        },
      ],
      default: [],
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    versionKey: false,
  }
);

userSchema.pre('save', async function hashPassword() {
  if (!this.isModified('password')) {
    return;
  }

  this.password = await bcrypt.hash(this.password, 10);
});

userSchema.methods.comparePassword = function comparePassword(password) {
  return bcrypt.compare(password, this.password);
};

module.exports = mongoose.model('User', userSchema);