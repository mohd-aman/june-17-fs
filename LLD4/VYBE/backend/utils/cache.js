const redisClient = require("../config/redis");

const getCache = async (key)=>{
  if(!redisClient?.isReady) return null;
  const value = await redisClient.get(key);
  return value ? JSON.parse(value):null;
}

const setCache = async (key, data, seconds)=>{
  if(!redisClient?.isReady) return;
  await redisClient.set(key,JSON.stringify(data),{EX:seconds})
}

const clearCache = async (key)=>{
  if(!redisClient?.isReady) return;
  await redisClient.del(key);
}

module.exports = {getCache, setCache, clearCache}