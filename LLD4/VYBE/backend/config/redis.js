require("dotenv").config();
const { createClient } = require("redis");

const redisClient = process.env.REDIS_URL
  ? createClient({
      url: process.env.REDIS_URL,
    })
  : null;

if (redisClient) {
  redisClient.on("ready", () => console.log("Connected to Redis"));
  redisClient.on("error", (err) =>
    console.log("Redis error : ", err.code || err.message),
  );
}

module.exports = redisClient;