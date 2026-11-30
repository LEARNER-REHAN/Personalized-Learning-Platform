import dotenv from 'dotenv';
dotenv.config();
import { pool } from '../config/db.js';

const topics = [
  {
    title: 'HTML & CSS Fundamentals',
    category: 'Web Development',
    difficulty: 'Beginner',
    minutes: 30,
    description: 'Build a foundation in semantic HTML, CSS selectors, layout, and responsive design.',
    qs: [
      ['What does HTML primarily define?', 'Page structure and content', 'Database queries', 'Server hardware', 'Network routing', 'A'],
      ['Which CSS property changes text color?', 'font-style', 'color', 'background-image', 'display', 'B'],
      ['Which HTML element creates a hyperlink?', '<link>', '<href>', '<a>', '<url>', 'C'],
      ['Which CSS layout system is one-dimensional?', 'Flexbox', 'Grid', 'Table only', 'Float only', 'A'],
      ['What does responsive design aim to do?', 'Increase file size', 'Work across different screen sizes', 'Disable mobile browsers', 'Replace HTML', 'B']
    ],
    materials: [
      { title: 'MDN Web Docs: HTML Basics', description: 'Comprehensive starter guide to HTML elements and structure.', resource_url: 'https://developer.mozilla.org/en-US/docs/Learn/Getting_started_with_the_web/HTML_basics', material_type: 'article' },
      { title: 'A Complete Guide to Flexbox', description: 'Visual explanation of Flexbox properties for container and items.', resource_url: 'https://css-tricks.com/snippets/css/a-guide-to-flexbox/', material_type: 'article' }
    ]
  },
  {
    title: 'JavaScript Basics',
    category: 'Programming',
    difficulty: 'Beginner',
    minutes: 35,
    description: 'Practice variables, types, functions, arrays, and modern JavaScript syntax.',
    qs: [
      ['Which keyword declares a block-scoped variable that can be reassigned?', 'const', 'let', 'static', 'define', 'B'],
      ['What does === check?', 'Value only after coercion', 'Assignment', 'Strict equality of value and type', 'Whether a variable exists globally', 'C'],
      ['Which method adds an item to the end of an array?', 'push()', 'pop()', 'shift()', 'slice()', 'A'],
      ['Which symbol starts a single-line comment in JavaScript?', '<!--', '#', '//', '**', 'C'],
      ['What does a function return if no return statement is used?', 'null', 'false', '0', 'undefined', 'D']
    ],
    materials: [
      { title: 'The Modern JavaScript Tutorial', description: 'From fundamentals to advanced topics with interactive examples.', resource_url: 'https://javascript.info/', material_type: 'article' }
    ]
  },
  {
    title: 'Database & SQL',
    category: 'Database',
    difficulty: 'Beginner',
    minutes: 30,
    description: 'Understand relational tables, primary keys, SELECT queries, and filtering.',
    qs: [
      ['Which SQL command retrieves rows?', 'GET', 'SELECT', 'FETCH TABLE', 'OPEN', 'B'],
      ['What uniquely identifies each row in a table?', 'Foreign key', 'Index only', 'Primary key', 'View', 'C'],
      ['Which clause filters rows before grouping?', 'ORDER BY', 'HAVING', 'WHERE', 'LIMIT', 'C'],
      ['Which command adds a new row?', 'INSERT INTO', 'ALTER ROW', 'UPDATE TABLE', 'CREATE ROW', 'A'],
      ['What is a foreign key used for?', 'Styling a table', 'Linking related tables', 'Encrypting a password', 'Sorting text', 'B']
    ],
    materials: [
      { title: 'SQL Tutorial & Reference', description: 'Interactive queries, table relations, and constraints.', resource_url: 'https://www.w3schools.com/sql/', material_type: 'article' }
    ]
  },
  {
    title: 'Node.js & Express',
    category: 'Backend Development',
    difficulty: 'Intermediate',
    minutes: 40,
    description: 'Learn server-side JavaScript, HTTP routes, middleware, and JSON APIs.',
    qs: [
      ['What is Node.js?', 'A JavaScript runtime', 'A SQL database', 'A CSS framework', 'A browser', 'A'],
      ['What is Express commonly used for?', 'Image editing', 'Building web servers and APIs', 'Writing SQL only', 'Compiling CSS', 'B'],
      ['Which HTTP method is commonly used to create a resource?', 'GET', 'DELETE', 'POST', 'HEAD', 'C'],
      ['What is middleware in Express?', 'A function in the request-response pipeline', 'A database table', 'A browser extension', 'A CSS selector', 'A'],
      ['What does JSON stand for?', 'Java Source Object Network', 'JavaScript Object Notation', 'Joined Server Output Name', 'None of these', 'B']
    ],
    materials: [
      { title: 'Express Routing Guide', description: 'Official guide to express routes and parameters.', resource_url: 'https://expressjs.com/en/guide/routing.html', material_type: 'article' }
    ]
  },
  {
    title: 'Python Programming',
    category: 'Programming',
    difficulty: 'Beginner',
    minutes: 40,
    description: 'Build a foundation in Python syntax, conditions, loops, and functions.',
    qs: [
      ['Which keyword defines a function in Python?', 'def', 'func', 'function', 'lambda', 'A'],
      ['Which data structure is ordered and mutable?', 'tuple', 'list', 'set', 'int', 'B'],
      ['Which symbol begins a comment in Python?', '//', '/*', '#', '--', 'C'],
      ['What is the output of bool([])?', 'True', 'False', 'Error', 'None', 'B'],
      ['Which statement handles exceptions in Python?', 'try/except', 'catch/finally', 'error/handle', 'check/throw', 'A']
    ],
    materials: [
      { title: 'Official Python Tutorial', description: 'Hands-on guide to Python language features and data structures.', resource_url: 'https://docs.python.org/3/tutorial/', material_type: 'article' }
    ]
  },
  {
    title: 'React Fundamentals',
    category: 'Frontend Development',
    difficulty: 'Intermediate',
    minutes: 45,
    description: 'Learn components, props, state, events, and React hooks.',
    qs: [
      ['What does JSX allow you to do?', 'Write HTML-like tags inside JavaScript', 'Connect directly to MySQL', 'Compile C++ code', 'Style tables without CSS', 'A'],
      ['How do you pass data from parent to child component?', 'Through props', 'Through global variables only', 'Using CSS classes', 'Using SQL queries', 'A'],
      ['Which hook is used to maintain local state in a component?', 'useState', 'useData', 'useAction', 'useFetch', 'A'],
      ['Which hook is commonly used for side effects?', 'useStyle', 'useEffect', 'useColor', 'usePage', 'B'],
      ['What must a React component return?', 'A JSX element or null', 'A string only', 'A MySQL table', 'An HTTP response', 'A']
    ],
    materials: [
      { title: 'React Documentation - Quick Start', description: 'Learn React concepts with modern hooks and JSX.', resource_url: 'https://react.dev/learn', material_type: 'article' }
    ]
  }
];

try {
  for (const t of topics) {
    const [found] = await pool.execute('SELECT id FROM topics WHERE title=?', [t.title]);
    let id = found[0]?.id;
    if (!id) {
      const [r] = await pool.execute(
        'INSERT INTO topics(title,description,category,difficulty,estimated_minutes) VALUES(?,?,?,?,?)',
        [t.title, t.description, t.category, t.difficulty, t.minutes]
      );
      id = r.insertId;
    }
    const [cnt] = await pool.execute('SELECT COUNT(*) total FROM questions WHERE topic_id=?', [id]);
    if (Number(cnt[0].total) === 0) {
      for (const q of t.qs) {
        await pool.execute(
          'INSERT INTO questions(topic_id,question_text,option_a,option_b,option_c,option_d,correct_option) VALUES(?,?,?,?,?,?,?)',
          [id, ...q]
        );
      }
    }
    if (t.materials?.length) {
      const [matCnt] = await pool.execute('SELECT COUNT(*) total FROM materials WHERE topic_id=?', [id]);
      if (Number(matCnt[0].total) === 0) {
        for (const m of t.materials) {
          await pool.execute(
            'INSERT INTO materials(topic_id,title,description,resource_url,material_type) VALUES(?,?,?,?,?)',
            [id, m.title, m.description, m.resource_url, m.material_type]
          );
        }
      }
    }
  }
  console.log('Seed completed. Topics, questions, and materials are up to date.');
} catch (e) {
  console.error(`Seed failed: ${e.code || e.message}`);
  process.exitCode = 1;
} finally {
  await pool.end();
}