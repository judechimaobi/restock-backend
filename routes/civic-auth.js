import express from 'express';
import { CookieStorage, CivicAuth, buildLogoutRedirectUrl, isLoggedIn } from '@civic/auth/server';
import cookieParser from 'cookie-parser';
import { generateTokens } from '../utils/tokenUtils.js';

const router = express.Router();
// app.use(cookieParser());
const config = {
  clientId: process.env.EXPO_PUBLIC_CLIENTID,
  redirectUrl: `${process.env.BASE_URL}/civic-auth/callback` // e.g. https://restock.ngrok.io/auth/callback
};

// Civic-compatible cookie storage adapter
class ExpressCookieStorage extends CookieStorage {
  constructor(req, res) {
    const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
    super({
      secure: isHttps,
      sameSite: isHttps ? 'none' : 'lax',
      httpOnly: false,
      path: '/',
    });
    this.req = req;
    this.res = res;
  }
  async get(key) {
    return this.req.cookies[key] ?? null;
  }
  async set(key, value) {
    this.res.cookie(key, value, this.settings);
    this.req.cookies[key] = value;
  }
  async delete(key) {
    this.res.clearCookie(key);
  }
}


// Login URL
router.get('/login-url', async (req, res) => {
  const url = await req.civicAuth.buildLoginUrl({ state: req.query.state });
  res.redirect(url.toString());
});


// Apply Civic to each request
router.use((req, res, next) => {
  req.storage = new ExpressCookieStorage(req, res);
  req.civicAuth = new CivicAuth(req.storage, config);
  next();
});








router.post('/civic-login', async (req, res) => {
  // const { idToken } = req.body;
  // if (!idToken) return res.status(400).json({ message: 'idToken required' });
  const { state } = req.body;
  if (!state.idToken) return res.status(400).json({ message: 'idToken required' });
  // console.log("state: ", state);
  // return;
  try {
    // const civic = new CivicAuth(storage, config);
    // const civic = req.civicAuth;

    // Verify Civic id_token
    // console.log("STORAGE: ", storage);
    // console.log("CONFIG: ", config);
    // console.log("idToken: ", idToken);
    // console.log("CIVIC: ", civic);

    // const claims = await civic.getUser();
    // const claims = await civic.verifyIdToken(idToken);
    
    // console.log("CLAIMS: ", claims);
    // const firstName = state.name || '';
    // const lastName = state.name || '';
    let firstName = '';
    let lastName = '';
    const email = state.user.email?.toLowerCase();
    if (state.user.name) {
      const parts = state.user.name.trim().split(' ');
      firstName = parts[0];
      lastName = parts.slice(1).join(' ') || ''; // handles middle names too
    }

    const userRes = await req.db.query('SELECT * FROM users WHERE email = ?', [email]);
    let user = userRes[0];

    console.log("Existing user: ", user);
    if (!user) {
      // hashedPassword = null
      await req.db.query(
        'INSERT INTO users (email, first_name, last_name) VALUES (?, ?, ?)',
        [email, firstName, lastName]
      );
      const newUserRes = await req.db.query('SELECT * FROM users WHERE email = ?', [email]);
      user = newUserRes[0];
    }
    console.log("New user: ", user);
    await req.db.query('UPDATE users SET last_log_in = NOW() WHERE id = ?', [user.id]);

    // Issue your own JWT tokens
    const { accessToken, refreshToken } = generateTokens({ id: user.id });

    res.json({ user, accessToken, refreshToken });
  } catch (err) {
    console.error('Civic login failed:', err);
    res.status(401).json({ message: 'Invalid Civic token' });
  }
});














// Callback handler
router.get('/callback', async (req, res) => {
  const { code, state } = req.query;

  try {
    const result = await req.civicAuth.handleCallback({ code, state, req });
    const userInfo = result.user;

    const email = userInfo.email?.toLowerCase();
    const firstName = userInfo.given_name || '';
    const lastName = userInfo.family_name || '';

    let [user] = await req.db.query('SELECT * FROM users WHERE email = ?', [email]);
    if (!user) {
      await req.db.query(
        'INSERT INTO users (email, password, first_name, last_name) VALUES (?, NULL, ?, ?)',
        [email, firstName, lastName]
      );
      [user] = await req.db.query('SELECT * FROM users WHERE email = ?', [email]);
    }

    await req.db.query('UPDATE users SET last_log_in = NOW() WHERE id = ?', [user.id]);

    const { accessToken, refreshToken } = generateTokens({ id: user.id });

    // You can choose to store accessToken in cookie or redirect to app
    return res.json({ user, accessToken, refreshToken });

  } catch (err) {
    console.error('Callback error:', err);
    res.redirect('/?error=civic_auth_failed');
  }
});

// Logout
router.get('/logout', async (req, res) => {
  try {
    const urlString = await req.civicAuth.buildLogoutRedirectUrl();
    await req.civicAuth.clearTokens();

    const url = new URL(urlString);
    url.searchParams.delete('state');

    res.redirect(url.toString());
  } catch (err) {
    console.error('Logout error:', err);
    await req.civicAuth.clearTokens();
    res.redirect('/');
  }
});

// Middleware to protect routes
// const civicAuthMiddleware = async (req, res, next) => {
//   const loggedIn = await req.civicAuth.isLoggedIn();
//   if (!loggedIn) return res.status(401).send('Unauthorized');
//   next();
// };

// export { router as civicAuthRouter, civicAuthMiddleware };
export default router;
