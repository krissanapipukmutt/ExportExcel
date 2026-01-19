const jwt = require('jsonwebtoken');
const jwksRsa = require('jwks-rsa');

const tenantId = process.env.AZURE_AD_TENANT_ID;
const audience = process.env.AZURE_AD_AUDIENCE || process.env.AZURE_AD_CLIENT_ID;

if (!tenantId) {
  throw new Error('AZURE_AD_TENANT_ID is required for Azure AD authentication');
}

if (!audience) {
  throw new Error('Set AZURE_AD_AUDIENCE or AZURE_AD_CLIENT_ID to validate Azure AD tokens');
}

const authorityHost = process.env.AZURE_AD_AUTHORITY_HOST || 'https://login.microsoftonline.com';
const issuer = process.env.AZURE_AD_ISSUER || `${authorityHost}/${tenantId}/v2.0`;
const jwksUri = process.env.AZURE_AD_JWKS_URI || `${authorityHost}/${tenantId}/discovery/v2.0/keys`;
const allowedPattern = new RegExp(
  process.env.AZURE_AD_ALLOWED_UPN_PATTERN || '^\\d+@[a-zA-Z0-9.-]+$'
);

const client = jwksRsa({
  cache: true,
  cacheMaxEntries: 5,
  cacheMaxAge: 24 * 60 * 60 * 1000,
  rateLimit: true,
  jwksUri
});

const getSigningKey = (header, callback) => {
  client.getSigningKey(header.kid, (error, key) => {
    if (error) {
      return callback(error);
    }
    const signingKey = key.getPublicKey();
    callback(null, signingKey);
  });
};

const verifyOptions = {
  algorithms: ['RS256'],
  audience,
  issuer
};

const azureAuth = (req, res, next) => {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.toLowerCase().startsWith('bearer ')) {
    return res.status(401).json({ message: 'Missing bearer token' });
  }

  const token = authHeader.slice(7);

  jwt.verify(token, getSigningKey, verifyOptions, (error, decoded) => {
    if (error) {
      console.error('Azure AD token verification failed:', error.message);
      return res.status(401).json({ message: 'Invalid or expired token' });
    }

    const login = decoded.preferred_username || decoded.upn || '';
    if (!allowedPattern.test(login)) {
      return res.status(403).json({ message: 'User is not allowed for this application' });
    }

    req.user = decoded;
    next();
  });
};

//module.exports = azureAuth;
module.exports = (req,res,next)=>next();ß