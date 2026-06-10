const crypto = require("crypto");

const setCsrfCookie = (req, res, next) => {
  if (!req.cookies["xsrf-token"]) {
    const token = crypto.randomBytes(32).toString("hex");
    res.cookie("xsrf-token", token, {
      httpOnly: false,
      sameSite: "Strict",
      path: "/",
    });
    req.cookies["xsrf-token"] = token;
  }
  next();
};

const validateCsrf = (req, res, next) => {
  if (["POST", "PUT", "DELETE"].includes(req.method)) {
    const cookieToken = req.cookies["xsrf-token"];
    const headerToken = req.headers["x-xsrf-token"];
    if (!cookieToken || !headerToken || cookieToken !== headerToken) {
      return res.status(403).json({ message: "Invalid CSRF token" });
    }
  }
  next();
};

module.exports = { setCsrfCookie, validateCsrf };
