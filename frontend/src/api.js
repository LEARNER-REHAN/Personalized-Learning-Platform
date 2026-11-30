const BASE = import.meta.env.VITE_API_URL || 'http://localhost:5001/api';

export function getToken() {
  return localStorage.getItem('learning_token');
}

export function setSession(token, user) {
  localStorage.setItem('learning_token', token);
  localStorage.setItem('learning_user', JSON.stringify(user));
}

export function clearSession() {
  localStorage.removeItem('learning_token');
  localStorage.removeItem('learning_user');
}

export function getSavedUser() {
  try {
    return JSON.parse(localStorage.getItem('learning_user') || 'null');
  } catch {
    return null;
  }
}

export async function api(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  const token = getToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const response = await fetch(`${BASE}${path}`, { ...options, headers });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || `Request failed (${response.status})`);
  }
  return data;
}

// Authentication API methods
export async function loginUser(email, password) {
  const data = await api('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  if (data.token && data.user) {
    setSession(data.token, data.user);
  }
  return data;
}

export async function registerUser(name, email, password) {
  const data = await api('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ name, email, password }),
  });
  if (data.token && data.user) {
    setSession(data.token, data.user);
  }
  return data;
}

export async function getCurrentUser() {
  const data = await api('/auth/me');
  return data.user;
}

// Topics API methods
export async function getTopics() {
  const data = await api('/topics');
  return data.topics || [];
}

export async function getUserProgress() {
  const data = await api('/topics/me/progress');
  return data;
}

export async function getSelectedTopics() {
  const data = await api('/topics/me/selected');
  return data.selectedTopicIds || [];
}

export async function toggleTopicSelection(topicId) {
  const data = await api('/topics/me/toggle', {
    method: 'POST',
    body: JSON.stringify({ topicId }),
  });
  return data.selectedTopicIds || [];
}

// Assessments API methods
export async function getTopicQuestions(topicId) {
  const data = await api(`/topics/${topicId}/questions`);
  return data;
}

export async function submitAssessment(topicId, answers) {
  const data = await api(`/topics/${topicId}/submit`, {
    method: 'POST',
    body: JSON.stringify({ answers }),
  });
  return data;
}

export async function getAssessmentHistory() {
  const data = await api('/assessments/me');
  return data.assessments || [];
}

export async function getAssessmentDetails(id) {
  const data = await api(`/assessments/me/${id}`);
  return data;
}

// Materials API methods
export async function getMaterials(topicId = null) {
  const path = topicId ? `/materials?topic_id=${topicId}` : '/materials';
  const data = await api(path);
  return data.materials || [];
}