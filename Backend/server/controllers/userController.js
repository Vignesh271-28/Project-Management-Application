const User = require('../models/User');
const { ApiError } = require('../utils/ApiError');
const { ApiResponse } = require('../utils/ApiResponse');

const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    res.status(200).json(new ApiResponse(200, user));
  } catch (error) {
    next(error);
  }
};

const updateMe = async (req, res, next) => {
  try {
    const { name, email } = req.body;
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { name, email },
      { returnDocument: 'after', runValidators: true }
    );
    res.status(200).json(new ApiResponse(200, user, 'Profile updated successfully'));
  } catch (error) {
    next(error);
  }
};

const updateAvatar = async (req, res, next) => {
  try {
    if (!req.file) {
      throw new ApiError(400, 'Please upload an image');
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { avatar: req.file.path }, // Cloudinary URL from multer-storage-cloudinary
      { returnDocument: 'after' }
    );

    res.status(200).json(new ApiResponse(200, user, 'Avatar updated successfully'));
  } catch (error) {
    next(error);
  }
};

const updatePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id).select('+password');

    if (!(await user.comparePassword(currentPassword))) {
      throw new ApiError(401, 'Invalid current password');
    }

    user.password = newPassword;
    await user.save();

    res.status(200).json(new ApiResponse(200, null, 'Password updated successfully'));
  } catch (error) {
    next(error);
  }
};

const getUserById = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      throw new ApiError(404, 'User not found');
    }
    res.status(200).json(new ApiResponse(200, user));
  } catch (error) {
    next(error);
  }
};

const getAllUsers = async (req, res, next) => {
  try {
    const users = await User.find();
    res.status(200).json(new ApiResponse(200, users));
  } catch (error) {
    next(error);
  }
};

const deleteUser = async (req, res, next) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) {
      throw new ApiError(404, 'User not found');
    }
    res.status(200).json(new ApiResponse(200, null, 'User deleted successfully'));
  } catch (error) {
    next(error);
  }
};

const updateUser = async (req, res, next) => {
  try {
    const { name, email, role } = req.body;
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { name, email, role },
      { returnDocument: 'after', runValidators: true }
    );
    if (!user) {
      throw new ApiError(404, 'User not found');
    }
    res.status(200).json(new ApiResponse(200, user, 'User updated successfully'));
  } catch (error) {
    next(error);
  }
};

const updateEmailPreferences = async (req, res, next) => {
  try {
    const { frequency, preferredHour, preferredMinute, preferredDays } = req.body;
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { emailPreferences: { frequency, preferredHour, preferredMinute, preferredDays } },
      { returnDocument: 'after', runValidators: true }
    );
    res.status(200).json(new ApiResponse(200, user, 'Email preferences updated successfully'));
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getMe,
  updateMe,
  updateAvatar,
  updatePassword,
  getUserById,
  getAllUsers,
  updateUser,
  deleteUser,
  updateEmailPreferences,
};
