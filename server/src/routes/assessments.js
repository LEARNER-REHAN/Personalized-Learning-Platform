import { Router } from 'express';
import { pool } from '../config/db.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

// GET all past assessment submissions for the logged-in user
router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const [assessments] = await pool.execute(
      `SELECT a.id, a.topic_id, t.title AS topic_title, t.category, t.difficulty,
              a.score, a.total_questions, a.percentage, a.submitted_at
       FROM assessments a
       JOIN topics t ON t.id = a.topic_id
       WHERE a.user_id = ?
       ORDER BY a.submitted_at DESC
       LIMIT 100`,
      [req.user.id]
    );
    res.json({ assessments });
  } catch (e) {
    next(e);
  }
});

// GET a specific assessment with question-by-question breakdown
router.get('/me/:id', requireAuth, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const [assessments] = await pool.execute(
      `SELECT a.id, a.topic_id, t.title AS topic_title, t.category, t.difficulty,
              a.score, a.total_questions, a.percentage, a.submitted_at
       FROM assessments a
       JOIN topics t ON t.id = a.topic_id
       WHERE a.id = ? AND a.user_id = ?`,
      [id, req.user.id]
    );

    if (!assessments.length) {
      return res.status(404).json({ message: 'Assessment record not found.' });
    }

    const [answers] = await pool.execute(
      `SELECT aa.question_id, aa.selected_option, aa.is_correct,
              q.question_text, q.option_a, q.option_b, q.option_c, q.option_d,
              q.correct_option, q.explanation
       FROM assessment_answers aa
       JOIN questions q ON q.id = aa.question_id
       WHERE aa.assessment_id = ?
       ORDER BY aa.id ASC`,
      [id]
    );

    res.json({ assessment: assessments[0], answers });
  } catch (e) {
    next(e);
  }
});

export default router;