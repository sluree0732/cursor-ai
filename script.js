/* 간단 할 일 + 달력 (LocalStorage) */

const STORAGE_KEY = "todo-simple";

const $ = (id) => document.getElementById(id);
const listEl = $("list");
const addForm = $("addForm");
const inputEl = $("input");
const inputAmPmEl = $("inputAmPm");
const inputHourEl = $("inputHour");
const inputMinuteEl = $("inputMinute");
const tabs = document.querySelectorAll(".tab");
const calMonthEl = $("calMonth");
const calDaysEl = $("calDays");
const selectedDateLabel = $("selectedDateLabel");
const dayTitleEl = $("dayTitle");

/** @type {{ id: string, text: string, done: boolean, date?: string | null, time?: string | null }[]} */
let tasks = [];

/** 선택한 날짜 (YYYY-MM-DD), 기본 오늘 */
let selectedDate = toISODate(new Date());
/** 달력에 표시하는 달 */
let calCursor = new Date(new Date().getFullYear(), new Date().getMonth(), 1);

function pad2(n) {
  return String(n).padStart(2, "0");
}

function toISODate(d) {
  return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
}

function formatDateLabel(iso) {
  if (!iso) return "—";
  const [y, m, d] = iso.split("-");
  return `${y}. ${m}. ${d}.`;
}

function uid() {
  return Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
}

function getTimeValue() {
  const amPm = inputAmPmEl?.value || "am";
  const h = inputHourEl?.value?.trim() || "";
  const m = inputMinuteEl?.value?.trim() || "";
  if (!h || !m) return null;
  let hNum = parseInt(h, 10);
  const mNum = parseInt(m, 10);
  if (isNaN(hNum) || isNaN(mNum)) return null;
  if (hNum < 1 || hNum > 12 || mNum < 0 || mNum > 59) return null;
  if (amPm === "pm") {
    hNum = hNum === 12 ? 12 : hNum + 12;
  } else {
    hNum = hNum === 12 ? 0 : hNum;
  }
  return pad2(hNum) + ":" + pad2(mNum);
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
        if (t.date !== undefined && t.date !== null && typeof t.date !== "string") t.date = null;
        if (t.time !== undefined && t.time !== null && typeof t.time !== "string") t.time = null;
      });
    }
  } catch (_) {
    tasks = [];
  }
}

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function addTask(text, time) {
  const s = String(text).trim();
  if (!s) return;
  const timeVal = time && String(time).trim() ? String(time).trim() : null;
  tasks.unshift({ id: uid(), text: s, done: false, date: selectedDate, time: timeVal });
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

function renderCalendar() {
  const y = calCursor.getFullYear();
  const m = calCursor.getMonth();
  calMonthEl.textContent = `${y}년 ${m + 1}월`;

  const first = new Date(y, m, 1);
  const startDay = first.getDay();
  const daysInMonth = new Date(y, m + 1, 0).getDate();
  const prevMonthDays = new Date(y, m, 0).getDate();

  const todayIso = toISODate(new Date());

  const countByDate = {};
  tasks.forEach((t) => {
    if (t.date) {
      countByDate[t.date] = (countByDate[t.date] || 0) + 1;
    }
  });

  const cells = [];

  for (let i = 0; i < startDay; i++) {
    const d = prevMonthDays - startDay + 1 + i;
    const iso = toISODate(new Date(y, m - 1, d));
    const n = countByDate[iso] || 0;
    const starHtml = n > 0 ? `<span class="cal-star" title="${n}개 일정">★${n}</span>` : "";
    cells.push(`<button type="button" class="cal-day other" data-iso="${iso}"><span class="cal-num">${d}</span>${starHtml}</button>`);
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const iso = toISODate(new Date(y, m, d));
    const isToday = iso === todayIso;
    const isSelected = iso === selectedDate;
    const cls = ["cal-day", isToday ? "today" : "", isSelected ? "selected" : ""].filter(Boolean).join(" ");
    const n = countByDate[iso] || 0;
    const starHtml = n > 0 ? `<span class="cal-star" title="${n}개 일정">★${n}</span>` : "";
    cells.push(`<button type="button" class="${cls}" data-iso="${iso}"><span class="cal-num">${d}</span>${starHtml}</button>`);
  }

  const totalCells = 42;
  const rest = totalCells - cells.length;
  for (let i = 0; i < rest; i++) {
    const d = i + 1;
    const iso = toISODate(new Date(y, m + 1, d));
    const n = countByDate[iso] || 0;
    const starHtml = n > 0 ? `<span class="cal-star" title="${n}개 일정">★${n}</span>` : "";
    cells.push(`<button type="button" class="cal-day other" data-iso="${iso}"><span class="cal-num">${d}</span>${starHtml}</button>`);
  }

  calDaysEl.innerHTML = cells.join("");
  selectedDateLabel.textContent = formatDateLabel(selectedDate);

  calDaysEl.querySelectorAll(".cal-day").forEach((btn) => {
    btn.addEventListener("click", () => {
      selectedDate = btn.dataset.iso || selectedDate;
      render();
    });
  });
}

function render() {
  renderCalendar();

  const byDate = tasks.filter((t) => !t.date || t.date === selectedDate);
  const list =
    filter === "done"
      ? byDate.filter((t) => t.done)
      : filter === "todo"
        ? byDate.filter((t) => !t.done)
        : byDate;

  const sorted = sortByTime(list);

  dayTitleEl.textContent = formatDateLabel(selectedDate) + " 일정";

  if (sorted.length === 0) {
    listEl.innerHTML = '<li class="empty">이 날짜에 일정이 없습니다.</li>';
    return;
  }

  const timeLabel = (t) => (t.time ? t.time : "시간 없음");
  listEl.innerHTML = sorted
    .map(
      (t) => `
    <li class="item ${t.done ? "done" : ""}" data-id="${t.id}">
      <button type="button" class="check" aria-label="완료">${t.done ? "✓" : ""}</button>
      <span class="item-time" title="일정 시간">${escapeHtml(timeLabel(t))}</span>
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

function sortByTime(arr) {
  return [...arr].sort((a, b) => {
    const ta = a.time || "";
    const tb = b.time || "";
    if (ta && tb) return ta.localeCompare(tb);
    if (ta) return -1;
    if (tb) return 1;
    return 0;
  });
}

addForm.addEventListener("submit", (e) => {
  e.preventDefault();
  addTask(inputEl.value, getTimeValue());
  inputEl.value = "";
  if (inputAmPmEl) inputAmPmEl.value = "am";
  if (inputHourEl) inputHourEl.value = "";
  if (inputMinuteEl) inputMinuteEl.value = "";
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

$("calPrev").addEventListener("click", () => {
  calCursor = new Date(calCursor.getFullYear(), calCursor.getMonth() - 1, 1);
  render();
});
$("calNext").addEventListener("click", () => {
  calCursor = new Date(calCursor.getFullYear(), calCursor.getMonth() + 1, 1);
  render();
});

load();
render();
inputEl.focus();
