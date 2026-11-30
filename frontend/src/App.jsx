import { useEffect, useState, useRef } from "react";
import "./styles.css";
import {
  getToken,
  getSavedUser,
  clearSession,
  loginUser,
  registerUser,
  getCurrentUser,
  getTopics,
  getUserProgress,
  getSelectedTopics,
  toggleTopicSelection,
  getTopicQuestions,
  submitAssessment,
  getAssessmentHistory,
  getAssessmentDetails,
  getMaterials,
} from "./api.js";
import { getLearningData, saveLearningData } from "./storage.js";

const TOPIC_ICONS = {
  "HTML & CSS Fundamentals": "🌐",
  "JavaScript Basics": "⚡",
  "Database & SQL": "🗄️",
  "Node.js & Express": "🛠️",
  "Python Programming": "🐍",
  "React Fundamentals": "⚛️",
};

const DEFAULT_TOPICS = [
  {
    id: 1,
    title: "HTML & CSS Fundamentals",
    category: "Web Development",
    difficulty: "Beginner",
    estimated_minutes: 30,
    icon: "🌐",
    description: "Build a foundation in semantic HTML, CSS selectors, layout, and responsive design.",
    skills: ["HTML structure", "CSS selectors", "Flexbox", "Responsive design"],
  },
  {
    id: 2,
    title: "JavaScript Basics",
    category: "Programming",
    difficulty: "Beginner",
    estimated_minutes: 35,
    icon: "⚡",
    description: "Practice variables, data types, functions, arrays, and modern JavaScript syntax.",
    skills: ["Variables", "Data types", "Functions", "Arrays"],
  },
  {
    id: 3,
    title: "Database & SQL",
    category: "Database",
    difficulty: "Beginner",
    estimated_minutes: 30,
    icon: "🗄️",
    description: "Understand relational tables, primary keys, relationships, and SQL queries.",
    skills: ["Tables", "Primary keys", "SELECT queries", "JOIN queries"],
  },
  {
    id: 4,
    title: "Node.js & Express",
    category: "Backend Development",
    difficulty: "Intermediate",
    estimated_minutes: 40,
    icon: "🛠️",
    description: "Learn server-side JavaScript, HTTP routes, middleware, and RESTful APIs.",
    skills: ["Node.js", "Express routes", "Middleware", "REST APIs"],
  },
  {
    id: 5,
    title: "Python Programming",
    category: "Programming",
    difficulty: "Beginner",
    estimated_minutes: 40,
    icon: "🐍",
    description: "Build a solid foundation in Python syntax, conditions, loops, and functions.",
    skills: ["Syntax", "Conditions", "Loops", "Functions"],
  },
  {
    id: 6,
    title: "React Fundamentals",
    category: "Frontend Development",
    difficulty: "Intermediate",
    estimated_minutes: 45,
    icon: "⚛️",
    description: "Master modern UI development with components, props, state, and React hooks.",
    skills: ["Components", "Props", "State", "Hooks"],
  },
];

function App() {
  const [page, setPage] = useState("landing");
  const [user, setUser] = useState(() => getSavedUser());
  const [authMode, setAuthMode] = useState("login");
  const [authForm, setAuthForm] = useState({ name: "", email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const [topics, setTopics] = useState(DEFAULT_TOPICS);
  const [selectedTopics, setSelectedTopics] = useState([]);
  const [results, setResults] = useState({});
  const [assessmentHistory, setAssessmentHistory] = useState([]);
  const [materials, setMaterials] = useState([]);

  // Study Room state (saved separately for each signed-in user).
  const [studyRoomTopic, setStudyRoomTopic] = useState(null);
  const [studyNotes, setStudyNotes] = useState({});
  const [studyChecklist, setStudyChecklist] = useState({});
  const [studyDataLoaded, setStudyDataLoaded] = useState(false);

  // Assessment Quiz State
  const [activeTopic, setActiveTopic] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [questionIndex, setQuestionIndex] = useState(0);
  const [submittingAssessment, setSubmittingAssessment] = useState(false);
  const [quizSeconds, setQuizSeconds] = useState(0);
  const timerRef = useRef(null);

  // Review Modal State
  const [reviewModal, setReviewModal] = useState(null);
  const [reviewLoading, setReviewLoading] = useState(false);

  // Filters & Search
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [difficultyFilter, setDifficultyFilter] = useState("All");

  // Theme (Dark / Light)
  const [theme, setTheme] = useState(() => localStorage.getItem("learnpath_theme") || "light");

  // Toasts
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("learnpath_theme", theme);
  }, [theme]);

  const studyStorageUserId = user
    ? String(user.id ?? user.user_id ?? user.userId ?? user.email ?? "guest")
    : null;

  useEffect(() => {
    setStudyDataLoaded(false);
    if (!studyStorageUserId) {
      setStudyNotes({});
      setStudyChecklist({});
      setStudyDataLoaded(true);
      return;
    }

    try {
      const saved = getLearningData(studyStorageUserId);
      setStudyNotes(saved.studyNotes || {});
      setStudyChecklist(saved.studyChecklist || {});
    } catch (storageError) {
      console.error("Could not load Study Room data:", storageError);
      setStudyNotes({});
      setStudyChecklist({});
    } finally {
      setStudyDataLoaded(true);
    }
  }, [studyStorageUserId]);

  useEffect(() => {
    if (!studyStorageUserId || !studyDataLoaded) return;

    try {
      const saved = getLearningData(studyStorageUserId);
      saveLearningData(studyStorageUserId, {
        ...saved,
        studyNotes,
        studyChecklist,
      });
    } catch (storageError) {
      console.error("Could not save Study Room data:", storageError);
    }
  }, [studyStorageUserId, studyDataLoaded, studyNotes, studyChecklist]);

  function toggleTheme() {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  }

  function addToast(message, type = "success") {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  }

  // Quiz Timer
  useEffect(() => {
    if (page === "assessment" && questions.length > 0) {
      setQuizSeconds(0);
      timerRef.current = setInterval(() => {
        setQuizSeconds((s) => s + 1);
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [page, questions.length]);

  function formatTime(totalSec) {
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  }

  // Initial Load
  useEffect(() => {
    loadTopics();
    loadMaterials();
    if (getToken()) {
      verifyUserAndLoadData();
    }
  }, []);

  async function loadTopics() {
    try {
      const data = await getTopics();
      if (Array.isArray(data) && data.length) {
        const enriched = data.map((t) => ({
          ...t,
          id: Number(t.id),
          icon: TOPIC_ICONS[t.title] || "📚",
          skills: [t.category, t.difficulty, `${t.estimated_minutes} min`],
        }));
        setTopics(enriched);
      }
    } catch {
      // Use fallback gracefully
    }
  }

  async function loadMaterials() {
    try {
      const data = await getMaterials();
      setMaterials(data || []);
    } catch {
      // Graceful fallback
    }
  }

  async function verifyUserAndLoadData() {
    try {
      const me = await getCurrentUser();
      if (me) {
        setUser(me);
        await refreshUserData();
      }
    } catch {
      clearSession();
      setUser(null);
    }
  }

  async function refreshUserData() {
    try {
      const [progressData, selectedIds, history] = await Promise.all([
        getUserProgress().catch(() => ({ progress: [] })),
        getSelectedTopics().catch(() => []),
        getAssessmentHistory().catch(() => []),
      ]);

      if (Array.isArray(selectedIds)) {
        setSelectedTopics(selectedIds.map(Number));
      }

      if (Array.isArray(history)) {
        setAssessmentHistory(history);
      }

      if (progressData?.progress) {
        const resultsMap = {};
        for (const item of progressData.progress) {
          const tid = Number(item.topic_id);
          const attempts = Number(item.attempts || 0);
          if (attempts > 0) {
            resultsMap[tid] = {
              completed: true,
              score: Math.round(Number(item.best_percentage || 0)),
              attempts,
              lastAttempt: item.last_attempt,
              skillResults: [],
            };
          }
        }
        setResults((prev) => ({ ...prev, ...resultsMap }));
      }
    } catch {
      // Graceful fallback
    }
  }

  // Authentication Handlers
  async function handleAuthSubmit(e) {
    e.preventDefault();
    setError("");
    setSuccessMsg("");

    if (!authForm.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(authForm.email)) {
      setError("Please provide a valid email address.");
      return;
    }

    if (!authForm.password || authForm.password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    if (authMode === "register" && (!authForm.name || authForm.name.trim().length < 2)) {
      setError("Please enter your full name.");
      return;
    }

    setAuthLoading(true);
    try {
      if (authMode === "login") {
        const res = await loginUser(authForm.email.trim(), authForm.password);
        setUser(res.user);
        setAuthForm({ name: "", email: "", password: "" });
        await refreshUserData();
        addToast(`Welcome back, ${res.user.name}!`);
        setPage("dashboard");
      } else {
        const res = await registerUser(
          authForm.name.trim(),
          authForm.email.trim(),
          authForm.password
        );
        setUser(res.user);
        setAuthForm({ name: "", email: "", password: "" });
        addToast("Account created successfully! Welcome to LearnPath.");
        await refreshUserData();
        setPage("explore");
      }
    } catch (err) {
      setError(err.message || "Authentication failed. Please check your credentials.");
    } finally {
      setAuthLoading(false);
    }
  }

  function handleDemoPrefill() {
    setAuthForm({
      name: "Demo Student",
      email: "rehan.student@example.com",
      password: "Password123!",
    });
    setAuthMode("login");
    setError("");
  }

  function logout() {
    clearSession();
    setUser(null);
    setSelectedTopics([]);
    setResults({});
    setAssessmentHistory([]);
    addToast("You have been signed out.", "info");
    setPage("landing");
  }

  // Study Room handlers
  function openStudyRoom(topic) {
    setStudyRoomTopic(topic);
    setError("");
    setPage("study-room");
  }

  function updateStudyNotes(topicId, value) {
    setStudyNotes((previous) => ({
      ...previous,
      [topicId]: value,
    }));
  }

  function toggleStudyTask(topicId, taskIndex) {
    setStudyChecklist((previous) => ({
      ...previous,
      [topicId]: {
        ...(previous[topicId] || {}),
        [taskIndex]: !(previous[topicId] || {})[taskIndex],
      },
    }));
  }

  // Topic Selection
  async function toggleTopic(id) {
    const numId = Number(id);
    if (!user) {
      setAuthMode("register");
      setPage("welcome");
      return;
    }

    const wasSelected = selectedTopics.includes(numId);
    setSelectedTopics((prev) =>
      wasSelected ? prev.filter((t) => t !== numId) : [...prev, numId]
    );

    try {
      const updated = await toggleTopicSelection(numId);
      if (Array.isArray(updated)) {
        setSelectedTopics(updated.map(Number));
      }
      addToast(
        wasSelected ? "Topic removed from your curriculum." : "Topic enrolled in your learning plan!"
      );
    } catch {
      // Revert if error
      setSelectedTopics((prev) =>
        wasSelected ? [...prev, numId] : prev.filter((t) => t !== numId)
      );
    }
  }

  // Assessment Handling
  async function beginAssessment(topic) {
    if (!user) {
      setAuthMode("login");
      setPage("welcome");
      return;
    }

    setActiveTopic(topic);
    setAnswers({});
    setQuestionIndex(0);
    setError("");

    try {
      const data = await getTopicQuestions(topic.id);
      if (data?.questions?.length) {
        setQuestions(data.questions);
        setPage("assessment");
      } else {
        setError("Questions for this topic are being updated. Please try another subject.");
      }
    } catch (err) {
      setError(err.message || "Unable to start assessment. Please check your connection.");
    }
  }

  async function submitAnswer() {
    if (answers[questionIndex] === undefined) {
      setError("Please select an answer option before moving to the next question.");
      return;
    }
    setError("");

    if (questionIndex < questions.length - 1) {
      setQuestionIndex((prev) => prev + 1);
      return;
    }

    const payloadAnswers = questions.map((q, idx) => {
      const chosenIndex = answers[idx];
      const chosenLetter = ["A", "B", "C", "D"][chosenIndex] || "A";
      return {
        question_id: q.id,
        selected_option: chosenLetter,
      };
    });

    setSubmittingAssessment(true);
    try {
      const data = await submitAssessment(activeTopic.id, payloadAnswers);

      const skillResults = (data.answers || []).map((ans) => ({
        skill: ans.question || `Question #${ans.question_id}`,
        correct: Boolean(ans.is_correct),
        explanation: ans.explanation,
        selectedOption: ans.selected_option,
        correctOption: ans.correct_option,
      }));

      const topicIdNum = Number(activeTopic.id);
      setResults((prev) => ({
        ...prev,
        [topicIdNum]: {
          completed: true,
          score: Math.round(data.percentage),
          correct: data.score,
          total: data.total_questions,
          skillResults,
          completedAt: data.submitted_at || new Date().toISOString(),
        },
      }));

      if (!selectedTopics.includes(topicIdNum)) {
        setSelectedTopics((prev) => [...prev, topicIdNum]);
      }

      await refreshUserData();
      addToast(`Assessment completed! Score: ${Math.round(data.percentage)}%`);
      setPage("results");
    } catch (err) {
      setError(err.message || "Failed to submit assessment. Please try again.");
    } finally {
      setSubmittingAssessment(false);
    }
  }

  // Open past assessment review modal
  async function openReviewModal(assessmentId) {
    setReviewLoading(true);
    setReviewModal({ id: assessmentId, loading: true });
    try {
      const data = await getAssessmentDetails(assessmentId);
      setReviewModal(data);
    } catch (err) {
      addToast(err.message || "Failed to load attempt details.", "error");
      setReviewModal(null);
    } finally {
      setReviewLoading(false);
    }
  }

  // Computed Values
  const categories = ["All", ...new Set(topics.map((t) => t.category))];
  const difficulties = ["All", "Beginner", "Intermediate", "Advanced"];

  const visibleTopics = topics.filter((t) => {
    const matchesSearch =
      t.title.toLowerCase().includes(search.toLowerCase()) ||
      t.description.toLowerCase().includes(search.toLowerCase()) ||
      t.category.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = category === "All" || t.category === category;
    const matchesDifficulty =
      difficultyFilter === "All" || t.difficulty === difficultyFilter;
    return matchesSearch && matchesCategory && matchesDifficulty;
  });

  const completedCount = Object.keys(results).filter(
    (id) => results[id]?.completed
  ).length;

  const averageScore =
    completedCount > 0
      ? Math.round(
          Object.values(results)
            .filter((r) => r.completed)
            .reduce((sum, r) => sum + r.score, 0) / completedCount
        )
      : 0;

  const selectedCount = selectedTopics.length;

  function makeLearningPath() {
    return selectedTopics
      .map((id) => topics.find((t) => t.id === Number(id)))
      .filter(Boolean)
      .sort((a, b) => {
        const scoreA = results[a.id]?.score ?? -1;
        const scoreB = results[b.id]?.score ?? -1;
        return scoreA - scoreB;
      });
  }

  function startApp(mode = "register") {
    if (user) {
      setPage("dashboard");
    } else {
      setAuthMode(mode);
      setError("");
      setPage("welcome");
    }
  }

  // Component: Sidebar Link
  function SidebarLink({ target, icon, children }) {
    return (
      <button
        className={`nav-link ${page === target ? "active" : ""}`}
        onClick={() => setPage(target)}
      >
        <span>{icon}</span>
        {children}
      </button>
    );
  }

  // Component: Header
  function Header() {
    return (
      <header className="topbar">
        <button className="mobile-brand" onClick={() => setPage("dashboard")}>
          ✦ LearnPath
        </button>

        <div className="breadcrumb">
          Workspace <span>›</span>{" "}
          <strong>{page.charAt(0).toUpperCase() + page.slice(1)}</strong>
        </div>

        <div className="top-actions">
          <input
            aria-label="Search learning topics"
            placeholder="Search topics, skills..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              if (page !== "explore") setPage("explore");
            }}
          />

          <button
            className="theme-toggle-btn"
            onClick={toggleTheme}
            title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
            aria-label="Toggle theme"
          >
            {theme === "dark" ? "☀️" : "🌙"}
          </button>

          {user && (
            <div className="user-pill" title={`Signed in as ${user.email}`}>
              <span className="avatar">{user.name.charAt(0).toUpperCase()}</span>
              <span>{user.name}</span>
            </div>
          )}
        </div>
      </header>
    );
  }

  // Component: Topic Card
  function TopicCard({ topic, selectable = false }) {
    const isSelected = selectedTopics.includes(Number(topic.id));
    const result = results[Number(topic.id)];

    return (
      <article className="topic-card">
        <div className={`topic-cover cover-${topic.id}`}>
          <span className="topic-icon">{topic.icon}</span>
          <span className="category-label">{topic.category}</span>
        </div>

        <div className="topic-content">
          <div className="topic-meta">
            <span>{topic.difficulty || "Beginner"}</span>
            <span>◷ {topic.estimated_minutes || 30} min</span>
          </div>

          <h3>{topic.title}</h3>
          <p>{topic.description}</p>

          {selectable ? (
            <button
              className={`select-topic ${isSelected ? "selected" : ""}`}
              onClick={() => toggleTopic(topic.id)}
            >
              {isSelected ? "✓ Enrolled" : "+ Enroll in topic"}
            </button>
          ) : (
            <>
              <div className="topic-status">
                <span className="status-dot" />
                {result?.completed
                  ? `Best Score: ${result.score}%`
                  : "Ready for Assessment"}
              </div>

              <button
                className="topic-action"
                onClick={() => openStudyRoom(topic)}
              >
                Open Study Room <span>↗</span>
              </button>
              <button
                className="outline-button"
                style={{ width: "100%", marginTop: "9px" }}
                onClick={() => beginAssessment(topic)}
              >
                {result?.completed ? "Retake Assessment" : "Start Assessment"}
                <span> →</span>
              </button>
            </>
          )}
        </div>
      </article>
    );
  }

  // Component: Sidebar
  function Sidebar() {
    return (
      <aside className="sidebar">
        <button className="brand" onClick={() => setPage("landing")}>
          <span className="brand-mark">✦</span>
          <span>
            LearnPath
            <small>COMPETENCY PLATFORM</small>
          </span>
        </button>

        <div className="sidebar-label">LEARNING WORKSPACE</div>

        <nav className="navigation">
          <SidebarLink target="dashboard" icon="▦">
            Overview
          </SidebarLink>
          <SidebarLink target="explore" icon="▣">
            Explore Topics
          </SidebarLink>
          <SidebarLink target="my-learning" icon="◎">
            My Learning
          </SidebarLink>
          <SidebarLink target="study-room" icon="✎">
            Study Room
          </SidebarLink>
          <SidebarLink target="skill-gap" icon="↗">
            Skill Gap Matrix
          </SidebarLink>
          <SidebarLink target="learning-path" icon="⌁">
            Learning Path
          </SidebarLink>
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-promo">
            <span className="promo-icon">✧</span>
            <h3>Continuous Growth</h3>
            <p>
              Your competency scores and learning roadmap are synced to your student profile.
            </p>
            <button onClick={() => setPage("learning-path")}>
              View Recommended Path →
            </button>
          </div>

          {user && (
            <button className="logout-button" onClick={logout} title="Sign out of account">
              <span className="avatar">{user.name.charAt(0).toUpperCase()}</span>
              <span>
                {user.name}
                <small>Sign Out</small>
              </span>
              <span className="logout-icon">↪</span>
            </button>
          )}
        </div>
      </aside>
    );
  }

  // Component: Dashboard
  function Dashboard() {
    const nextTopics = makeLearningPath().slice(0, 3);

    return (
      <>
        <section className="welcome-row">
          <div>
            <span className="eyebrow">STUDENT WORKSPACE</span>
            <h1>
              Welcome back, {user?.name || "Learner"} <span>✦</span>
            </h1>
            <p>
              Track your competencies, identify focus areas, and master key subjects with confidence.
            </p>
          </div>

          <button className="primary-button" onClick={() => setPage("explore")}>
            Explore Topics <span>→</span>
          </button>
        </section>

        <section className="stats-grid">
          <div className="stat-card">
            <span className="stat-icon purple">▣</span>
            <div>
              <p>Enrolled Topics</p>
              <strong>{selectedCount}</strong>
              <small>Active learning goals</small>
            </div>
          </div>

          <div className="stat-card">
            <span className="stat-icon blue">◎</span>
            <div>
              <p>Topics Assessed</p>
              <strong>{completedCount}</strong>
              <small>Verified competencies</small>
            </div>
          </div>

          <div className="stat-card">
            <span className="stat-icon green">♧</span>
            <div>
              <p>Average Mastery</p>
              <strong>{completedCount ? `${averageScore}%` : "—"}</strong>
              <small>Across completed assessments</small>
            </div>
          </div>

          <div className="stat-card">
            <span className="stat-icon orange">↗</span>
            <div>
              <p>Focus Areas</p>
              <strong>
                {
                  Object.values(results).filter(
                    (result) => result.completed && result.score < 75
                  ).length
                }
              </strong>
              <small>Subjects under 75% score</small>
            </div>
          </div>
        </section>

        <section className="dashboard-columns">
          <div className="panel continue-panel">
            <div className="section-heading">
              <div>
                <h2>Continue Learning</h2>
                <p>Personalized recommendations based on your performance</p>
              </div>
              <button className="text-button" onClick={() => setPage("my-learning")}>
                View All →
              </button>
            </div>

            {nextTopics.length ? (
              nextTopics.map((topic) => (
                <div className="learning-row" key={topic.id}>
                  <span className="learning-icon">{topic.icon}</span>
                  <div className="learning-info">
                    <strong>{topic.title}</strong>
                    <small>
                      {topic.category} · {topic.difficulty || "Beginner"}
                    </small>
                  </div>
                  <button
                    className="round-play"
                    onClick={() => beginAssessment(topic)}
                    aria-label={`Assess ${topic.title}`}
                  >
                    →
                  </button>
                </div>
              ))
            ) : (
              <div className="empty-state">
                <span>✧</span>
                <h3>Choose What You Want to Learn</h3>
                <p>Select subjects to build your personal curriculum.</p>
                <button className="primary-button" onClick={() => setPage("explore")}>
                  Browse Topics →
                </button>
              </div>
            )}
          </div>

          <div className="panel progress-panel">
            <h2>Competency Mastery</h2>
            <p>Overall evaluation across your learning goals</p>

            <div className="progress-circle" style={{ "--progress": `${averageScore}%` }}>
              <div>
                <strong>{completedCount ? `${averageScore}%` : "0%"}</strong>
                <small>overall score</small>
              </div>
            </div>

            <div className="progress-details">
              <div>
                <small>Enrolled Topics</small>
                <strong>{selectedCount}</strong>
              </div>
              <div>
                <small>Assessments Taken</small>
                <strong>{completedCount}</strong>
              </div>
            </div>

            <button className="outline-button" onClick={() => setPage("learning-path")}>
              View Recommended Roadmap →
            </button>
          </div>
        </section>

        {/* Assessment History Section */}
        {assessmentHistory.length > 0 && (
          <section className="history-section">
            <div className="section-heading" style={{ marginBottom: "16px" }}>
              <div>
                <h2>Recent Assessment Submissions</h2>
                <p>Review past exam attempts, scores, and detailed answer explanations</p>
              </div>
            </div>

            <div className="history-table-wrap">
              <table className="history-table">
                <thead>
                  <tr>
                    <th>Date & Time</th>
                    <th>Subject Track</th>
                    <th>Category</th>
                    <th>Score</th>
                    <th>Performance</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {assessmentHistory.slice(0, 6).map((item) => {
                    const pct = Math.round(Number(item.percentage));
                    const badgeClass =
                      pct >= 80 ? "mastery" : pct >= 60 ? "proficient" : "practice";
                    const badgeLabel =
                      pct >= 80 ? "Mastery" : pct >= 60 ? "Proficient" : "Needs Review";

                    return (
                      <tr key={item.id}>
                        <td>
                          {new Date(item.submitted_at).toLocaleDateString(undefined, {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </td>
                        <td>
                          <strong>{item.topic_title}</strong>
                        </td>
                        <td>{item.category}</td>
                        <td>
                          <strong>{pct}%</strong> ({item.score}/{item.total_questions})
                        </td>
                        <td>
                          <span className={`history-score-badge ${badgeClass}`}>
                            {badgeLabel}
                          </span>
                        </td>
                        <td>
                          <button
                            className="outline-button"
                            style={{ padding: "6px 14px", minHeight: "32px", fontSize: "11px" }}
                            onClick={() => openReviewModal(item.id)}
                          >
                            Review Answers
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}

        <section className="section-block">
          <div className="section-heading">
            <div>
              <h2>Recommended Curriculum</h2>
              <p>Explore high-impact topics to expand your technical repertoire.</p>
            </div>
          </div>

          <div className="topic-grid">
            {topics.slice(0, 3).map((topic) => (
              <TopicCard topic={topic} key={topic.id} />
            ))}
          </div>
        </section>
      </>
    );
  }

  // Component: Explore Topics
  function Explore() {
    return (
      <>
        <section className="page-heading">
          <span className="eyebrow">COMPREHENSIVE CATALOGUE</span>
          <h1>What do you want to master next?</h1>
          <p>
            Explore our curated subject library. Enroll in topics to build your personalized
            learning path and benchmark your competencies.
          </p>
        </section>

        <div className="filter-row">
          <div className="category-filters">
            {categories.map((item) => (
              <button
                key={item}
                className={`filter-chip ${category === item ? "active" : ""}`}
                onClick={() => setCategory(item)}
              >
                {item}
              </button>
            ))}
          </div>

          <div className="category-filters">
            {difficulties.map((diff) => (
              <button
                key={diff}
                className={`filter-chip ${difficultyFilter === diff ? "active" : ""}`}
                onClick={() => setDifficultyFilter(diff)}
                style={{ fontSize: "11px" }}
              >
                {diff === "All" ? "All Levels" : diff}
              </button>
            ))}
          </div>

          <span className="result-count">{visibleTopics.length} topics available</span>
        </div>

        <div className="topic-grid">
          {visibleTopics.map((topic) => (
            <TopicCard topic={topic} selectable key={topic.id} />
          ))}
        </div>

        {!visibleTopics.length && (
          <div className="empty-state">
            <h3>No matching topics found</h3>
            <p>Try searching for a different keyword or resetting your filters.</p>
          </div>
        )}

        <div className="sticky-action">
          <span>
            <strong>{selectedCount}</strong> topic{selectedCount === 1 ? "" : "s"} selected for your plan
          </span>
          <button
            className="primary-button"
            onClick={() => setPage("my-learning")}
            disabled={selectedCount === 0}
          >
            Go to My Learning →
          </button>
        </div>
      </>
    );
  }

  // Component: My Learning
  function MyLearning() {
    const selected = topics.filter((t) => selectedTopics.includes(Number(t.id)));

    return (
      <>
        <section className="page-heading">
          <span className="eyebrow">YOUR ACTIVE CURRICULUM</span>
          <h1>My Learning</h1>
          <p>
            Take assessments to benchmark your knowledge, unlock study roadmaps, and track
            your skill advancement.
          </p>
        </section>

        {selected.length ? (
          <div className="topic-grid">
            {selected.map((topic) => (
              <TopicCard topic={topic} key={topic.id} />
            ))}
          </div>
        ) : (
          <div className="empty-state large-empty">
            <span>✧</span>
            <h2>Your Learning Journey Starts Here</h2>
            <p>Enroll in topics from the catalogue to create your custom curriculum.</p>
            <button className="primary-button" onClick={() => setPage("explore")}>
              Browse Topics →
            </button>
          </div>
        )}

        {materials.length > 0 && (
          <section className="materials-section">
            <div className="section-heading">
              <div>
                <h2>Curated References & Guides</h2>
                <p>Official documentation, architecture cheat-sheets, and in-depth articles</p>
              </div>
            </div>
            <div className="materials-grid">
              {materials.map((m) => (
                <div className="panel material-card" key={m.id}>
                  <div>
                    <span className="category-label">{m.topic_title || "General"}</span>
                    <h4>{m.title}</h4>
                    <p>{m.description}</p>
                  </div>
                  {m.resource_url && (
                    <a
                      href={m.resource_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="material-link"
                    >
                      Open Guide <span>↗</span>
                    </a>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}
      </>
    );
  }

  // Component: Personal Study Room
  function StudyRoom() {
    const topic = studyRoomTopic || topics.find((item) =>
      selectedTopics.includes(Number(item.id))
    );

    if (!topic) {
      return (
        <div className="empty-state large-empty">
          <span>✎</span>
          <h2>Select a topic to open your Study Room</h2>
          <p>Enroll in a topic first, then open its Study Room from My Learning.</p>
          <button className="primary-button" onClick={() => setPage("explore")}>
            Explore Topics →
          </button>
        </div>
      );
    }

    const topicId = Number(topic.id);
    const tasks = [
      "Read the topic overview and learning objectives",
      "Study the key concepts and definitions",
      "Write down important examples in your notes",
      "Practise the topic with a small coding exercise",
      "Review the concepts you found difficult",
      "Complete the assessment to check your understanding",
    ];
    const completedTasks = tasks.filter((_, index) =>
      Boolean((studyChecklist[topicId] || {})[index])
    ).length;
    const progress = Math.round((completedTasks / tasks.length) * 100);

    return (
      <section className="study-room-page">
        <div className="page-heading">
          <span className="eyebrow">PERSONAL LEARNING SPACE</span>
          <h1>Study Room</h1>
          <p>Study, take notes, track your preparation, and assess your understanding.</p>
        </div>

        <div className="panel" style={{ padding: "24px", marginBottom: "20px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "14px", flexWrap: "wrap" }}>
            <span className="topic-icon" style={{ fontSize: "34px" }}>{topic.icon || "📚"}</span>
            <div style={{ flex: 1, minWidth: "180px" }}>
              <span className="eyebrow">CURRENT TOPIC</span>
              <h2 style={{ margin: "5px 0" }}>{topic.title}</h2>
              <p style={{ margin: 0, color: "var(--muted)" }}>
                {topic.category} · {topic.difficulty || "Beginner"} · {topic.estimated_minutes || 30} min
              </p>
            </div>
            <button className="outline-button" onClick={() => setPage("my-learning")}>
              ← My Learning
            </button>
          </div>

          <div style={{ marginTop: "22px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: "12px", marginBottom: "8px" }}>
              <strong>Study preparation</strong>
              <strong>{progress}%</strong>
            </div>
            <div className="progress-bar" role="progressbar" aria-valuenow={progress} aria-valuemin="0" aria-valuemax="100">
              <span style={{ width: `${progress}%` }} />
            </div>
            <small style={{ color: "var(--muted)" }}>{completedTasks} of {tasks.length} tasks completed</small>
          </div>
        </div>

        <div className="dashboard-columns" style={{ alignItems: "start" }}>
          <div className="panel" style={{ padding: "24px" }}>
            <div className="section-heading">
              <div>
                <h2>Study Checklist</h2>
                <p>Tick each step as you complete it.</p>
              </div>
            </div>
            <div style={{ display: "grid", gap: "14px", marginTop: "18px" }}>
              {tasks.map((task, index) => {
                const checked = Boolean((studyChecklist[topicId] || {})[index]);
                return (
                  <label key={task} style={{ display: "flex", alignItems: "flex-start", gap: "12px", cursor: "pointer", lineHeight: 1.5 }}>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleStudyTask(topicId, index)}
                      style={{ marginTop: "4px", accentColor: "var(--primary, #7657e8)" }}
                    />
                    <span style={{ textDecoration: checked ? "line-through" : "none", opacity: checked ? 0.65 : 1 }}>
                      {task}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="panel" style={{ padding: "24px" }}>
            <div className="section-heading">
              <div>
                <h2>My Study Notes</h2>
                <p>Your notes are saved automatically in this browser.</p>
              </div>
            </div>
            <textarea
              value={studyNotes[topicId] || ""}
              onChange={(event) => updateStudyNotes(topicId, event.target.value)}
              placeholder={`Write your ${topic.title} notes here...`}
              rows={15}
              style={{ width: "100%", resize: "vertical", marginTop: "16px", padding: "14px", border: "1px solid var(--border, #ddd)", borderRadius: "12px", background: "var(--surface, #fff)", color: "var(--text, inherit)", font: "inherit", lineHeight: 1.6, boxSizing: "border-box" }}
            />
            <small style={{ display: "block", color: "var(--muted)", marginTop: "8px" }}>
              Notes are stored separately for each topic and signed-in account on this device.
            </small>
            <button
              className="primary-button"
              style={{ width: "100%", marginTop: "18px" }}
              onClick={() => beginAssessment(topic)}
            >
              Start Topic Assessment →
            </button>
          </div>
        </div>
      </section>
    );
  }

  // Component: Assessment Quiz Experience
  function Assessment() {
    const question = questions[questionIndex];

    if (!question) {
      return (
        <div className="empty-state large-empty">
          <h2>Preparing your assessment questions...</h2>
          <button className="primary-button" onClick={() => setPage("my-learning")}>
            Return to My Learning
          </button>
        </div>
      );
    }

    return (
      <section className="assessment-wrap">
        <div className="assessment-top">
          <button className="back-button" onClick={() => setPage("my-learning")}>
            ← Back to My Learning
          </button>
          <span className="eyebrow">COMPETENCY BENCHMARK</span>
        </div>

        <div className="assessment-card">
          <div className="assessment-meta-bar">
            <div className="assessment-topic" style={{ margin: 0 }}>
              <span className="topic-icon">{activeTopic.icon}</span>
              <div>
                <h1>{activeTopic.title}</h1>
                <p>Answer all questions to establish your competency rating.</p>
              </div>
            </div>

            <div className="quiz-timer">
              <span>⏱</span>
              <span>Time: {formatTime(quizSeconds)}</span>
            </div>
          </div>

          {/* Question Navigation Pills */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", margin: "16px 0 10px" }}>
            <span style={{ fontSize: "12px", color: "var(--muted)", fontWeight: "600" }}>
              Question {questionIndex + 1} of {questions.length}
            </span>
            <div className="question-nav-pills">
              {questions.map((_, idx) => {
                const isAnswered = answers[idx] !== undefined;
                const isActive = questionIndex === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    className={`q-nav-pill ${isActive ? "active" : ""} ${isAnswered ? "answered" : ""}`}
                    onClick={() => {
                      setQuestionIndex(idx);
                      setError("");
                    }}
                    title={`Jump to Question ${idx + 1}`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="progress-bar">
            <span
              style={{
                width: `${((questionIndex + 1) / questions.length) * 100}%`,
              }}
            />
          </div>

          <h2 className="question-title">{question.question}</h2>

          <div className="answer-options">
            {question.options.map((option, index) => (
              <button
                key={option}
                type="button"
                className={`answer-option ${
                  answers[questionIndex] === index ? "chosen" : ""
                }`}
                onClick={() =>
                  setAnswers((prev) => ({
                    ...prev,
                    [questionIndex]: index,
                  }))
                }
              >
                <span className="option-letter">
                  {String.fromCharCode(65 + index)}
                </span>
                {option}
                <span className="option-check">
                  {answers[questionIndex] === index ? "✓" : ""}
                </span>
              </button>
            ))}
          </div>

          {error && <div className="error-message">{error}</div>}

          <div className="assessment-actions-row">
            <button
              type="button"
              className="outline-button"
              onClick={() => {
                if (questionIndex > 0) setQuestionIndex((i) => i - 1);
              }}
              disabled={questionIndex === 0}
            >
              ← Previous Question
            </button>

            <button
              type="button"
              className="primary-button"
              onClick={submitAnswer}
              disabled={submittingAssessment}
            >
              {submittingAssessment
                ? "Evaluating Assessment..."
                : questionIndex === questions.length - 1
                ? "Complete & Submit Assessment"
                : "Next Question →"}
            </button>
          </div>
        </div>
      </section>
    );
  }

  // Component: Assessment Results
  function Results() {
    const result = results[Number(activeTopic?.id)];

    if (!result) {
      return (
        <div className="empty-state">
          <h2>No assessment result found</h2>
          <button className="primary-button" onClick={() => setPage("explore")}>
            Browse Topics
          </button>
        </div>
      );
    }

    const strongSkills = result.skillResults.filter((item) => item.correct);
    const gapSkills = result.skillResults.filter((item) => !item.correct);

    return (
      <>
        <section className="page-heading">
          <span className="eyebrow">COMPETENCY EVALUATION REPORT</span>
          <h1>Your Assessment Report</h1>
          <p>
            Here is your verified performance evaluation for <strong>{activeTopic.title}</strong>.
          </p>
        </section>

        <div className="results-grid">
          <div className="panel score-panel">
            <span className="stat-icon purple">◎</span>
            <p>Final Score</p>
            <div className="score-number">{result.score}%</div>
            <div className="progress-bar">
              <span style={{ width: `${result.score}%` }} />
            </div>
            <h3>
              {result.score >= 80
                ? "Outstanding! You demonstrated advanced subject mastery."
                : result.score >= 60
                ? "Good proficiency. Targeted revision will help you reach full mastery."
                : "Foundational phase. Review the recommended roadmap to build your confidence."}
            </h3>
            <p>
              {result.correct !== undefined && result.total !== undefined
                ? `${result.correct} correct out of ${result.total} questions.`
                : `Total completed attempts: ${result.attempts || 1}`}
            </p>
          </div>

          <div className="panel skill-panel">
            <h2>Skill Breakdown & Analysis</h2>
            <p>Detailed evaluation based on your submitted answers</p>

            <div className="skill-section">
              <h3 className="strong-title">✓ Verified Strengths</h3>
              {strongSkills.length ? (
                strongSkills.map((item, idx) => (
                  <div className="skill-row" key={idx}>
                    <span>{item.skill}</span>
                    <span className="skill-badge strong">Correct</span>
                  </div>
                ))
              ) : (
                <p className="muted-text">Work through study materials to master these topics.</p>
              )}
            </div>

            <div className="skill-section">
              <h3 className="gap-title">↗ Skills to Reinforce</h3>
              {gapSkills.length ? (
                gapSkills.map((item, idx) => (
                  <div className="skill-row" key={idx}>
                    <div>
                      <span>{item.skill}</span>
                      {item.correctOption && (
                        <small style={{ display: "block", color: "var(--muted)", marginTop: "4px" }}>
                          Recommended Answer: Option {item.correctOption}
                        </small>
                      )}
                    </div>
                    <span className="skill-badge gap">Review</span>
                  </div>
                ))
              ) : (
                <p className="muted-text">Perfect score! No gaps identified on this attempt.</p>
              )}
            </div>
          </div>
        </div>

        <div className="panel next-step-panel">
          <div>
            <span className="eyebrow">ACTIONABLE NEXT STEP</span>
            <h2>Personalized Improvement Plan</h2>
            <p>
              Review the tailored topic sequence in your Learning Path and check the curated
              guides before re-testing.
            </p>
          </div>
          <button className="primary-button" onClick={() => setPage("learning-path")}>
            View Learning Path →
          </button>
        </div>

        <div className="button-row">
          <button className="outline-button" onClick={() => beginAssessment(activeTopic)}>
            Retake Assessment
          </button>
          <button className="outline-button" onClick={() => setPage("dashboard")}>
            Return to Dashboard
          </button>
        </div>
      </>
    );
  }

  // Component: Skill Gap Analysis
  function SkillGap() {
    const assessed = topics.filter(
      (topic) => selectedTopics.includes(Number(topic.id)) && results[Number(topic.id)]?.completed
    );

    return (
      <>
        <section className="page-heading">
          <span className="eyebrow">COMPETENCY INSIGHTS & SKILL MATRIX</span>
          <h1>Skill Gap Analysis</h1>
          <p>
            Pinpoint your strongest skills and identify exact areas requiring targeted practice
            based on your assessment history.
          </p>
        </section>

        {assessed.length ? (
          assessed.map((topic) => {
            const result = results[Number(topic.id)];
            const isStrong = result.score >= 75;

            return (
              <div className="panel gap-topic-panel" key={topic.id}>
                <div className="gap-topic-heading">
                  <span className="topic-icon">{topic.icon}</span>
                  <div>
                    <h2>{topic.title}</h2>
                    <p>{topic.category} · {result.attempts || 1} completed attempt(s)</p>
                  </div>
                  <strong className="gap-score">{result.score}%</strong>
                </div>

                <div className="gap-two-columns">
                  <div>
                    <h3 className="strong-title">✓ Competency Tier</h3>
                    <div className="skill-row">
                      <span>Evaluation Status</span>
                      <span className={`skill-badge ${isStrong ? "strong" : "gap"}`}>
                        {isStrong ? "Proficient (≥ 75%)" : "In Progress (< 75%)"}
                      </span>
                    </div>
                  </div>

                  <div>
                    <h3 className="gap-title">↗ Recommendation</h3>
                    <p className="muted-text">
                      {isStrong
                        ? "Solid foundation achieved. You are ready to advance to more complex subject matter."
                        : "Review topic materials and retake the benchmark assessment to strengthen your score."}
                    </p>
                  </div>
                </div>

                <button
                  className="text-button"
                  onClick={() => {
                    setActiveTopic(topic);
                    setPage("learning-path");
                  }}
                >
                  View Targeted Roadmap →
                </button>
              </div>
            );
          })
        ) : (
          <div className="empty-state large-empty">
            <span>◎</span>
            <h2>Take an Assessment to Generate Insights</h2>
            <p>
              Your personalized competency matrix will appear here after you complete a quiz.
            </p>
            <button className="primary-button" onClick={() => setPage("explore")}>
              Browse Topics →
            </button>
          </div>
        )}
      </>
    );
  }

  // Component: Learning Path
  function LearningPath() {
    const learningPath = makeLearningPath();

    return (
      <>
        <section className="page-heading">
          <span className="eyebrow">ADAPTIVE CURRICULUM</span>
          <h1>Your Learning Path</h1>
          <p>
            Intelligently prioritized by your competency performance: topics needing the most
            reinforcement appear first.
          </p>
        </section>

        {!learningPath.length ? (
          <div className="empty-state large-empty">
            <span>⌁</span>
            <h2>Your Roadmap Begins With a Goal</h2>
            <p>Enroll in topics and complete assessments to generate a custom sequence.</p>
            <button className="primary-button" onClick={() => setPage("explore")}>
              Select Learning Topics →
            </button>
          </div>
        ) : (
          <div className="path-container">
            <div className="path-intro panel">
              <div>
                <span className="eyebrow">RECOMMENDED SEQUENCE</span>
                <h2>Learn, Practice, and Re-assess</h2>
                <p>
                  {completedCount
                    ? "Topics are ranked by lowest score first to systematically close your knowledge gaps."
                    : "Complete an assessment to personalize the sequence of your study path."}
                </p>
              </div>
              <span className="path-icon">⌁</span>
            </div>

            <div className="path-list">
              {learningPath.map((topic, index) => {
                const result = results[Number(topic.id)];
                const topicMaterials = materials.filter(
                  (m) => Number(m.topic_id) === Number(topic.id)
                );

                return (
                  <article className="path-item" key={topic.id}>
                    <div className="path-number">{index + 1}</div>
                    <div className="path-content panel">
                      <div className="path-heading">
                        <span className="topic-icon">{topic.icon}</span>
                        <div>
                          <small>
                            STEP {index + 1} · {topic.estimated_minutes || 30} min
                          </small>
                          <h2>{topic.title}</h2>
                          <p>{topic.description}</p>
                        </div>
                        <span
                          className={`skill-badge ${
                            result?.score >= 75 ? "strong" : "gap"
                          }`}
                        >
                          {result ? `${result.score}% Score` : "Not Assessed"}
                        </span>
                      </div>

                      <div className="path-recommendation">
                        <strong>Recommended Focus</strong>
                        <p>
                          {result?.score >= 75
                            ? "High competency demonstrated! Continue advancing your knowledge with advanced practice."
                            : result
                            ? "Review missed concepts in the documentation below and retake the assessment."
                            : "Take the 5-question competency check to establish your baseline score."}
                        </p>
                      </div>

                      {topicMaterials.length > 0 && (
                        <div style={{ marginTop: "14px" }}>
                          <strong style={{ fontSize: "12px", display: "block", marginBottom: "6px" }}>
                            Curated Resources:
                          </strong>
                          {topicMaterials.map((m) => (
                            <a
                              key={m.id}
                              href={m.resource_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="material-link"
                              style={{ marginRight: "16px", display: "inline-block" }}
                            >
                              📖 {m.title} ↗
                            </a>
                          ))}
                        </div>
                      )}

                      <button
                        className="topic-action"
                        onClick={() => beginAssessment(topic)}
                        style={{ marginTop: "16px" }}
                      >
                        {result ? "Practice & Re-assess" : "Start Assessment"}
                        <span>→</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}
      </>
    );
  }

  // Component: Landing Page
  function Landing() {
    return (
      <div className="landing-page">
        <header className="landing-header">
          <button className="brand" onClick={() => setPage("landing")}>
            <span className="brand-mark">✦</span>
            <span>
              LearnPath
              <small>COMPETENCY ACCELERATOR</small>
            </span>
          </button>

          <nav className="landing-nav">
            <a href="#how-it-works">How It Works</a>
            <a href="#learning-topics">Curriculum</a>
            <button
              className="theme-toggle-btn"
              onClick={toggleTheme}
              title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
              style={{ marginRight: "6px" }}
            >
              {theme === "dark" ? "☀️" : "🌙"}
            </button>
            {user ? (
              <button className="primary-button" onClick={() => setPage("dashboard")}>
                Go to Dashboard ({user.name}) →
              </button>
            ) : (
              <>
                <button
                  className="outline-button"
                  onClick={() => startApp("login")}
                >
                  Log In
                </button>
                <button
                  className="primary-button"
                  onClick={() => startApp("register")}
                >
                  Sign Up Free
                </button>
              </>
            )}
          </nav>
        </header>

        <section className="hero-section">
          <div className="hero-copy">
            <span className="eyebrow">
              EVIDENCE-BASED LEARNING · TARGETED MASTERY
            </span>
            <h1>
              Your goals.
              <br />
              Your skills.
              <br />
              <span>Your personalized path.</span>
            </h1>
            <p>
              Discover what you know, diagnose hidden skill gaps, and follow an adaptive
              curriculum designed to help you master modern technical competencies faster.
            </p>

            <div className="hero-actions">
              <button
                className="primary-button"
                onClick={() => startApp(user ? "dashboard" : "register")}
              >
                {user ? "Open Your Dashboard" : "Start Your Free Journey"} <span>→</span>
              </button>
              {!user && (
                <button
                  className="outline-button"
                  onClick={() => startApp("login")}
                >
                  Sign In to Existing Account
                </button>
              )}
            </div>

            <div className="hero-proof">
              <span>✓ Verified competency assessments</span>
              <span>✓ Automated skill gap diagnostics</span>
              <span>✓ Adaptive learning sequences</span>
            </div>
          </div>

          <div className="hero-visual">
            <div className="floating-label label-one">✦ Adaptive Progression</div>
            <div className="preview-card">
              <div className="preview-top">
                <span>STUDENT OVERVIEW</span>
                <span className="preview-dot">●</span>
              </div>

              <h3>Accelerate your career trajectory.</h3>
              <p>Target your exact skill gaps with verified benchmark tests.</p>

              <div className="preview-stats">
                <div>
                  <span className="preview-icon purple">◎</span>
                  <small>Enrolled</small>
                  <strong>{selectedCount || 4}</strong>
                </div>
                <div>
                  <span className="preview-icon green">✓</span>
                  <small>Completed</small>
                  <strong>{completedCount || 3}</strong>
                </div>
              </div>

              <div className="preview-learning">
                <div className="preview-learning-icon">⚡</div>
                <div>
                  <strong>Personalized Plan</strong>
                  <small>Dynamic sequence based on performance</small>
                </div>
                <span>→</span>
              </div>

              <div className="preview-progress">
                <div>
                  <small>Average Mastery</small>
                  <strong>
                    {completedCount ? `${averageScore}%` : "85% Proficiency"}
                  </strong>
                </div>
                <div className="mini-progress">
                  <span style={{ width: `${completedCount ? averageScore : 85}%` }} />
                </div>
              </div>
            </div>
            <div className="floating-label label-two">↗ Turn gaps into strengths</div>
          </div>
        </section>

        <section className="landing-features" id="how-it-works">
          <div className="center-heading">
            <span className="eyebrow">A SMARTER WAY TO MASTER SKILLS</span>
            <h2>Learning Tailored to You</h2>
            <p>Three streamlined steps to analyze your capabilities and level up.</p>
          </div>

          <div className="feature-grid">
            <article className="feature-card">
              <span className="feature-icon purple">◎</span>
              <span className="feature-number">01</span>
              <h3>Choose Your Goals</h3>
              <p>
                Select the technical competencies and frameworks you wish to acquire.
              </p>
            </article>

            <article className="feature-card">
              <span className="feature-icon blue">✓</span>
              <span className="feature-number">02</span>
              <h3>Assess Competency</h3>
              <p>
                Take short benchmark quizzes to reveal your strengths and discover hidden gaps.
              </p>
            </article>

            <article className="feature-card">
              <span className="feature-icon green">⌁</span>
              <span className="feature-number">03</span>
              <h3>Follow Adaptive Path</h3>
              <p>
                Focus on priority subjects first, study curated resources, and re-assess.
              </p>
            </article>
          </div>
        </section>

        <section className="landing-topics" id="learning-topics">
          <div className="section-heading">
            <div>
              <span className="eyebrow">CURATED TRACKS</span>
              <h2>Explore Learning Tracks</h2>
              <p>Get started with popular industry-aligned competencies.</p>
            </div>
            <button className="primary-button" onClick={() => startApp("register")}>
              Explore All Subjects →
            </button>
          </div>

          <div className="topic-grid">
            {topics.slice(0, 3).map((topic) => (
              <TopicCard topic={topic} key={topic.id} />
            ))}
          </div>
        </section>

        <section className="landing-cta">
          <span className="eyebrow">BEGIN YOUR JOURNEY TODAY</span>
          <h2>Build Skills with a System Tailored to You.</h2>
          <p>Create your free account to establish your baseline competency score.</p>
          <button className="primary-button" onClick={() => startApp("register")}>
            Get Started for Free →
          </button>
        </section>

        <footer className="landing-footer">
          <span>✦ LearnPath</span>
          <span>Personalized Learning & Competency Assessment Platform</span>
          <span>© {new Date().getFullYear()} LearnPath</span>
        </footer>
      </div>
    );
  }

  // Component: Authentication Screen
  if (!user && page === "welcome") {
    return (
      <main className="welcome-screen">
        <button className="back-button" onClick={() => setPage("landing")}>
          ← Back to Home
        </button>

        <button
          className="theme-toggle-btn"
          onClick={toggleTheme}
          title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
          style={{ position: "absolute", top: "25px", right: "30px" }}
          aria-label="Toggle theme"
        >
          {theme === "dark" ? "☀️" : "🌙"}
        </button>

        <form className="welcome-form panel" onSubmit={handleAuthSubmit}>
          <span className="brand-mark">✦</span>

          <div className="db-badge">
            <span className="db-dot" />
            Verified Cloud Profile
          </div>

          <div className="auth-tabs">
            <button
              type="button"
              className={`auth-tab ${authMode === "login" ? "active" : ""}`}
              onClick={() => {
                setAuthMode("login");
                setError("");
                setSuccessMsg("");
              }}
            >
              Sign In
            </button>
            <button
              type="button"
              className={`auth-tab ${authMode === "register" ? "active" : ""}`}
              onClick={() => {
                setAuthMode("register");
                setError("");
                setSuccessMsg("");
              }}
            >
              Create Account
            </button>
          </div>

          <h1>{authMode === "login" ? "Welcome Back" : "Create Account"}</h1>
          <p>
            {authMode === "login"
              ? "Sign in to access your saved curriculum, scores, and learning roadmap."
              : "Register to unlock competency assessments and personalized study roadmaps."}
          </p>

          {authMode === "register" && (
            <>
              <label htmlFor="auth-name">Full Name</label>
              <input
                id="auth-name"
                value={authForm.name}
                onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })}
                placeholder="Jane Doe"
                required
              />
            </>
          )}

          <label htmlFor="auth-email">Email Address</label>
          <input
            id="auth-email"
            type="email"
            value={authForm.email}
            onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
            placeholder="you@domain.com"
            required
          />

          <label htmlFor="auth-password">Password (minimum 8 characters)</label>
          <div className="password-input-wrap">
            <input
              id="auth-password"
              type={showPassword ? "text" : "password"}
              value={authForm.password}
              onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
              placeholder="••••••••"
              required
            />
            <button
              type="button"
              className="password-eye-btn"
              onClick={() => setShowPassword((p) => !p)}
              title={showPassword ? "Hide password" : "Show password"}
              aria-label="Toggle password visibility"
            >
              {showPassword ? "👁️" : "🙈"}
            </button>
          </div>

          {error && <div className="error-message">{error}</div>}
          {successMsg && (
            <div
              style={{
                background: "rgba(16,185,129,0.1)",
                color: "#059669",
                border: "1px solid rgba(16,185,129,0.2)",
                padding: "10px",
                borderRadius: "8px",
                fontSize: "12px",
                marginTop: "12px",
              }}
            >
              {successMsg}
            </div>
          )}

          <button
            className="primary-button full-button"
            type="submit"
            disabled={authLoading}
          >
            {authLoading
              ? authMode === "login"
                ? "Signing in..."
                : "Creating Account..."
              : authMode === "login"
              ? "Sign In →"
              : "Create Account & Start →"}
          </button>

          <div className="demo-account-box">
            <span>Try demo test account</span>
            <button
              type="button"
              className="demo-quick-btn"
              onClick={handleDemoPrefill}
            >
              Use Demo Credentials
            </button>
          </div>

          <small className="form-note">
            {authMode === "login" ? (
              <>
                Don&apos;t have an account yet?{" "}
                <button
                  type="button"
                  className="auth-switch-btn"
                  onClick={() => {
                    setAuthMode("register");
                    setError("");
                  }}
                >
                  Create one here
                </button>
              </>
            ) : (
              <>
                Already have an account?{" "}
                <button
                  type="button"
                  className="auth-switch-btn"
                  onClick={() => {
                    setAuthMode("login");
                    setError("");
                  }}
                >
                  Sign in here
                </button>
              </>
            )}
          </small>
        </form>
      </main>
    );
  }

  if (page === "landing") {
    return <Landing />;
  }

  return (
    <div className="app-shell">
      <Sidebar />

      <main className="main-area">
        <Header />

        <div className="page-content">
          {page === "dashboard" && <Dashboard />}
          {page === "explore" && <Explore />}
          {page === "my-learning" && <MyLearning />}
          {page === "study-room" && <StudyRoom />}
          {page === "assessment" && <Assessment />}
          {page === "results" && <Results />}
          {page === "skill-gap" && <SkillGap />}
          {page === "learning-path" && <LearningPath />}
        </div>

        <footer className="app-footer">
          <span>© {new Date().getFullYear()} LearnPath</span>
          <span>Adaptive Competency & Learning Acceleration Platform</span>
        </footer>
      </main>

      {/* Review Past Assessment Modal */}
      {reviewModal && (
        <div className="modal-overlay" onClick={() => setReviewModal(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h2>
                  {reviewModal.assessment?.topic_title || "Assessment"} Review
                </h2>
                <small style={{ color: "var(--muted)" }}>
                  Score: {Math.round(Number(reviewModal.assessment?.percentage || 0))}% (
                  {reviewModal.assessment?.score}/{reviewModal.assessment?.total_questions} questions)
                </small>
              </div>
              <button
                className="modal-close-btn"
                onClick={() => setReviewModal(null)}
                aria-label="Close modal"
              >
                ✕
              </button>
            </div>

            <div className="modal-body">
              {reviewLoading ? (
                <div style={{ textAlign: "center", padding: "30px", color: "var(--muted)" }}>
                  Loading submission details...
                </div>
              ) : reviewModal.answers?.length ? (
                reviewModal.answers.map((ans, idx) => {
                  const isCorrect = Boolean(ans.is_correct);
                  const optionLetters = ["A", "B", "C", "D"];
                  const optionTexts = [ans.option_a, ans.option_b, ans.option_c, ans.option_d];

                  return (
                    <div
                      key={ans.question_id || idx}
                      className={`review-card ${isCorrect ? "correct-card" : "incorrect-card"}`}
                    >
                      <div className="review-q-num">
                        Question {idx + 1} · {isCorrect ? "✓ Correct" : "✕ Incorrect"}
                      </div>
                      <h3 className="review-q-title">{ans.question_text}</h3>

                      <div className="review-opts">
                        {optionTexts.map((optText, optIdx) => {
                          const letter = optionLetters[optIdx];
                          const wasSelected = ans.selected_option === letter;
                          const isTheCorrectOption = ans.correct_option === letter;

                          let optClass = "";
                          if (wasSelected && isCorrect) optClass = "chosen-correct";
                          else if (wasSelected && !isCorrect) optClass = "chosen-incorrect";
                          else if (isTheCorrectOption && !isCorrect) optClass = "is-actual-correct";

                          return (
                            <div key={letter} className={`review-opt ${optClass}`}>
                              <span style={{ fontWeight: 700, width: "20px" }}>{letter}.</span>
                              <span style={{ flex: 1 }}>{optText}</span>
                              {wasSelected && (
                                <small style={{ fontWeight: 700 }}>
                                  {isCorrect ? "(Your answer ✓)" : "(Your answer ✕)"}
                                </small>
                              )}
                              {!wasSelected && isTheCorrectOption && (
                                <small style={{ fontWeight: 700, color: "#059669" }}>
                                  (Correct answer)
                                </small>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      {ans.explanation && (
                        <div className="review-explanation">
                          <strong>Explanation:</strong> {ans.explanation}
                        </div>
                      )}
                    </div>
                  );
                })
              ) : (
                <div style={{ textAlign: "center", padding: "20px" }}>
                  No question breakdown available for this attempt.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification Container */}
      <div className="toast-container" aria-live="polite">
        {toasts.map((toast) => (
          <div key={toast.id} className={`toast ${toast.type}`}>
            <span>{toast.type === "error" ? "⚠️" : "✦"}</span>
            <span>{toast.message}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default App;