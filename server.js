const express = require("express");
const cors = require("cors");
require("dotenv").config();

const db = require("./config/db");

const app = express();

app.use(cors());
app.use(express.json());

// Import routes
const teamRoutes = require("./routes/teams");
const playerRoutes = require("./routes/players");
const matchRoutes = require("./routes/matches");
const goalRoutes = require("./routes/goals");
const statsRoutes = require("./routes/stats");
const tournamentRoutes = require("./routes/tournaments");
const authRoutes = require("./routes/auth");

// Use routes
app.use("/api", tournamentRoutes);
app.use("/api", teamRoutes);
app.use("/api", playerRoutes);
app.use("/api", authRoutes);
app.use("/api/matches", matchRoutes);
app.use("/api", goalRoutes);
app.use("/api/stats", statsRoutes);

// Test route
app.get("/", (req, res) => {
  res.send("Football System Backend Running ⚽");
});

// Start server
app.listen(5000, () => {
  console.log("Server running on port 5000 🚀");
});
