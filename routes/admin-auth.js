// const express = require('express');
// const axios = require("axios");
// const { put, del } = require("@vercel/blob"); // Import Vercel Blob
// const bcrypt = require('bcrypt');
// const jwt = require('jsonwebtoken');

import express from 'express';
import axios from 'axios';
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
router.get("/", (req, res) => res.send("Admin auth are connected."));

// Admin Login
router.post('/admin-login', async (req, res) => {
  const { email, password } = req.body;
  try {
    // Get only required fields
    const adminRes = await req.db.query(
      'SELECT id, first_name, last_name, email, role, password FROM admins WHERE email = ?',
      [email]
    );
    const admin = adminRes[0];
    if (!admin) {
      return res.status(400).json({ message: 'Admin account not found' });
    }
    // console.log(admin) 
    if (!admin.password) {
      return res.status(400).json({ message: 'Admin does not have a password set' });
    }
    const isMatch = await bcrypt.compare(password, admin.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }
    // Update last_login and is_active
    await req.db.query(
      'UPDATE admins SET last_login = NOW(), is_active = 1 WHERE id = ?',
      [admin.id]
    );
    // Create JWT token
    const token = jwt.sign(
      { id: admin.id, role: admin.role },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );
    // Return admin details (excluding password)
    const safeAdmin = {
      id: admin.id,
      first_name: admin.first_name,
      last_name: admin.last_name,
      username: admin.username,
      email: admin.email,
      role: admin.role,
    };
    
    res.json({ token, admin: safeAdmin });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});

// module.exports = router;
export default router;