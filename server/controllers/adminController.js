const Admin = require("../models/Admin");
const fs = require('fs/promises');
const path = require('path');
const { isR2Configured, deleteObjectKey } = require('../config/r2');
const { isValidUploadObjectKey } = require('../config/uploadMime');
const Project = require('../models/Project');
const Lead = require('../models/Lead');
const User = require('../models/User');
const Upload = require('../models/Upload');

// Get all admins
const getAllAdmins = async (req, res, next) => {
  try {
    const admins = await Admin.find();
    res.json(admins);
  } catch (error) {
    return next(error);
  }
};

// Admin login
const adminLogin = async (req, res, next) => {
  const { username, password } = req.body;
  try {
    const admin = await Admin.findOne({ username }).select('+password');
    if (!admin) return res.status(401).json({ message: "Invalid credentials" });
    const isMatch = await admin.comparePassword(String(password || ''));
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid credentials" });
    }
    return res.json({
      message: 'Login successful',
      admin: {
        _id: admin._id,
        username: admin.username,
      },
    });
  } catch (error) {
    return next(error);
  }
};

// Create admin
const createAdmin = async (req, res, next) => {
  const admin = new Admin(req.body);
  try {
    const newAdmin = await admin.save();
    res.status(201).json(newAdmin);
  } catch (error) {
    return next(error);
  }
};

const createProject = async (req, res, next) => {
  try {
    const payload = req.body;

    if (!payload.title && !payload.name) {
      return res.status(400).json({ message: 'Project title or name is required' });
    }

    const project = await Project.create(payload);
    return res.status(201).json({ message: 'Project created', project });
  } catch (error) {
    next(error);
  }
};

const getProjects = async (_req, res, next) => {
  try {
    const projects = await Project.find().sort({ createdAt: -1 });
    return res.status(200).json({ projects });
  } catch (error) {
    next(error);
  }
};

const updateProject = async (req, res, next) => {
  try {
    const project = await Project.findByIdAndUpdate(req.params.id, req.body, {
      returnDocument: 'after',
      runValidators: true,
    });

    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    return res.status(200).json({ message: 'Project updated', project });
  } catch (error) {
    next(error);
  }
};

const deleteProject = async (req, res, next) => {
  try {
    const project = await Project.findByIdAndDelete(req.params.id);

    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    return res.status(200).json({ message: 'Project deleted' });
  } catch (error) {
    next(error);
  }
};

const createLead = async (req, res, next) => {
  try {
    const lead = await Lead.create(req.body);
    return res.status(201).json({ message: 'Lead created', lead });
  } catch (error) {
    next(error);
  }
};

const getLeads = async (_req, res, next) => {
  try {
    const leads = await Lead.find()
      .populate('assignedAgent', 'name email phone role')
      .sort({ createdAt: -1 });

    return res.status(200).json({ leads });
  } catch (error) {
    next(error);
  }
};

const updateLead = async (req, res, next) => {
  try {
    const lead = await Lead.findByIdAndUpdate(req.params.id, req.body, {
      returnDocument: 'after',
      runValidators: true,
    }).populate('assignedAgent', 'name email phone role');

    if (!lead) {
      return res.status(404).json({ message: 'Lead not found' });
    }

    return res.status(200).json({ message: 'Lead updated', lead });
  } catch (error) {
    next(error);
  }
};

const deleteLead = async (req, res, next) => {
  try {
    const lead = await Lead.findByIdAndDelete(req.params.id);

    if (!lead) {
      return res.status(404).json({ message: 'Lead not found' });
    }

    return res.status(200).json({ message: 'Lead deleted' });
  } catch (error) {
    next(error);
  }
};

const getUsers = async (_req, res, next) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 });
    return res.status(200).json({ users });
  } catch (error) {
    next(error);
  }
};

const updateUser = async (req, res, next) => {
  // Legacy duplicate of userController.updateUser — keep the same hardening if remounted.
  try {
    const {
      isValidMongoId,
      parseAdminUserUpdate,
      ADMIN_ASSIGNABLE_ROLES,
    } = require('../utils/authInputValidation');

    if (!isValidMongoId(req.params.id)) {
      return res.status(400).json({ message: 'Validation failed', errors: ['Invalid user id'] });
    }

    const parsed = parseAdminUserUpdate(req.body);
    if (!parsed.ok) {
      return res.status(400).json({ message: 'Validation failed', errors: parsed.errors });
    }

    const existing = await User.findById(req.params.id).select('-password');
    if (!existing) {
      return res.status(404).json({ message: 'User not found' });
    }
    if (existing.role === 'admin') {
      return res.status(403).json({ message: 'Admin accounts cannot be modified through this endpoint' });
    }
    if (
      parsed.payload.role !== undefined &&
      !ADMIN_ASSIGNABLE_ROLES.includes(parsed.payload.role)
    ) {
      return res.status(403).json({ message: 'Role change not permitted' });
    }

    const user = await User.findByIdAndUpdate(req.params.id, parsed.payload, {
      returnDocument: 'after',
      runValidators: true,
    }).select('-password');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    return res.status(200).json({ message: 'User updated', user });
  } catch (error) {
    next(error);
  }
};

const deleteUser = async (req, res, next) => {
  try {
    if (String(req.user._id) === req.params.id) {
      return res.status(400).json({ message: 'Current admin cannot delete own account' });
    }

    const user = await User.findByIdAndDelete(req.params.id);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    return res.status(200).json({ message: 'User deleted' });
  } catch (error) {
    next(error);
  }
};

const createUpload = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'File is required' });
    }

    const upload = await Upload.create({
      originalName: req.file.originalname,
      filename: req.file.filename,
      mimeType: req.file.mimetype,
      size: req.file.size,
      filePath: `/uploads/${req.file.filename}`,
      uploadedBy: req.user._id,
    });

    return res.status(201).json({ message: 'File uploaded', upload });
  } catch (error) {
    next(error);
  }
};

const getUploads = async (_req, res, next) => {
  try {
    const uploads = await Upload.find()
      .populate('uploadedBy', 'name email role')
      .sort({ createdAt: -1 });

    return res.status(200).json({ uploads });
  } catch (error) {
    next(error);
  }
};

const deleteUpload = async (req, res, next) => {
  try {
    const upload = await Upload.findById(req.params.id);

    if (!upload) {
      return res.status(404).json({ message: 'Upload not found' });
    }

    const rel = String(upload.filePath || '').replace(/^\//, '');
    const keyFromPath = rel.startsWith('uploads/') ? rel.slice('uploads/'.length) : '';

    if (isR2Configured() && keyFromPath && isValidUploadObjectKey(keyFromPath)) {
      try {
        await deleteObjectKey(keyFromPath);
      } catch (_error) {
        // ignore missing object
      }
    } else {
      const absolutePath = path.join(__dirname, '..', upload.filePath);
      try {
        await fs.unlink(absolutePath);
      } catch (_error) {
        // ignore missing file on disk
      }
    }

    await upload.deleteOne();

    return res.status(200).json({ message: 'Upload deleted' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllAdmins,
  adminLogin,
  createAdmin,
  createProject,
  getProjects,
  updateProject,
  deleteProject,
  createLead,
  getLeads,
  updateLead,
  deleteLead,
  getUsers,
  updateUser,
  deleteUser,
  createUpload,
  getUploads,
  deleteUpload,
};
