const findOrCreateUser = async (db, { googleId, email, firstName, lastName, picture }) => {
  try {
    // Check if user exists
    const userResult = await db.query('SELECT * FROM users WHERE email = ?', [email]);
    let user = userResult[0];

    if (user) {
      // Update the user's Google ID and picture if missing
      await db.query('UPDATE users SET google_id = ?, profile_picture = ?, last_log_in = NOW() WHERE id = ?', [
        googleId, picture, user.id
      ]);
      return { ...user, google_id: googleId, profile_picture: picture };
    }

    // Create new user
    await db.query(
      `INSERT INTO users (email, first_name, last_name, google_id, profile_picture) VALUES (?, ?, ?, ?, ?)`,
      [email, firstName, lastName, googleId, picture]
    );

    const newUserRes = await db.query('SELECT * FROM users WHERE email = ?', [email]);
    return newUserRes[0];
  } catch (err) {
    throw err;
  }
};
