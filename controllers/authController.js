const User = require("../models/userModel");
const { generateHash, compareHash, generateToken, verifyToken, throwError, handleSuccessResponse, handleErrorResponse, getCookieConfig, clearAuthCookies } = require("../helpers/utils");
const { senderEmailAddress, transporter } = require("../config/nodemailer");
const validator = require("validator");
const jwt = require("jsonwebtoken");

// register new user/event organizer
const registerUser = async (req, res) => {
  try {
    const { username, email, password } = req.body;

    if (!username || !email || !password) {
      throwError(400, "Required: username, email & password")
    }
    if (!validator.isEmail(email)) {
      throwError(400, "Invalid format: email")
    }
    if (password.length < 8) {
      throwError(400, "Password must be at least 8 characters")
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      throwError(409, "Email already registered");
    }

    const hashPassword = await generateHash(password);

    await User.create({
      username,
      email,
      password: hashPassword,
    });

    handleSuccessResponse(res, 201, "Successfully registered user")
  } catch (error) {
    handleErrorResponse(res, error)
  }
};

// login user and send accessToken to response
const loginUser = async (req, res) => {
  try {
    const { email, password: userPassword } = req.body;

    if (!email || !userPassword) {
      throwError(400, "Required: email & password")
    }

    const user = await User.findOne({ email });
    if (!user) {
      throwError(401, "Invalid email or password")
    }

    const isPasswordMatch = await compareHash(userPassword, user.password);
    if (!isPasswordMatch) {
      throwError(401, "Invalid email or password")
    }

    const accessToken = generateToken(user._id, process.env.JWT_SECRET_ACCESS, "15m");
    const refreshToken = generateToken(user._id, process.env.JWT_SECRET_REFRESH, "7d");
    await User.updateOne({ _id: user._id }, { refreshToken });

    res.cookie("access_token", accessToken, getCookieConfig("access"));
    res.cookie("refresh_token", refreshToken, getCookieConfig("refresh"));

    handleSuccessResponse(res, 200, "Successfully logged in")
  } catch (error) {
    handleErrorResponse(res, error)
  }
};

// verify access token to acknowledge user auth state
const checkAuthState = async (_, res) => {
  // the middleware already verifies the user authentication
  handleSuccessResponse(res, 200, "User authenticated")
};

// logout user by clearing tokens stored in cookies
const logoutUser = async (req, res) => {
  await User.updateOne({ _id: req.user.id }, { refreshToken: null });

  clearAuthCookies(res);
  handleSuccessResponse(res, 200, "Successfully logged out");
};

// send reset-password-url in email to user
const forgotPassword = async (req, res) => {
  const { email } = req.body;

  try {
    if (!email) {
      throwError(400, "Required: email");
    }

    const user = await User.findOne({ email });

    // Prevent account enumeration: return generic success even if email doesn't exist
    if (!user) {
      return handleSuccessResponse(res, 200, "If an account exists with that email, a reset link has been sent.");
    }

    // Dynamic secret: invalidates automatically once user.password changes
    const secret = process.env.JWT_SECRET_RESET + user.password;
    const resetToken = generateToken(user._id, secret, "15m");

    const resetUrl = `${process.env.FRONTEND_URL}/reset-password?token=${resetToken}`;

    const mailOptions = {
      to: email,
      from: senderEmailAddress,
      subject: "Reset Password",
      text: `You requested a password reset. Click the link below to reset your password(valid for 15 minutes): \n\n${resetUrl}`,
      html: `<p>You requested a password reset. Click the link below to reset your password(valid for 15 minutes):</p><a href="${resetUrl}">Reset Password</a>`,
    };

    const response = await transporter.sendMail(mailOptions);
    console.log("Password reset email sent:", response);

    handleSuccessResponse(res, 200, "If an account exists with that email, a reset link has been sent.");
  } catch (error) {
    handleErrorResponse(res, error)
  }
};

// api endpoint to reset password, this api is used alongside forgotPassword api
// this api gets called from resetUrl(with newPassword and token) sent to email by forgetPassword api
const resetPassword = async (req, res) => {
  try {
    const { token, newPassword } = req.body;

    if (!token || !newPassword) {
      throwError(400, "Required: token & newPassword");
    }

    // decode payload without verifying yet to extract user ID
    const { id: userId } = jwt.decode(token) || {};
    if (!userId) {
      throwError(400, "Invalid or malformed reset token");
    }

    // fetch user to get their current password hash
    const user = await User.findById(userId);
    if (!user) {
      throwError(400, "Invalid or malformed reset token");
    }

    // reconstruct the exact dynamic secret and verify signature + expiration
    const secret = process.env.JWT_SECRET_RESET + user.password;
    const result = verifyToken(token, secret);

    if (!result?.valid) {
      throwError(400, "Invalid or expired reset token");
    }

    // hash and save the new password (this immediately invalidates the token)
    user.password = await generateHash(newPassword);
    await user.save();

    handleSuccessResponse(res, 200, "Password has been reset successfully.")
  } catch (error) {
    handleErrorResponse(res, error)
  }
};

// update password
const changePassword = async (req, res) => {
  try {
    const userId = req.user.id;
    const { oldPassword, newPassword } = req.body;

    if (!oldPassword || !newPassword) {
      throwError(400, "Required: oldPassword & newPassword")
    }

    if (oldPassword === newPassword) {
      throwError(400, "New password must be different from old password");
    }

    const user = await User.findById(userId);
    if (!user) {
      throwError(404, "User not found")
    }

    const isMatch = await compareHash(oldPassword, user.password);
    if (!isMatch) {
      throwError(400, "Incorrect old password")
    }

    user.password = await generateHash(newPassword);
    await user.save();

    handleSuccessResponse(res, 200, "Successfully updated password")
  } catch (error) {
    handleErrorResponse(res, error)
  }
};

// generate new access token
const refreshAccessToken = async (req, res) => {
  try {
    const refreshToken = req.cookies.refresh_token;
    if (!refreshToken) {
      throwError(401, "Required: refreshToken")
    }

    // verify refresh token
    const result = verifyToken(refreshToken, process.env.JWT_SECRET_REFRESH);
    if (!result?.valid) {
      // If the token is invalid or expired, handle the error (e.g., return 401)
      throwError(result.statusCode || 401, result.errorMessage || "Invalid refresh token");
    }

    const userId = result.payload.id;

    const newAccessToken = generateToken(userId, process.env.JWT_SECRET_ACCESS, "15m");
    const newRefreshToken = generateToken(userId, process.env.JWT_SECRET_REFRESH, "7d");

    // Rotate in one simple query: only succeeds if the DB token matches the incoming cookie
    const user = User.findOneAndUpdate(
      { _id: userId, refreshToken },
      { refreshToken: newRefreshToken },
      { new: true }
    ).select("_id").lean();

    // null means, either user doesn't exist OR an old/stolen token was replayed
    if (!user) {
      await User.updateOne({ _id: userId }, { refreshToken: null }); // force re-login
      throwError(401, "Invalid or reused refresh token");
    }

    res.cookie("access_token", newAccessToken, getCookieConfig("access"));
    res.cookie("refresh_token", newRefreshToken, getCookieConfig("refresh"));

    handleSuccessResponse(res, 200, "Successfully refreshed access token");
  } catch (error) {
    clearAuthCookies(res);
    handleErrorResponse(res, error);
  }
};

module.exports = {
  registerUser,
  loginUser,
  checkAuthState,
  logoutUser,
  forgotPassword,
  resetPassword,
  changePassword,
  refreshAccessToken
};
