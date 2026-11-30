const PREFIX = "learnpath:";

export function saveLearningData(userId, data) {
  localStorage.setItem(`${PREFIX}${userId}:learning`, JSON.stringify(data));
}

export function getLearningData(userId) {
  const saved = localStorage.getItem(`${PREFIX}${userId}:learning`);

  return saved
    ? JSON.parse(saved)
    : {
        selectedTopics: [],
        assessmentResults: [],
        skillGaps: [],
        learningPath: [],
      };
}

export function clearLearningData(userId) {
  localStorage.removeItem(`${PREFIX}${userId}:learning`);
}
