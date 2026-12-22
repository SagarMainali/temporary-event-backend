const redisClient = require('../config/redis');
const { handleSuccessResponse } = require('./utils');

const CACHE_TTL_SECONDS = 86400; // 24hrs

const getCache = async (key) => {
    try {
        const value = await redisClient.get(key);
        return value !== null ? JSON.parse(value) : null;
    } catch (error) {
        console.warn(`Redis GET failed for ${key}:`, error.message);
        return null;
    }
}

const getCacheAndRespond = async (key, res, message = "Success") => {
    const cached = await getCache(key);
    if (cached === null) return false;

    handleSuccessResponse(res, 200, message, cached);
    return true;
};

const setCache = async (key, value, ttl = CACHE_TTL_SECONDS) => {
    if (value === undefined) return;
    try {
        await redisClient.setEx(key, ttl, JSON.stringify(value));
    } catch (error) {
        console.warn(`Redis SET failed for ${key}:`, error.message);
    }
}

const setCacheAndRespond = (key, value, res, message = "Success", ttl = CACHE_TTL_SECONDS) => {
    setCache(key, value, ttl);
    return handleSuccessResponse(res, 200, message, value);
};

const deleteCache = async (keys) => {
    try {
        // Normalize input to an array and filter out any accidental null/undefined/empty values
        const keyList = (Array.isArray(keys) ? keys : [keys]).filter(Boolean);

        if (keyList.length === 0) return;

        await redisClient.del(keyList);
    } catch (error) {
        console.warn(`Redis DEL failed for ${keys}:`, error.message);
    }
};


module.exports = {
    getCache,
    getCacheAndRespond,
    setCache,
    setCacheAndRespond,
    deleteCache
};