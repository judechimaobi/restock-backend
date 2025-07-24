// const express = require('express');
// const bodyParser = require('body-parser');
// const cors = require('cors');
// const passport = require('./config/passport');
// const db = require('./config/db');
import express from 'express';
import bodyParser from 'body-parser';
import cors from 'cors';
import passport from './config/passport.js';
import db from './config/db.js';
import cookieParser from 'cookie-parser';

import authRoutes from './routes/auth.js';
import civicAuthRoutes from './routes/civic-auth.js';
import adminAuthRoutes from './routes/admin-auth.js';
import serverApp from './routes/server.js';
import locationRoutes from './routes/location.js';
import adminRoutes from './routes/admin-routes.js';
import adminUser from './routes/admin-user.js';

import authenticate from './middleware/authenticate.js';

import fileUpload from 'express-fileupload';
import dotenv from 'dotenv';
dotenv.config();


const app = express();


// const authRoutes = require('./routes/auth');
// const adminAuthRoutes = require('./routes/admin-auth');
// const serverApp = require('./routes/server');
// const locationRoutes = require('./routes/location');
// const adminRoutes = require('./routes/admin-routes');
// const adminUser = require('./routes/admin-user');

// const authenticate = require('./middleware/authenticate'); // import auth middleware

// const app = express();
// const fileUpload = require('express-fileupload');

// require('dotenv').config();

// Middleware
const isProd = process.env.NODE_ENV === 'production';
const allowedOrigins = [
    process.env.WEB_ORIGIN_DEV,
    process.env.EXPO_DEV_URL,
    process.env.WEB_ORIGIN_PROD,
    process.env.DEEP_LINK_SCHEME,
];

const corsOptions = {
  origin: function (origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error(`Not allowed by CORS: ${origin}`));
    }
  },
  credentials: true,
};

app.use(cors(isProd ? corsOptions : { origin: true, credentials: true }));

app.use(cookieParser());
app.use(bodyParser.json());
app.use(passport.initialize());
app.use(fileUpload());

// Attach DB to every request
app.use((req, res, next) => {
  req.db = db;
  next();
});

// Public routes (no authentication)
app.use('/auth', authRoutes);
app.use('/admin-auth', adminAuthRoutes);
app.get("/", (req, res) => res.send("Server is LIVE!"));
app.use('/server', serverApp);
app.use('/location', locationRoutes);
app.use('/civic-auth', civicAuthRoutes);


// Protected routes (requires token)
app.use('/admin-routes', authenticate, adminRoutes);
app.use('/admin-user', authenticate, adminUser);

// Vercel export
// module.exports = app;
export default app;
