const express = require("express");
const jwt = require("jsonwebtoken");

const router = express.Router();

const JWT_SECRET = process.env.JWT_SECRET || "football-system-secret";

const credentialsByRole = {
  admin: {
    email: process.env.ADMIN_EMAIL || "admin@football.com",
    password: process.env.ADMIN_PASSWORD || "Admin@123",
    name: process.env.ADMIN_NAME || "Tournament Admin"
  },
  user: {
    email: process.env.USER_EMAIL || "user@football.com",
    password: process.env.USER_PASSWORD || "User@123",
    name: process.env.USER_NAME || "Viewer User"
  }
};

router.post("/auth/login", (req, res) => {
  const { role, email, password } = req.body || {};

  if (!role || !email || !password) {
    return res.status(400).json({ message: "Role, email, and password are required." });
  }

  const normalizedRole = String(role).toLowerCase();
  const credentials = credentialsByRole[normalizedRole];

  if (!credentials) {
    return res.status(400).json({ message: "Invalid login role selected." });
  }

  const emailMatches = email.trim().toLowerCase() === credentials.email.toLowerCase();
  const passwordMatches = password === credentials.password;

  if (!emailMatches || !passwordMatches) {
    return res.status(401).json({ message: "Incorrect credentials for the selected role." });
  }

  const token = jwt.sign(
    {
      role: normalizedRole,
      email: credentials.email,
      name: credentials.name
    },
    JWT_SECRET,
    { expiresIn: "8h" }
  );

  res.json({
    message: `${normalizedRole === "admin" ? "Admin" : "User"} login successful.`,
    token,
    role: normalizedRole,
    name: credentials.name,
    redirectTo: normalizedRole === "admin" ? "index.html" : "user.html"
  });
});

module.exports = router;
