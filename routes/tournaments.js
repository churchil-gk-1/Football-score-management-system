const express = require("express");
const router = express.Router();
const db = require("../config/db");

// Create tournament
router.post("/create-tournament", (req, res) => {

const { name, start_date, end_date } = req.body;

const sql = `
INSERT INTO tournaments (name, start_date, end_date)
VALUES (?, ?, ?)
`;

db.query(sql,[name,start_date,end_date],(err,result)=>{

if(err){
console.error(err);
return res.status(500).json(err);
}

res.json({
message:"Tournament created successfully 🏆",
tournament_id: result.insertId
});

});

});

// Delete tournament
router.delete("/delete-tournament/:id", (req, res) => {

const tournamentId = req.params.id;

// 1️⃣ Delete goals from matches in this tournament
db.query(`
DELETE FROM goals 
WHERE match_id IN (
SELECT id FROM matches WHERE tournament_id = ?
)`, [tournamentId]);

// 2️⃣ Delete matches
db.query("DELETE FROM matches WHERE tournament_id = ?", [tournamentId]);

// 3️⃣ Delete goals of players in teams of this tournament
db.query(`
DELETE FROM goals 
WHERE scorer_id IN (
SELECT id FROM players WHERE team_id IN (
SELECT id FROM teams WHERE tournament_id = ?
)
)`, [tournamentId]);

// 4️⃣ Delete players
db.query(`
DELETE FROM players 
WHERE team_id IN (
SELECT id FROM teams WHERE tournament_id = ?
)`, [tournamentId]);

// 5️⃣ Delete teams
db.query("DELETE FROM teams WHERE tournament_id = ?", [tournamentId]);

// 6️⃣ Delete tournament
db.query("DELETE FROM tournaments WHERE id = ?", [tournamentId], (err,result)=>{

if(err){
console.error(err);
return res.status(500).json(err);
}

res.json({message:"Tournament deleted successfully 🏆"});

});

});

// Get all tournaments
router.get("/tournaments", (req, res) => {

const sql = "SELECT * FROM tournaments";

db.query(sql,(err,result)=>{

if(err){
console.error(err);
return res.status(500).json(err);
}

res.json(result);

});

});

module.exports = router;