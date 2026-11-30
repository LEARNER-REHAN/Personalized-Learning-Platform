import { Router } from 'express';
import { pool } from '../config/db.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

// GET all topics
router.get('/', async (_req, res, next) => {
  try {
    const [topics] = await pool.query(
      `SELECT t.id, t.title, t.description, t.category, t.difficulty, t.estimated_minutes,
              COUNT(DISTINCT q.id) AS question_count
       FROM topics t
       LEFT JOIN questions q ON q.topic_id = t.id
       GROUP BY t.id
       ORDER BY t.category, t.title`
    );
    res.json({ topics });
  } catch (e) {
    next(e);
  }
});

// GET current user's progress & competency summary from assessments
router.get('/me/progress', requireAuth, async (req, res, next) => {
  try {
    const [progress] = await pool.execute(
      `SELECT t.id AS topic_id, t.title, t.category, t.difficulty, t.estimated_minutes,
              MAX(a.percentage) AS best_percentage,
              COUNT(a.id) AS attempts,
              MAX(a.submitted_at) AS last_attempt,
              (SELECT COUNT(*) FROM user_topics ut WHERE ut.user_id = ? AND ut.topic_id = t.id) > 0 AS is_selected
       FROM topics t
       LEFT JOIN assessments a ON a.topic_id = t.id AND a.user_id = ?
       GROUP BY t.id, t.title, t.category, t.difficulty, t.estimated_minutes
       ORDER BY t.id`,
      [req.user.id, req.user.id]
    );

    const attempted = progress.filter((p) => Number(p.attempts) > 0);
    const avg = attempted.length
      ? attempted.reduce((s, p) => s + Number(p.best_percentage || 0), 0) / attempted.length
      : 0;

    res.json({
      progress,
      summary: {
        total_topics: progress.length,
        attempted: attempted.length,
        average_best_percentage: Math.round(avg * 100) / 100,
      },
    });
  } catch (e) {
    next(e);
  }
});

// GET selected topics for current user
router.get('/me/selected', requireAuth, async (req, res, next) => {
  try {
    const [rows] = await pool.execute(
      'SELECT topic_id FROM user_topics WHERE user_id = ? ORDER BY selected_at ASC',
      [req.user.id]
    );
    res.json({ selectedTopicIds: rows.map((r) => Number(r.topic_id)) });
  } catch (e) {
    next(e);
  }
});

// TOGGLE selected topic for current user
router.post('/me/toggle', requireAuth, async (req, res, next) => {
  try {
    const topicId = Number(req.body.topicId ?? req.body.topic_id);
    if (!Number.isInteger(topicId) || topicId < 1) {
      return res.status(400).json({ message: 'Valid topicId is required.' });
    }

    const [existing] = await pool.execute(
      'SELECT id FROM user_topics WHERE user_id = ? AND topic_id = ?',
      [req.user.id, topicId]
    );

    if (existing.length > 0) {
      await pool.execute('DELETE FROM user_topics WHERE user_id = ? AND topic_id = ?', [
        req.user.id,
        topicId,
      ]);
    } else {
      await pool.execute('INSERT INTO user_topics (user_id, topic_id) VALUES (?, ?)', [
        req.user.id,
        topicId,
      ]);
    }

    const [rows] = await pool.execute(
      'SELECT topic_id FROM user_topics WHERE user_id = ? ORDER BY selected_at ASC',
      [req.user.id]
    );
    res.json({ selectedTopicIds: rows.map((r) => Number(r.topic_id)) });
  } catch (e) {
    next(e);
  }
});

// SYNC multiple selected topics for current user
router.put('/me/selected', requireAuth, async (req, res, next) => {
  const c = await pool.getConnection();
  try {
    const rawIds = Array.isArray(req.body.topicIds) ? req.body.topicIds : [];
    const topicIds = rawIds.map(Number).filter((id) => Number.isInteger(id) && id > 0);

    await c.beginTransaction();
    await c.execute('DELETE FROM user_topics WHERE user_id = ?', [req.user.id]);
    for (const tid of topicIds) {
      await c.execute(
        'INSERT IGNORE INTO user_topics (user_id, topic_id) VALUES (?, ?)',
        [req.user.id, tid]
      );
    }
    await c.commit();

    res.json({ selectedTopicIds: topicIds });
  } catch (e) {
    await c.rollback().catch(() => {});
    next(e);
  } finally {
    c.release();
  }
});

// GET questions for a topic
router.get('/:id/questions', requireAuth, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) {
      return res.status(400).json({ message: 'Invalid topic ID.' });
    }

    const [topic] = await pool.execute('SELECT id, title, category, difficulty FROM topics WHERE id = ?', [id]);
    if (!topic.length) {
      return res.status(404).json({ message: 'Topic not found.' });
    }

    const [rows] = await pool.execute(
      'SELECT id, question_text, option_a, option_b, option_c, option_d FROM questions WHERE topic_id = ? ORDER BY id',
      [id]
    );

    res.json({
      topic: topic[0],
      questions: rows.map((q) => ({
        id: q.id,
        question: q.question_text,
        options: [q.option_a, q.option_b, q.option_c, q.option_d],
        optionsMap: { A: q.option_a, B: q.option_b, C: q.option_c, D: q.option_d },
      })),
    });
  } catch (e) {
    next(e);
  }
});

// SUBMIT answers and evaluate assessment, saving results to MySQL
router.post('/:id/submit', requireAuth, async (req, res, next) => {
  const c = await pool.getConnection();
  try {
    const topicId = Number(req.params.id);
    const answers = req.body.answers;

    if (!Number.isInteger(topicId) || topicId < 1 || !Array.isArray(answers) || !answers.length) {
      return res.status(400).json({
        message: 'A valid topic ID and non-empty answers array are required.',
      });
    }

    const [questions] = await c.execute(
      'SELECT id, question_text, option_a, option_b, option_c, option_d, correct_option, explanation FROM questions WHERE topic_id = ? ORDER BY id',
      [topicId]
    );

    if (!questions.length) {
      return res.status(404).json({ message: 'No questions are available for this topic.' });
    }

    // Map answers: handles both index (0,1,2,3) or letter ('A','B','C','D')
    const answerMap = new Map();
    for (const a of answers) {
      const qid = Number(a.question_id ?? a.questionId ?? a.id);
      let sel = a.selected_option ?? a.selectedOption ?? a.selected;
      if (typeof sel === 'number') {
        sel = ['A', 'B', 'C', 'D'][sel];
      } else if (typeof sel === 'string') {
        sel = sel.trim().toUpperCase();
      }
      answerMap.set(qid, sel || null);
    }

    let score = 0;
    const evaluated = questions.map((q) => {
      const selected = answerMap.get(Number(q.id)) || null;
      const isCorrect = selected === q.correct_option;
      if (isCorrect) score++;

      return {
        question_id: q.id,
        question: q.question_text,
        selected_option: ['A', 'B', 'C', 'D'].includes(selected) ? selected : null,
        is_correct: isCorrect,
        correct_option: q.correct_option,
        explanation: q.explanation,
      };
    });

    const percentage = Math.round((score / questions.length) * 10000) / 100;

    await c.beginTransaction();

    const [r] = await c.execute(
      'INSERT INTO assessments(user_id, topic_id, score, total_questions, percentage) VALUES(?, ?, ?, ?, ?)',
      [req.user.id, topicId, score, questions.length, percentage]
    );

    for (const a of evaluated) {
      await c.execute(
        'INSERT INTO assessment_answers(assessment_id, question_id, selected_option, is_correct) VALUES(?, ?, ?, ?)',
        [r.insertId, a.question_id, a.selected_option, a.is_correct]
      );
    }

    // Automatically ensure the topic is marked selected for the user upon completing assessment
    await c.execute(
      'INSERT IGNORE INTO user_topics (user_id, topic_id) VALUES (?, ?)',
      [req.user.id, topicId]
    );

    await c.commit();

    res.json({
      assessment_id: r.insertId,
      score,
      total_questions: questions.length,
      percentage,
      answers: evaluated,
      submitted_at: new Date().toISOString(),
    });
  } catch (e) {
    await c.rollback().catch(() => {});
    next(e);
  } finally {
    c.release();
  }
});

// CREATE a topic (faculty/admin)
router.post('/', requireAuth, requireRole('faculty', 'admin'), async (req, res, next) => {
  try {
    const { title, description = '', category = 'General', difficulty = 'Beginner', estimated_minutes = 30 } = req.body;
    if (!String(title || '').trim()) {
      return res.status(400).json({ message: 'Topic title is required.' });
    }

    const [r] = await pool.execute(
      'INSERT INTO topics(title, description, category, difficulty, estimated_minutes) VALUES(?, ?, ?, ?, ?)',
      [String(title).trim(), description, category, difficulty, Math.max(1, Number(estimated_minutes) || 30)]
    );

    res.status(201).json({ id: r.insertId, title: String(title).trim() });
  } catch (e) {
    next(e);
  }
});

export default router;