const express = require("express");
const router = express.Router();
const db = require("../config/db");

// Top Scorers
router.get("/topscorers", (req, res) => {

const sql = `
    SELECT 
        players.id,
        players.name,
        teams.name AS team,
        COUNT(goals.id) AS total_goals
    FROM goals
    JOIN players ON goals.scorer_id = players.id
    JOIN teams ON players.team_id = teams.id
    GROUP BY players.id, players.name, teams.name
    ORDER BY total_goals DESC
`;

    db.query(sql, (err, result) => {
        if(err) return res.status(500).json(err);

        res.json(result);
    });

});


router.get("/topassists", (req, res) => {

    const sql = `
    SELECT 
        players.id,
        players.name,
        teams.name AS team,
        COUNT(goals.id) AS total_assists
    FROM goals
    JOIN players ON goals.assist_id = players.id
    JOIN teams ON players.team_id = teams.id
    WHERE goals.assist_id IS NOT NULL
    GROUP BY players.id
    ORDER BY total_assists DESC
    `;

    db.query(sql, (err, results) => {
        if (err) return res.status(500).json(err);
        res.json(results);
    });

});

// Tournament points table
router.get("/pointstable", (req, res) => {

const sql = `
SELECT 
    teams.id,
    teams.name,

COUNT(matches.id) AS played,

SUM(
CASE 
WHEN (matches.team1_id = teams.id AND matches.team1_score > matches.team2_score)
OR (matches.team2_id = teams.id AND matches.team2_score > matches.team1_score)
THEN 1 ELSE 0
END
) AS wins,

SUM(
CASE 
WHEN matches.team1_score = matches.team2_score
THEN 1 ELSE 0
END
) AS draws,

SUM(
CASE 
WHEN (matches.team1_id = teams.id AND matches.team1_score < matches.team2_score)
OR (matches.team2_id = teams.id AND matches.team2_score < matches.team1_score)
THEN 1 ELSE 0
END
) AS losses,

(
SUM(
CASE 
WHEN (matches.team1_id = teams.id AND matches.team1_score > matches.team2_score)
OR (matches.team2_id = teams.id AND matches.team2_score > matches.team1_score)
THEN 3
WHEN matches.team1_score = matches.team2_score
THEN 1
ELSE 0
END
)
) AS points

FROM teams

LEFT JOIN matches 
ON matches.team1_id = teams.id 
OR matches.team2_id = teams.id

GROUP BY teams.id

ORDER BY points DESC
`;

db.query(sql,(err,result)=>{
    if(err) return res.status(500).json(err);

    res.json(result);
});

});

module.exports = router;