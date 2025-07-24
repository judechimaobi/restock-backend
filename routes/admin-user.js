// const express = require('express');
// const axios = require("axios");
// const { put, del } = require("@vercel/blob"); // Import Vercel Blob
// const bcrypt = require('bcrypt');
// const jwt = require('jsonwebtoken');

import express from 'express';
import { put, del } from '@vercel/blob'; // Vercel Blob
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';

const router = express.Router();

// const password = '12345678';
// const saltRounds = 10;

// bcrypt.hash(password, saltRounds, function(err, hash) {
//   if (err) {
//     console.error('Error hashing password:', err);
//   } else {
//     console.log('Hashed password:', hash);
//   }
// });


// Endpoint: Get all products
router.get("/", (req, res) => res.send("Admin routes are connected."));



// Get User Stats
router.get("/user-stats", async (req, res) => {
  const query = `
    SELECT 
      (SELECT COUNT(*) FROM users) AS total_users,
      (SELECT COUNT(*) FROM users WHERE last_log_in >= NOW() - INTERVAL 30 DAY) AS active_users,
      (SELECT COUNT(*) FROM users WHERE created_at >= NOW() - INTERVAL 30 DAY) AS new_users
  `;

  try {
    const [results] = await req.db.query(query);
    res.status(200).json(results[0] || results);
  } catch (error) {
    console.error("Unexpected Error:", error.message);
    res.status(500).json({ error: "Unexpected server error", details: error.message });
  }
});

// Get Daily User Acquisition for Last 30 Days
router.get("/user-acquisition", async (req, res) => {
  const query = `
    SELECT 
      DATE_FORMAT(created_at, '%a, %D') AS date, 
      COUNT(*) AS new_users
    FROM users
    WHERE created_at >= NOW() - INTERVAL 30 DAY
    GROUP BY DATE(created_at)
    ORDER BY created_at ASC
  `;

  try {
    const results = await req.db.query(query);
    res.status(200).json(results);
  } catch (error) {
    console.error("Unexpected Error:", error.message);
    res.status(500).json({ error: "Unexpected server error", details: error.message });
  }
});

// Get All Users
router.get("/all-users", async (req, res) => {
  const query = `
    SELECT 
      user_id, name, email, created_at, last_log_in
    FROM users
    ORDER BY created_at DESC
  `;

  try {
    const [results] = await req.db.query(query);
    res.status(200).json(results[0] || results);
  } catch (error) {
    console.error("Unexpected Error:", error.message);
    res.status(500).json({ error: "Unexpected server error", details: error.message });
  }
});






// Fetch an admin details 
router.get('/admin-details/:id', async (req, res) => {
  const { id } = req.params;

  try {
    // let adminRes = await req.db.query('SELECT * FROM admins WHERE id = ?', [id]);
    // const admin = adminRes[0];  // Get the first record if any
    const rows = await req.db.query('SELECT * FROM admins WHERE id = ?', [id]);
    const admin = rows[0];
    if (!admin) {
      return res.status(404).json({ message: 'Admin not found' });
    }
    res.json({ admin });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// Endpoint to Update Admin Profile
router.post("/update-admin-profile", async (req, res) => {
  try {
    const { admin_id, first_name, last_name } = req.body;
    const file = req.files?.profileImage;

    if (!admin_id || !first_name || !last_name) {
      return res.status(400).json({ message: "Admin ID, first name, and last name are required." });
    }
    let img_url;
    if (file) {
      // Upload image to Vercel Blob Storage
      try {
        const blob = await put(`admins/${file.name}`, file.data, { access: "public" });
        img_url = blob.url;
      } catch (uploadError) {
        console.error("Image upload failed:", uploadError);
        return res.status(500).json({ message: "Image upload failed." });
      }
    }

    // Update admin in the database
    try {
      const query = `
        UPDATE admins 
        SET first_name = ?, last_name = ?
        ${img_url ? ", image_url = ?" : ""} 
        WHERE id = ?
      `;
      const params = img_url
        ? [first_name, last_name, img_url, admin_id]
        : [first_name, last_name, admin_id];

      await req.db.query(query, params);
      res.status(200).json({
        message: "Admin profile updated successfully",
        first_name,
        last_name,
        ...(img_url && { image_url: img_url })
      });
    } catch (dbError) {
      console.error("Database update failed:", dbError);
      return res.status(500).json({ message: "Database error." });
    }
  } catch (err) {
    console.error("Unexpected error:", err.message);
    res.status(500).json({ message: "Server error." });
  }
});

router.get('/billingaddress/:id', async (req, res) => {
  const { id } = req.params;

  const query = `
    SELECT * FROM billingaddresses 
    WHERE user_id = ? 
    ORDER BY id ASC
  `;

  try {
    // Convert db.query to a promise if not already using a promise-based driver
    const [results] = await req.db.query(query, [id]);

    res.json(results); // Return retrieved rows
  } catch (err) {
    console.error('Error fetching billing addresses:', err.message);
    res.status(500).json({ error: 'Server Error' });
  }
});

// module.exports = router;
export default router;
