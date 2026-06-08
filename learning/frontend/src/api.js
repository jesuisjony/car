const API_BASE_URL = 'http://127.0.0.1:4111';

async function request(path) {
  const response = await fetch(`${API_BASE_URL}${path}`);
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error ?? 'Request failed.');
  }

  return data;
}

export async function getLessons() {
  const data = await request('/api/lessons');
  return data.lessons;
}

export async function getLesson(id) {
  const data = await request(`/api/lessons/${id}`);
  return data.lesson;
}

export async function getConcepts() {
  const data = await request('/api/concepts');
  return data.concepts;
}
