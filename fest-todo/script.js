const STORAGE_KEY = "daylight-todos";

const todoForm = document.querySelector("#todo-form");
const todoInput = document.querySelector("#todo-input");
const storageStatus = document.querySelector("#storage-status");
const todoList = document.querySelector("#todo-list");
const emptyState = document.querySelector("#empty-state");
const emptyCopy = document.querySelector("#empty-copy");
const totalCount = document.querySelector("#total-count");
const remainingCount = document.querySelector("#remaining-count");
const progressCopy = document.querySelector("#progress-copy");
const footerCount = document.querySelector("#footer-count");
const clearCompletedButton = document.querySelector("#clear-completed");
const filterButtons = document.querySelectorAll(".filter-button");

let storageAvailable = true;
let todos = loadTodos();
let currentFilter = "all";

function loadTodos() {
  try {
    const savedTodos = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (savedTodos === null) return [];
    if (!Array.isArray(savedTodos)) {
      storageAvailable = false;
      return [];
    }

    const seenIds = new Set();
    return savedTodos.filter((todo) => {
      if (!todo || typeof todo.id !== "string" || !todo.id.trim() || seenIds.has(todo.id)
        || typeof todo.text !== "string" || !todo.text.trim() || typeof todo.completed !== "boolean") {
        return false;
      }
      seenIds.add(todo.id);
      return true;
    }).map((todo) => ({ ...todo, text: todo.text.trim() }));
  } catch {
    storageAvailable = false;
    return [];
  }
}

function saveTodos() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
    storageAvailable = true;
    updateStorageStatus();
    return true;
  } catch {
    storageAvailable = false;
    updateStorageStatus();
    return false;
  }
}

function updateStorageStatus() {
  storageStatus.hidden = storageAvailable;
  storageStatus.textContent = storageAvailable
    ? ""
    : "Tasks are available for this session, but your browser could not save them.";
}

function addTodo(text) {
  const cleanText = text.trim();
  if (!cleanText) return;

  todos.unshift({ id: createId(), text: cleanText, completed: false });
  saveTodos();
  currentFilter = "all";
  updateFilterButtons();
  renderTodos();
}

function deleteTodo(id) {
  todos = todos.filter((todo) => todo.id !== id);
  saveTodos();
  renderTodos();
}

function toggleComplete(id) {
  todos = todos.map((todo) => todo.id === id ? { ...todo, completed: !todo.completed } : todo);
  saveTodos();
  renderTodos();
}

function clearCompleted() {
  todos = todos.filter((todo) => !todo.completed);
  saveTodos();
  renderTodos();
}

function renderTodos() {
  const visibleTodos = todos.filter((todo) => {
    if (currentFilter === "active") return !todo.completed;
    if (currentFilter === "completed") return todo.completed;
    return true;
  });
  const completedCount = todos.filter((todo) => todo.completed).length;
  const pendingCount = todos.length - completedCount;

  todoList.replaceChildren();
  visibleTodos.forEach((todo) => todoList.append(createTodoElement(todo)));
  todoList.hidden = visibleTodos.length === 0;
  emptyState.hidden = visibleTodos.length > 0;
  emptyCopy.textContent = todos.length === 0
    ? "Add a task above and make a little progress."
    : currentFilter === "completed"
      ? "Completed tasks will show up here."
      : currentFilter === "active"
        ? "You’re all caught up. Enjoy the breathing room."
        : "Try another filter to find your tasks.";

  totalCount.textContent = String(todos.length);
  remainingCount.textContent = String(pendingCount);
  progressCopy.textContent = todos.length === 0
    ? "A fresh start, whenever you need it."
    : pendingCount === 0
      ? "Everything is done. Take a moment to enjoy it."
      : `${pendingCount} ${pendingCount === 1 ? "task" : "tasks"} left to do${completedCount ? ` · ${completedCount} completed` : ""}.`;
  footerCount.textContent = `${todos.length} ${todos.length === 1 ? "task" : "tasks"}`;
  clearCompletedButton.disabled = completedCount === 0;
}

function createTodoElement(todo) {
  const item = document.createElement("li");
  item.className = `todo-item${todo.completed ? " completed" : ""}`;

  const checkButton = document.createElement("button");
  checkButton.className = "check-button";
  checkButton.type = "button";
  checkButton.setAttribute("aria-label", `${todo.completed ? "Mark as not complete" : "Mark as complete"}: ${todo.text}`);
  checkButton.setAttribute("aria-pressed", String(todo.completed));
  checkButton.textContent = todo.completed ? "✓" : "";
  checkButton.addEventListener("click", () => toggleComplete(todo.id));

  const text = document.createElement("span");
  text.className = "todo-text";
  text.textContent = todo.text;

  const deleteButton = document.createElement("button");
  deleteButton.className = "delete-button";
  deleteButton.type = "button";
  deleteButton.setAttribute("aria-label", `Delete task: ${todo.text}`);
  deleteButton.textContent = "×";
  deleteButton.addEventListener("click", () => deleteTodo(todo.id));

  item.append(checkButton, text, deleteButton);
  return item;
}

function updateFilterButtons() {
  filterButtons.forEach((button) => {
    const isActive = button.dataset.filter === currentFilter;
    button.classList.toggle("active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });
}

function createId() {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

todoForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!todoInput.value.trim()) {
    todoInput.setCustomValidity("Enter a task before adding it.");
    todoInput.reportValidity();
    return;
  }
  todoInput.setCustomValidity("");
  addTodo(todoInput.value);
  todoInput.value = "";
  todoInput.focus();
});

todoInput.addEventListener("input", () => todoInput.setCustomValidity(""));

clearCompletedButton.addEventListener("click", clearCompleted);
filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    currentFilter = button.dataset.filter;
    updateFilterButtons();
    renderTodos();
  });
});

updateStorageStatus();
renderTodos();
