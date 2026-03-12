const express = require("express");
const router = express.Router();
const db = require("../config/db");

// Create match
router.post("/create-match", (req, res) => {
  const { team1_id, team2_id, tournament_id, match_date } = req.body;

  const sql = `
    INSERT INTO matches (team1_id, team2_id, tournament_id, match_date, status)
    VALUES (?, ?, ?, ?, 'live')
  `;

  db.query(sql, [team1_id, team2_id, tournament_id, match_date], (err, result) => {
    if (err) return res.status(500).json(err);

    res.json({ message: "Match created successfully ⚽" });
  });
});


// ✅ LIVE MATCH SCORE
router.get("/live/:id", (req, res) => {

  const matchId = req.params.id;

  const sql = `
  SELECT 
      matches.id AS match_id,
      t1.name AS team1,
      t2.name AS team2,

  SUM(CASE 
      WHEN players.team_id = matches.team1_id THEN 1
      ELSE 0
  END) AS team1_score,

  SUM(CASE 
      WHEN players.team_id = matches.team2_id THEN 1
      ELSE 0
  END) AS team2_score

  FROM matches

  LEFT JOIN goals ON goals.match_id = matches.id
  LEFT JOIN players ON goals.scorer_id = players.id

  JOIN teams t1 ON matches.team1_id = t1.id
  JOIN teams t2 ON matches.team2_id = t2.id

  WHERE matches.id = ?

  GROUP BY matches.id
  `;

  db.query(sql, [matchId], (err, result) => {
    if (err) return res.status(500).json(err);

    res.json(result[0]);
  });

});

// Get all matches
router.get("/all", (req, res) => {

const sql = `
SELECT 
matches.id,
t1.name AS team1,
t2.name AS team2,
matches.match_date
FROM matches
JOIN teams t1 ON matches.team1_id = t1.id
JOIN teams t2 ON matches.team2_id = t2.id
`;

db.query(sql, (err, result) => {

if(err){
console.error(err);
return res.status(500).json(err);
}

res.json(result);

});

});

// Get players from both teams in a match
router.get("/players/:matchId", (req, res) => {

const matchId = req.params.matchId;

const sql = `
SELECT players.id, players.name
FROM players
JOIN matches 
ON players.team_id = matches.team1_id 
OR players.team_id = matches.team2_id
WHERE matches.id = ?
`;

db.query(sql,[matchId],(err,result)=>{

if(err) return res.status(500).json(err);

res.json(result);

});

});

// Delete match
// Delete match and its goals
router.delete("/delete-match/:id", (req, res) => {

const matchId = req.params.id;

// 1️⃣ Delete goals related to the match
db.query("DELETE FROM goals WHERE match_id = ?", [matchId], (err) => {

if(err){
console.error("Error deleting goals:", err);
return res.status(500).json(err);
}

// 2️⃣ Then delete the match
db.query("DELETE FROM matches WHERE id = ?", [matchId], (err,result)=>{

if(err){
console.error("Error deleting match:", err);
return res.status(500).json(err);
}

res.json({message:"Match and its goals deleted successfully ⚽"});

});

});

});


module.exports = router;