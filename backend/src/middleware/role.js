// Single-role system: any authenticated user has full access
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'User not authenticated' });
    }
    next();
  };
};

module.exports = { authorize };
