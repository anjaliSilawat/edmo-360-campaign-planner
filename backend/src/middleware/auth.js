const jwt = require("jsonwebtoken");

// 401 = we don't know who you are
function checkLogin(req, res, next) {
  try {
    req.user = jwt.verify(req.cookies.token, process.env.JWT_SECRET);
  } catch (error) {
    return res.status(401).json({ message: "Please login first" });
  }

  next();
}

// 403 = we know who you are, but you are not allowed
function onlyMarketing(req, res, next) {
  if (req.user.role !== "marketing") {
    return res
      .status(403)
      .json({ message: "Only marketing users can use the campaign planner" });
  }

  next();
}

module.exports = { checkLogin, onlyMarketing };
