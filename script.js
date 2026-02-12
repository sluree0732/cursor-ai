/* 간단 할 일 (LocalStorage) */

const STORAGE_KEY = "todo-simple";

const $ = (id) => document.getElementById(id);
const listEl = $("list");
const addForm = $("addForm");
const inputEl = $("input");
const tabs = document.querySelectorAll(".tab");

/** @type {{ id: string, text: string, done: boolean }[]} */
let tasks = [];

function uid() {
  return Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
}

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const data = JSON.parse(raw);
      tasks = Array.isArray(data) ? data : [];
      tasks.forEach((t) => {
        if (!t.id) t.id = uid();
        if (typeof t.done !== "boolean") t.done = false;
      });
    }
  } catch (_) {
    tasks = [];
  }
}

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function addTask(text) {
  const s = String(text).trim();
  if (!s) return;
  tasks.unshift({ id: uid(), text: s, done: false });
  save();
  render();
}

function toggleTask(id) {
  const t = tasks.find((x) => x.id === id);
  if (t) {
    t.done = !t.done;
    save();
    render();
  }
}

function deleteTask(id) {
  tasks = tasks.filter((x) => x.id !== id);
  save();
  render();
}

let filter = "all";

function render() {
  const list =
    filter === "done"
      ? tasks.filter((t) => t.done)
      : filter === "todo"
        ? tasks.filter((t) => !t.done)
        : tasks;

  if (list.length === 0) {
    listEl.innerHTML = '<li class="empty">표시할 항목이 없습니다.</li>';
    return;
  }

  listEl.innerHTML = list
    .map(
      (t) => `
    <li class="item ${t.done ? "done" : ""}" data-id="${t.id}">
      <button type="button" class="check" aria-label="완료">${t.done ? "✓" : ""}</button>
      <span class="item-text">${escapeHtml(t.text)}</span>
      <button type="button" class="btn-del" aria-label="삭제">삭제</button>
    </li>
  `
    )
    .join("");

  listEl.querySelectorAll(".item").forEach((el) => {
    const id = el.dataset.id;
    el.querySelector(".check").addEventListener("click", () => toggleTask(id));
    el.querySelector(".btn-del").addEventListener("click", () => deleteTask(id));
  });
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

addForm.addEventListener("submit", (e) => {
  e.preventDefault();
  addTask(inputEl.value);
  inputEl.value = "";
  inputEl.focus();
});

tabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    tabs.forEach((t) => t.classList.remove("is-active"));
    tab.classList.add("is-active");
    filter = tab.dataset.filter || "all";
    render();
  });
});

load();
render();
inputEl.focus();
