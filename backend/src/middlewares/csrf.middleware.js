// CSRF protection via JWT double-submit.
// All routes that use validateCsrf also require auth (JWT in Authorization header).
// The frontend sends the same JWT as x-xsrf-token. Cross-site attackers cannot
// read localStorage, so they cannot forge this header value.
const validateCsrf = (req, res, next) => {
  if (["POST", "PUT", "DELETE"].includes(req.method)) {
    const authHeader = req.headers["authorization"] || "";
    const jwtToken   = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
    const csrfHeader = req.headers["x-xsrf-token"] || "";
    if (!csrfHeader || csrfHeader !== jwtToken) {
      return res.status(403).json({ message: "Invalid CSRF token" });
    }
  }
  next();
};

module.exports = { validateCsrf };
