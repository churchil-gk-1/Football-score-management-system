const express = require("express");
const router = express.Router();
const db = require("../config/db");

router.post("/add-goal", (req, res) => {
  const { match_id, scorer_id, assist_id, minute } = req.body;

  const goalQuery = `
    INSERT INTO goals (match_id, scorer_id, assist_id, minute)
    VALUES (?, ?, ?, ?)
  `;

  db.query(goalQuery, [match_id, scorer_id, assist_id, minute], (err) => {
    if (err) {
      return res.status(500).json(err);
    }

    db.query(
      `
        UPDATE players
        SET goals = goals + 1
        WHERE id = ?
      `,
      [scorer_id]
    );

    if (assist_id) {
      db.query(
        `
          UPDATE players
          SET assists = assists + 1
          WHERE id = ?
        `,
        [assist_id]
      );
    }

    res.json({ message: "Goal recorded successfully." });
  });
});

router.get("/goals", (req, res) => {
  const sql = `
    SELECT
      goals.id,
      goals.minute,
      CONCAT(t1.name, ' vs ', t2.name) AS match_name,
      p1.name AS scorer,
      p2.name AS assist
    FROM goals
    JOIN matches ON goals.match_id = matches.id
    JOIN teams t1 ON matches.team1_id = t1.id
    JOIN teams t2 ON matches.team2_id = t2.id
    JOIN players p1 ON goals.scorer_id = p1.id
    LEFT JOIN players p2 ON goals.assist_id = p2.id
    ORDER BY goals.minute ASC, goals.id DESC
  `;

  db.query(sql, (err, result) => {
    if (err) {
      console.error(err);
      return res.status(500).json(err);
    }

    res.json(result);
  });
});

router.delete("/delete-goal/:id", (req, res) => {
  const goalId = req.params.id;

  db.query("DELETE FROM goals WHERE id = ?", [goalId], (err) => {
    if (err) {
      console.error(err);
      return res.status(500).json(err);
    }

    res.json({ message: "Goal deleted successfully." });
  });
});

module.exports = router;
