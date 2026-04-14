const { getAdminClient } = require('../supabase');

/**
 * Express middleware that verifies the Supabase JWT from the
 * Authorization header and attaches `req.user` + `req.accessToken`.
 */
async function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const match = header.match(/^Bearer\s+(.+)$/i);
    if (!match) {
      return res.status(401).json({ error: 'Missing bearer token' });
    }
    const token = match[1];

    const admin = getAdminClient();
    const { data, error } = await admin.auth.getUser(token);
    if (error || !data || !data.user) {
      return res.status(401).json({ error: 'Invalid or expired token' });
    }

    req.user = data.user;
    req.accessToken = token;
    return next();
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Auth error' });
  }
}

module.exports = { requireAuth };
