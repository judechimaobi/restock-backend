
const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const passport = require('./config/passport');
const db = require('./db'); // Import the centralized database connection
const authRoutes = require('./routes/auth');
const serverApp = require('./routes/server');
const locationRoutes = require('./routes/location');
const adminRoutes = require('./routes/admin-routes');

const app = express();
const fileUpload = require('express-fileupload');

require('dotenv').config();


// Middleware
app.use(cors({ origin: '*' }));
app.use(bodyParser.json());
app.use(passport.initialize());
app.use(fileUpload());

// Middleware to attach the database to each request
app.use((req, res, next) => {
    req.db = db;
    next();
});

// Routes
app.use('/auth', authRoutes);
app.use('/server', serverApp);
app.use('/location', locationRoutes);
app.use('/admin-routes', adminRoutes);
app.get("/", (req, res) => res.send("Server is LIVE!"));

// Vercel requires exporting the app instead of listening on a port
module.exports = app;





// const express = require("express");
// const app = express();
// const bodyParser = require('body-parser');
// const cors = require('cors');
// const passport = require('./config/passport');
// const db = require('./db'); // Import the centralized database connection
// const authRoutes = require('./routes/auth');
// const serverApp = require('./routes/server');

// // Middleware
// app.use(cors({ origin: '*' }));
// // app.use(bodyParser.json());
// // app.use(passport.initialize());

// // // Middleware to attach the database to each request
// // app.use((req, res, next) => {
// //     req.db = db;
// //     next();
// // });


// // Routes
// app.use('/auth', authRoutes);
// app.use('/server', serverApp);

// app.get("/", (req, res) => res.send("Express on Vercel test with auth"));
// // app.listen(3001, () => console.log("Server ready on port 3000."));

// module.exports = app;
