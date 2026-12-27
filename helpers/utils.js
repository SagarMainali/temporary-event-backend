const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");

const generateToken = (id, secret, duration) => {
    try {
        const token = jwt.sign(
            { id },
            secret,
            { expiresIn: duration, }
        );
        return token;
    } catch (error) {
        console.log("🚀 ~ generateToken ~ error:", error)
        return null
    }
};

const verifyToken = (token, secret) => {
    try {
        const decoded = jwt.verify(token, secret);
        return { statusCode: 200, valid: true, payload: decoded };
    } catch (error) {
        if (error.name === 'TokenExpiredError') {
            return { statusCode: 401, valid: false, errorMessage: 'Token has expired' };
        }
        if (error.name === 'JsonWebTokenError') {
            return { statusCode: 401, valid: false, errorMessage: 'Invalid token' };
        }
        return { statusCode: 500, valid: false, errorMessage: 'Token verification failed' };
    }
};

const generateHashedPassword = async (password) => {
    try {
        const saltRounds = 10;
        const hashedPassword = await bcrypt.hash(password, saltRounds);
        return hashedPassword;
    } catch (error) {
        console.log("🚀 ~ hashedPassword ~ error:", error)
        return null
    }
};

const comparePassword = async (password, hashedPassword) => {
    try {
        const match = await bcrypt.compare(password, hashedPassword);
        return match;
    } catch (error) {
        console.log("🚀 ~ comparePassword ~ error:", error)
        return false
    }
};

// throw error to catch block
const throwError = (statusCode, errorMessage) => {
    const error = new Error(errorMessage);
    error.statusCode = statusCode;
    throw error;
}

// return error response
const handleErrorResponse = (res, error) => {
    console.log("🚀 ~ handleErrorResponse ~ error:", error)

    const statusCode = error.statusCode || 500;
    const message = error.message || "Internal server error";

    res.status(statusCode).json({
        success: false,
        message
    });
};

// return success response
const handleSuccessResponse = (res, statusCode, message, data = null) => {
    const response = {
        success: true,
        message
    }

    if (data) {
        response.data = data;
    }

    res.status(statusCode).json(response);
};

const COOKIE_PATHS = {
    access: "/",
    refresh: "/auth/refresh-token",
};

const getCookieConfig = (type = "access") => {
    return {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production", // true: send cookies in HTTPS only, so doesn't work for localhost(exception: chrome/firefox); false: send cookies in both HTTP & HTTPS;
        sameSite: "lax",  // none: if different domains (but secure must be true); lax: if same domains (also works on localhost even with diff ports);
        maxAge: 7 * 24 * 60 * 60 * 1000, // 7d for both accessToken and refreshToken. axios interceptor needs the expired access token to trigger refresh token endpoint
        path: COOKIE_PATHS[type]
    }
}

const clearAuthCookies = (res) => {
    // strip maxAge to avoid depreciation warning logs
    const { maxAge: accessMaxAge, ...accessOptions } = getCookieConfig("access");
    const { maxAge: refreshMaxAge, ...refreshOptions } = getCookieConfig("refresh");

    res.clearCookie("access_token", accessOptions);
    res.clearCookie("refresh_token", refreshOptions);
};


module.exports = {
    generateHashedPassword,
    comparePassword,
    generateToken,
    verifyToken,
    throwError,
    handleErrorResponse,
    handleSuccessResponse,
    getCookieConfig,
    clearAuthCookies
};