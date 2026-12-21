const redisClient = require('../config/redis');

const CACHE_TTL_SECONDS = 86400; // 24hrs

const getCache = async (key) => {
    try {
        const value = await redisClient.get(key);
        return value ? JSON.parse(value) : null;
    } catch (error) {
        console.warn(`Redis GET failed for ${key}:`, error.message);
        return null;
    }
}

const setCache = async (key, value, ttl = CACHE_TTL_SECONDS) => {
    try {
        await redisClient.setEx(key, ttl, JSON.stringify(value));
    } catch (error) {
        console.warn(`Redis SET failed for ${key}:`, error.message);
    }
}

module.exports = {
    getCache,
    setCache,
};