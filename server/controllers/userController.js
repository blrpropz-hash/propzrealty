const User = require('../models/User');
const {
  isValidMongoId,
  parseAdminUserUpdate,
  ADMIN_ASSIGNABLE_ROLES,
} = require('../utils/authInputValidation');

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
    if (!isValidMongoId(req.params.id)) {
      return next({
        statusCode: 400,
        message: 'Validation failed',
        errors: ['Invalid user id'],
      });
    }

    const parsed = parseAdminUserUpdate(req.body);
    if (!parsed.ok) {
      return next({
        statusCode: 400,
        message: 'Validation failed',
        errors: parsed.errors,
      });
    }

    const existing = await User.findById(req.params.id).select('-password');
    if (!existing) {
      return next({
        statusCode: 404,
        message: 'User not found',
        errors: [],
      });
    }

    // Admins are provisioned via seed/scripts — not mutable through this CRM endpoint.
    if (existing.role === 'admin') {
      return next({
        statusCode: 403,
        message: 'Admin accounts cannot be modified through this endpoint',
        errors: [],
      });
    }

    if (
      parsed.payload.role !== undefined &&
      !ADMIN_ASSIGNABLE_ROLES.includes(parsed.payload.role)
    ) {
      return next({
        statusCode: 403,
        message: 'Role change not permitted',
        errors: [],
      });
    }

    const user = await User.findByIdAndUpdate(req.params.id, parsed.payload, {
      returnDocument: 'after',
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
    if (!isValidMongoId(req.params.id)) {
      return next({
        statusCode: 400,
        message: 'Validation failed',
        errors: ['Invalid user id'],
      });
    }

    if (String(req.user._id) === req.params.id) {
      return next({
        statusCode: 400,
        message: 'Admin cannot delete own account',
        errors: [],
      });
    }

    const existing = await User.findById(req.params.id).select('role');
    if (!existing) {
      return next({
        statusCode: 404,
        message: 'User not found',
        errors: [],
      });
    }

    if (existing.role === 'admin') {
      return next({
        statusCode: 403,
        message: 'Admin accounts cannot be deleted through this endpoint',
        errors: [],
      });
    }

    await existing.deleteOne();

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
