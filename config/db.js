// db.js
// require('dotenv').config();
import mysql from 'mysql2';
import dotenv from 'dotenv';
dotenv.config();



let pool;

// if (!global.mysqlPool) {
  pool = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASS,
    database: process.env.DB_NAME,
    port: process.env.DB_PORT,
    waitForConnections: true,
    connectionLimit: 5,
    queueLimit: 0,
  });

  // global.mysqlPool = pool.promise(); // built-in async/await support
// }
// module.exports = global.mysqlPool;

export default {
  query: (sql, params) => {
    return new Promise((resolve, reject) => {
      pool.query(sql, params, (err, results) => {
        if (err) {
          reject(err);
        } else {
          resolve(results);
        }
      });
    });
  },
};



















// // Export the query method to be used in other files
// module.exports = {
//   query: (sql, params) => {
//     return new Promise((resolve, reject) => {
//       pool.query(sql, params, (err, results) => {
//         if (err) {
//           reject(err);
//         } else {
//           resolve(results);
//         }
//       });
//     });
//   },
// };










// const { Pool } = require('pg');
// require('dotenv').config();

// const pool = new Pool({
//     host: process.env.DB_HOST,
//     user: process.env.DB_USER,
//     password: process.env.DB_PASS,
//     database: process.env.DB_NAME,
//     port: process.env.DB_PORT,
// });

// module.exports = {
//     query: (text, params) => pool.query(text, params),
// };
