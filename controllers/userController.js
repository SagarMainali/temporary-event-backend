const User = require("../models/userModel");
const { throwError, handleSuccessResponse, handleErrorResponse } = require("../helpers/utils");

const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id)
      .select("username email address phone country -_id")
      .lean();

    if (!user) {
      throwError(404, "User not found");
    }

    handleSuccessResponse(res, 200, "Profile fetched successfully", user);
  } catch (error) {
    handleErrorResponse(res, error);
  }
};

const updateProfile = async (req, res) => {
  try {
    const { username, address, phone, country } = req.body;
    const updates = {};

    if (username !== undefined) {
      const trimmedUsername = String(username).trim();
      if (!trimmedUsername) {
        throwError(400, "Username cannot be empty");
      }
      updates.username = trimmedUsername;
    }
    if (address !== undefined) updates.address = String(address).trim();
    if (phone !== undefined) updates.phone = String(phone).trim();
    if (country !== undefined) updates.country = String(country).trim();

    const updatedUser = await User.findByIdAndUpdate(
      req.user.id,
      updates,
      { new: true, runValidators: true }
    )
      .select("username email address phone country -_id")
      .lean();

    if (!updatedUser) {
      throwError(404, "User not found");
    }

    handleSuccessResponse(res, 200, "Profile updated successfully", updatedUser);
  } catch (error) {
    handleErrorResponse(res, error);
  }
};

module.exports = {
  getProfile,
  updateProfile,
};
