const jwt = require('jsonwebtoken');

const generateToken = (user) => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is not defined');
  }

  return jwt.sign(
    { id: user._id.toString(), role: user.role },
    secret,
    { expiresIn: '7d' }
  );
};

module.exports = generateToken;
