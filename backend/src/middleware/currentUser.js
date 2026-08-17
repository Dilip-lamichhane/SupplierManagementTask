const { USERS } = require("../utils/seedUsers");
const { AppError } = require("../errors/AppError");

function currentUser(req, res, next) {
  const userId = req.headers["x-user-id"];
  const user = USERS.find((u) => u.id === userId);
  if (!user) {
    return next(new AppError("UNKNOWN_USER", 401, "Missing or invalid X-User-Id header."));
  }
  req.user = user;
  next();
}

module.exports = { currentUser };
