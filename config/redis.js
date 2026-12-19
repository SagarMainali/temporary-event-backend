import { createClient } from 'redis';

const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';

const redisClient = createClient({ url: redisUrl });

redisClient.on('error', (err) => console.error('Redis Client Error:', err));
redisClient.on('ready', () => console.log('Redis connected'));

if (!redisClient.isOpen) {
    await redisClient.connect();
}

export default redisClient;
