const http = require('http');
const dotenv = require('dotenv');
const connectDB = require('./config/db');
const { validateEnv } = require('./config/env');
const { initSocket } = require('./config/socket');
const app = require('./app');

dotenv.config();
validateEnv();

const PORT = process.env.PORT || 5001;
const httpServer = http.createServer(app);
initSocket(httpServer);

connectDB().then(() => {
  httpServer.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
});
