require("dotenv").config();

const http = require("http");
const app = require("./app");
const connectDB = require("./config/db");
const redisClient = require("./config/redis");
const {initSocket} = require("./socket")

const PORT = process.env.PORT || 3000;

const server = http.createServer(app);
initSocket(server);

// The cache is optional: VYBE starts even if Redis is not there yet
if(redisClient){
  redisClient.connect().catch((err)=>console.log("Reddis connect failed : ", err.message))
}

connectDB()
  .then(() => {
    server.listen(PORT, () => {
      console.log("Server is running on port " + PORT);
    });
  })
  .catch((err) => {
    console.error("Database connection failed:", err);
    process.exit(1);
  });
