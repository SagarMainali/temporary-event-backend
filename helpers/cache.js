const redisClient = require('../config/redis');
const { handleSuccessResponse, throwError } = require('./utils');

const DEFAULT_CACHE_TTL_SECONDS = 86400; // 24hrs
const NOT_FOUND_SENTINEL = "__NOT_FOUND__";
const NEGATIVE_CACHE_TTL_SECONDS = 60;

// handle cache-hit, cache-miss and negative caching
const getCache = async (key, notFoundMessage = "Resource not found") => {
    if (!redisClient.isReady) return null;

    try {
        const data = await redisClient.get(key);
        if (!data) return null;

        const parsed = JSON.parse(data);

        if (parsed === NOT_FOUND_SENTINEL) {
            throwError(404, notFoundMessage);
        }

        return parsed;
    } catch (error) {
        // Re-throw intentional 404s, swallow Redis connection errors
        if (error.statusCode === 404) throw error;
        console.warn(`Redis GET failed for ${key}:`, error.message);
        return null;
    }
};

const getCacheAndRespond = async (key, res, message = "Success", notFoundMessage = "Resource not found") => {
    const cached = await getCache(key, notFoundMessage);
    if (cached === null) return false;

    handleSuccessResponse(res, 200, message, cached);
    return true;
};


const setCache = async (key, value, ttl = DEFAULT_CACHE_TTL_SECONDS) => {
    if (!redisClient.isReady) return null;

    if (value === undefined) return;
    try {
        await redisClient.setEx(key, ttl, JSON.stringify(value));
    } catch (error) {
        console.warn(`Redis SET failed for ${key}:`, error.message);
    }
}

const setNegativeCache = (key, ttl = NEGATIVE_CACHE_TTL_SECONDS) => {
    if (!redisClient.isReady) return null;

    setCache(key, NOT_FOUND_SENTINEL, ttl);
};

const setCacheAndRespond = (key, value, res, message = "Success", ttl = DEFAULT_CACHE_TTL_SECONDS) => {
    setCache(key, value, ttl);
    return handleSuccessResponse(res, 200, message, value);
};

const deleteCache = async (keys) => {
    if (!redisClient.isReady) return null;
    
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
    setNegativeCache,
    setCacheAndRespond,
    deleteCache
};