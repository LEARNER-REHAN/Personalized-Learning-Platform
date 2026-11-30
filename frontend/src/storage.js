const PREFIX = "learnpath:";

const DEFAULT_LEARNING_DATA = {
  selectedTopics: [],
  assessmentResults: [],
  skillGaps: [],
  learningPath: [],
  studyNotes: {},
  studyChecklist: {},
};

// Save learning data for a specific user
export function saveLearningData(userId, data) {
  if (!userId || !data) return;

  try {
    localStorage.setItem(`${PREFIX}${userId}:learning`, JSON.stringify(data));
  } catch (error) {
    console.error("Unable to save learning data:", error);
  }
}

// Retrieve learning data for a specific user
export function getLearningData(userId) {
  if (!userId) return { ...DEFAULT_LEARNING_DATA };

  try {
    const saved = localStorage.getItem(`${PREFIX}${userId}:learning`);

    if (!saved) {
      return { ...DEFAULT_LEARNING_DATA };
    }

    const parsedData = JSON.parse(saved);

    return {
      ...DEFAULT_LEARNING_DATA,
      ...parsedData,
      studyNotes: parsedData.studyNotes || {},
      studyChecklist: parsedData.studyChecklist || {},
    };
  } catch (error) {
    console.error("Unable to load learning data:", error);
    return { ...DEFAULT_LEARNING_DATA };
  }
}

// Clear learning data for a specific user
export function clearLearningData(userId) {
  if (!userId) return;

  localStorage.removeItem(`${PREFIX}${userId}:learning`);
}
