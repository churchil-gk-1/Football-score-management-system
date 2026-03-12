const express = require("express");
const router = express.Router();
const db = require("../config/db");

// Add player
router.post("/create-player", (req, res) => {
  const { name, team_id } = req.body;

  const sql = "INSERT INTO players (name, team_id) VALUES (?, ?)";

  db.query(sql, [name, team_id], (err, result) => {
    if (err) {
      return res.status(500).json(err);
    }

    res.json({ message: "Player added successfully ⚽" });
  });
});

// Get all players
router.get("/players", (req, res) => {

const sql = "SELECT * FROM players";

db.query(sql, (err, result) => {

if(err){
console.error(err);
return res.status(500).json(err);
}

res.json(result);

});

});

// Delete Player
router.delete("/delete-player/:id", (req, res) => {

const playerId = req.params.id;

// delete goals first because goals reference players
db.query("DELETE FROM goals WHERE scorer_id = ? OR assist_id = ?", [playerId, playerId]);

// delete player
db.query("DELETE FROM players WHERE id = ?", [playerId], (err, result) => {

if(err){
console.error("DELETE PLAYER ERROR:", err);
return res.status(500).json(err);
}

res.json({ message: "Player deleted successfully ⚽" });

});

});

module.exports = router;