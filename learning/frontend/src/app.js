import { getConcepts, getLesson, getLessons } from './api.js';

const state = {
  lessons: [],
  concepts: [],
  activeLesson: null,
  activeExampleIndex: 0,
  search: '',
  conceptSearch: '',
};

const lessonNav = document.querySelector('#lesson-nav');
const lessonSearch = document.querySelector('#lesson-search');
const nextLessonButton = document.querySelector('#next-lesson');
const lessonTitle = document.querySelector('#lesson-title');
const lessonGoal = document.querySelector('#lesson-goal');
const mentalModel = document.querySelector('#mental-model');
const flowList = document.querySelector('#flow-list');
const carFiles = document.querySelector('#car-files');
const exampleTabs = document.querySelector('#example-tabs');
const codeExample = document.querySelector('#code-example');
const codeExplanation = document.querySelector('#code-explanation');
const exerciseText = document.querySelector('#exercise-text');
const quizQuestion = document.querySelector('#quiz-question');
const quizOptions = document.querySelector('#quiz-options');
const quizResult = document.querySelector('#quiz-result');
const conceptSearch = document.querySelector('#concept-search');
const conceptGrid = document.querySelector('#concept-grid');

function levelLabel(level) {
  return level.charAt(0).toUpperCase() + level.slice(1);
}

function filteredLessons() {
  const query = state.search.trim().toLowerCase();

  if (!query) {
    return state.lessons;
  }

  return state.lessons.filter((lesson) =>
    `${lesson.title} ${lesson.goal} ${lesson.level}`.toLowerCase().includes(query),
  );
}

function renderNav() {
  lessonNav.innerHTML = '';

  for (const lesson of filteredLessons()) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `lesson-link ${state.activeLesson?.id === lesson.id ? 'is-active' : ''}`;
    button.innerHTML = `
      <span>${lesson.title}</span>
      <small>${levelLabel(lesson.level)}</small>
    `;
    button.addEventListener('click', async () => {
      await selectLesson(lesson.id);
    });
    lessonNav.append(button);
  }
}

function renderFlow(lesson) {
  flowList.innerHTML = '';

  lesson.flow.forEach((step, index) => {
    const item = document.createElement('button');
    item.type = 'button';
    item.className = 'flow-step';
    item.innerHTML = `
      <span class="step-number">${index + 1}</span>
      <span>
        <strong>${step.label}</strong>
        <small>${step.file}</small>
        <em>${step.explanation}</em>
      </span>
    `;
    flowList.append(item);
  });
}

function renderFiles(lesson) {
  carFiles.innerHTML = '';

  for (const file of lesson.carFiles) {
    const item = document.createElement('li');
    item.textContent = file;
    carFiles.append(item);
  }
}

function renderCodeExample(lesson) {
  exampleTabs.innerHTML = '';

  lesson.codeExamples.forEach((example, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `tab-button ${index === state.activeExampleIndex ? 'is-active' : ''}`;
    button.textContent = example.title;
    button.addEventListener('click', () => {
      state.activeExampleIndex = index;
      renderCodeExample(lesson);
    });
    exampleTabs.append(button);
  });

  const example = lesson.codeExamples[state.activeExampleIndex];
  codeExample.textContent = example.code;

  codeExplanation.innerHTML = '';
  for (const line of example.explanation) {
    const item = document.createElement('p');
    item.textContent = line;
    codeExplanation.append(item);
  }
}

function renderQuiz(lesson) {
  quizQuestion.textContent = lesson.quiz.question;
  quizOptions.innerHTML = '';
  quizResult.textContent = '';
  quizResult.className = 'quiz-result';

  lesson.quiz.options.forEach((option, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'quiz-option';
    button.textContent = option;
    button.addEventListener('click', () => {
      const isCorrect = index === lesson.quiz.answerIndex;
      quizResult.textContent = `${isCorrect ? 'Correct.' : 'Not quite.'} ${lesson.quiz.explanation}`;
      quizResult.className = `quiz-result ${isCorrect ? 'is-correct' : 'is-wrong'}`;
    });
    quizOptions.append(button);
  });
}

function filteredConcepts() {
  const query = state.conceptSearch.trim().toLowerCase();

  if (!query) {
    return state.concepts;
  }

  return state.concepts.filter((concept) =>
    `${concept.term} ${concept.plainEnglish} ${concept.whyItMatters} ${concept.carExample}`
      .toLowerCase()
      .includes(query),
  );
}

function renderConcepts() {
  conceptGrid.innerHTML = '';

  for (const concept of filteredConcepts()) {
    const card = document.createElement('article');
    card.className = 'concept-card';
    card.innerHTML = `
      <h4>${concept.term}</h4>
      <p>${concept.plainEnglish}</p>
      <details>
        <summary>Why it matters</summary>
        <p>${concept.whyItMatters}</p>
      </details>
      <details>
        <summary>Car project example</summary>
        <p>${concept.carExample}</p>
      </details>
      <pre><code>${concept.tinyExample}</code></pre>
    `;
    conceptGrid.append(card);
  }
}

function renderLesson() {
  const lesson = state.activeLesson;

  if (!lesson) {
    return;
  }

  lessonTitle.textContent = lesson.title;
  lessonGoal.textContent = lesson.goal;
  mentalModel.textContent = lesson.mentalModel;
  exerciseText.textContent = lesson.exercise;

  renderNav();
  renderFlow(lesson);
  renderFiles(lesson);
  renderCodeExample(lesson);
  renderQuiz(lesson);
  renderConcepts();
}

async function selectLesson(id) {
  state.activeExampleIndex = 0;
  state.activeLesson = await getLesson(id);
  renderLesson();
}

async function selectNextLesson() {
  if (!state.activeLesson) {
    return;
  }

  const currentIndex = state.lessons.findIndex((lesson) => lesson.id === state.activeLesson.id);
  const nextIndex = (currentIndex + 1) % state.lessons.length;
  await selectLesson(state.lessons[nextIndex].id);
}

lessonSearch.addEventListener('input', () => {
  state.search = lessonSearch.value;
  renderNav();
});

conceptSearch.addEventListener('input', () => {
  state.conceptSearch = conceptSearch.value;
  renderConcepts();
});

nextLessonButton.addEventListener('click', selectNextLesson);

async function boot() {
  const [lessons, concepts] = await Promise.all([getLessons(), getConcepts()]);
  state.lessons = lessons;
  state.concepts = concepts;
  renderNav();
  renderConcepts();

  if (state.lessons[0]) {
    await selectLesson(state.lessons[0].id);
  }
}

await boot();
