const express = require("express");
const router = express.Router();
const db = require("../config/db");

// Create team
router.post("/create-team", (req, res) => {

  console.log("BODY RECEIVED:", req.body);

  const { name, tournament_id } = req.body;

  const sql = "INSERT INTO teams (name, tournament_id) VALUES (?, ?)";

  db.query(sql, [name, tournament_id], (err, result) => {

    if (err) {
      console.error("DATABASE ERROR:", err);
      return res.status(500).json(err);
    }

    res.json({ message: "Team created successfully ⚽" });

  });

});

// Get all teams
router.get("/teams", (req, res) => {

const sql = "SELECT * FROM teams";

db.query(sql, (err, result) => {

if(err){
console.error(err);
return res.status(500).json(err);
}

res.json(result);

});

});

// Delete Team
router.delete("/delete-team/:id", (req, res) => {

const teamId = req.params.id;

// 1️⃣ delete goals first
db.query(
`DELETE FROM goals 
WHERE scorer_id IN (SELECT id FROM players WHERE team_id = ?)`,
[teamId]
);

// 2️⃣ delete players
db.query("DELETE FROM players WHERE team_id = ?", [teamId]);

// 3️⃣ delete matches
db.query(
"DELETE FROM matches WHERE team1_id = ? OR team2_id = ?",
[teamId, teamId]
);

// 4️⃣ finally delete team
db.query("DELETE FROM teams WHERE id = ?", [teamId], (err, result) => {

if(err){
console.error("DELETE ERROR:", err);
return res.status(500).json(err);
}

res.json({ message: "Team deleted successfully ⚽" });

});

});

module.exports = router;