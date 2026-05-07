const User = require('../models/User');

const getUsers = async (_req, res, next) => {
  try {
    const users = await User.find({ role: 'user' }).select('-password').sort({ createdAt: -1 });

    return res.status(200).json({
      data: users,
    });
  } catch (error) {
    return next(error);
  }
};

const updateUser = async (req, res, next) => {
  try {
    const allowedFields = ['name', 'phone', 'role'];
    const payload = {};
    const errors = [];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        payload[field] = req.body[field];
      }
    });

    if (payload.name !== undefined && !String(payload.name).trim()) {
      errors.push('Name cannot be empty');
    }

    if (payload.phone !== undefined && !String(payload.phone).trim()) {
      errors.push('Phone cannot be empty');
    }

    if (
      payload.role !== undefined &&
      !['user', 'admin', 'agent', 'developer'].includes(payload.role)
    ) {
      errors.push('Role must be user, admin, agent, or developer');
    }

    if (errors.length) {
      return next({
        statusCode: 400,
        message: 'Validation failed',
        errors,
      });
    }

    const user = await User.findByIdAndUpdate(req.params.id, payload, {
      new: true,
      runValidators: true,
    }).select('-password');

    if (!user) {
      return next({
        statusCode: 404,
        message: 'User not found',
        errors: [],
      });
    }

    return res.status(200).json({
      message: 'User updated successfully',
      data: user,
    });
  } catch (error) {
    return next(error);
  }
};

const deleteUser = async (req, res, next) => {
  try {
    if (String(req.user._id) === req.params.id) {
      return next({
        statusCode: 400,
        message: 'Admin cannot delete own account',
        errors: [],
      });
    }

    const user = await User.findByIdAndDelete(req.params.id);

    if (!user) {
      return next({
        statusCode: 404,
        message: 'User not found',
        errors: [],
      });
    }

    return res.status(200).json({
      message: 'User deleted successfully',
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getUsers,
  updateUser,
  deleteUser,
};