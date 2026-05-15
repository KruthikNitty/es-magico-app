const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const http = require('http');
const { connectDB } = require('./src/config/db');
const { initWS } = require('./src/websocket/wsHandler');
require('dotenv').config();

const app = express();
const server = http.createServer(app);

connectDB();
initWS(server);

app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_URL || '*' }));
app.use(express.json());

// ── Debug which route is broken ──
const authRouter = require('./src/routes/auth');
const projectRouter = require('./src/routes/projects');
const taskRouter = require('./src/routes/tasks');

console.log('auth type:', typeof authRouter);
console.log('projects type:', typeof projectRouter);
console.log('tasks type:', typeof taskRouter);

app.use('/api/auth', authRouter);
app.use('/api/projects', projectRouter);
app.use('/api/projects', taskRouter);

app.get('/health', (req, res) => res.json({ status: 'ok' }));

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));

module.exports = { app, server };