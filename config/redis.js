const { createClient } = require('redis');

const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
const redisClient = createClient({
    url: redisUrl,
    socket: {
        reconnectStrategy: (retries) => {
            if (retries > 3) {
                console.error('Redis max retries reached. Stopping reconnection.');
                return new Error('Redis connection failed');
            }
            return Math.min(retries * 200, 1000);
        },
    },
});

redisClient.on('error', (err) => console.error('Redis Client Error:', err));
redisClient.on('ready', () => console.log('Redis connected 💾'));

if (!redisClient.isOpen) {
    redisClient.connect().catch((err) => console.error('Redis Connect Error:', err));
}

module.exports = redisClient;
