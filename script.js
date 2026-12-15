const STORAGE_KEY = "daily-todos-v1";

const state = {
  tasks: [],
  filter: "all",
};

const elements = {
  form: document.querySelector("#todoForm"),
  input: document.querySelector("#todoInput"),
  taskList: document.querySelector("#taskList"),
  emptyState: document.querySelector("#emptyState"),
  todayText: document.querySelector("#todayText"),
  totalCount: document.querySelector("#totalCount"),
  doneCount: document.querySelector("#doneCount"),
  leftCount: document.querySelector("#leftCount"),
  filterButtons: document.querySelectorAll(".filter-button"),
  clearDoneButton: document.querySelector("#clearDoneButton"),
};

function createId() {
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function formatDate(date) {
  return new Intl.DateTimeFormat("zh-CN", {
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "long",
  }).format(date);
}

function formatTime(isoDate) {
  return new Intl.DateTimeFormat("zh-CN", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(isoDate));
}

function loadTasks() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    const parsed = saved ? JSON.parse(saved) : [];
    state.tasks = Array.isArray(parsed)
      ? parsed.filter((task) =>
          task &&
          typeof task.id === "string" &&
          typeof task.title === "string" &&
          typeof task.completed === "boolean" &&
          typeof task.important === "boolean" &&
          typeof task.createdAt === "string" &&
          Number.isFinite(Date.parse(task.createdAt)),
        )
      : [];
  } catch {
    state.tasks = [];
  }
}

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.tasks));
}

function getFilteredTasks() {
  if (state.filter === "active") {
    return state.tasks.filter((task) => !task.completed);
  }

  if (state.filter === "completed") {
    return state.tasks.filter((task) => task.completed);
  }

  if (state.filter === "important") {
    return state.tasks.filter((task) => task.important);
  }

  return state.tasks;
}

function updateStats() {
  const total = state.tasks.length;
  const done = state.tasks.filter((task) => task.completed).length;
  const left = total - done;

  elements.totalCount.textContent = total;
  elements.doneCount.textContent = done;
  elements.leftCount.textContent = left;
  elements.clearDoneButton.disabled = done === 0;
}

function renderTasks() {
  const filteredTasks = getFilteredTasks();
  elements.taskList.innerHTML = "";

  elements.emptyState.hidden = filteredTasks.length > 0;

  filteredTasks.forEach((task) => {
    const item = document.createElement("li");
    item.className = `task-item${task.completed ? " completed" : ""}`;

    const checkbox = document.createElement("input");
    checkbox.className = "task-check";
    checkbox.type = "checkbox";
    checkbox.checked = task.completed;
    checkbox.setAttribute("aria-label", `标记 ${task.title} 为完成`);
    checkbox.addEventListener("change", () => toggleCompleted(task.id));

    const content = document.createElement("div");
    content.className = "task-content";

    const title = document.createElement("div");
    title.className = "task-title";
    title.textContent = task.title;

    const meta = document.createElement("div");
    meta.className = "task-meta";
    meta.textContent = `创建于 ${formatTime(task.createdAt)}`;

    content.append(title, meta);

    const importantButton = document.createElement("button");
    importantButton.className = `icon-button important-button${task.important ? " active" : ""}`;
    importantButton.type = "button";
    importantButton.textContent = task.important ? "★" : "☆";
    importantButton.title = task.important ? "取消重要" : "标记重要";
    importantButton.setAttribute("aria-label", importantButton.title);
    importantButton.addEventListener("click", () => toggleImportant(task.id));

    const deleteButton = document.createElement("button");
    deleteButton.className = "icon-button delete-button";
    deleteButton.type = "button";
    deleteButton.textContent = "×";
    deleteButton.title = "删除任务";
    deleteButton.setAttribute("aria-label", `删除 ${task.title}`);
    deleteButton.addEventListener("click", () => deleteTask(task.id));

    item.append(checkbox, content, importantButton, deleteButton);
    elements.taskList.append(item);
  });

  updateStats();
}

function addTask(title, important) {
  state.tasks.unshift({
    id: createId(),
    title,
    completed: false,
    important,
    createdAt: new Date().toISOString(),
  });

  saveTasks();
  renderTasks();
}

function toggleCompleted(id) {
  state.tasks = state.tasks.map((task) =>
    task.id === id ? { ...task, completed: !task.completed } : task,
  );
  saveTasks();
  renderTasks();
}

function toggleImportant(id) {
  state.tasks = state.tasks.map((task) =>
    task.id === id ? { ...task, important: !task.important } : task,
  );
  saveTasks();
  renderTasks();
}

function deleteTask(id) {
  state.tasks = state.tasks.filter((task) => task.id !== id);
  saveTasks();
  renderTasks();
}

function clearCompleted() {
  state.tasks = state.tasks.filter((task) => !task.completed);
  saveTasks();
  renderTasks();
}

function bindEvents() {
  elements.form.addEventListener("submit", (event) => {
    event.preventDefault();

    const title = elements.input.value.trim();
    const priority = new FormData(elements.form).get("priority");

    if (!title) {
      elements.input.focus();
      return;
    }

    addTask(title, priority === "important");
    elements.form.reset();
    elements.input.focus();
  });

  elements.filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
      state.filter = button.dataset.filter;
      elements.filterButtons.forEach((item) => item.classList.remove("active"));
      button.classList.add("active");
      renderTasks();
    });
  });

  elements.clearDoneButton.addEventListener("click", clearCompleted);
}

function init() {
  elements.todayText.textContent = formatDate(new Date());
  loadTasks();
  bindEvents();
  renderTasks();
}

init();
