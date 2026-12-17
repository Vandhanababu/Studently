
/* =====================================
   STUDENTLY - STUDENT ANALYZER
===================================== */

// DATABASE
const defaultData = {
  name: "Student",
  skills: [],
  tasks: [],
  schedules: [],
  goals: [],
  sessions: []
};

let data;

try {
  data = {
    ...defaultData,
    ...JSON.parse(localStorage.getItem("studentlyData") || "{}")
  };
} catch {
  data = structuredClone(defaultData);
}

function saveData() {
  localStorage.setItem("studentlyData", JSON.stringify(data));
  renderAll();
}

// SECURITY: Escape user-entered text before displaying it
function safe(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

// NAVIGATION
function showPage(pageId) {
  document.querySelectorAll(".page").forEach(page => {
    page.classList.remove("active-page");
  });

  document.getElementById(pageId).classList.add("active-page");

  document.querySelectorAll(".nav-link").forEach(link => {
    link.classList.toggle(
      "active",
      link.dataset.section === pageId
    );
  });

  const names = {
    dashboard: "Dashboard",
    skills: "Skill Analyzer",
    planner: "Study Planner",
    tasks: "My Tasks",
    time: "Time Tracker",
    goals: "My Goals",
    analytics: "Analytics"
  };

  document.getElementById("pageName").textContent = names[pageId];

  if (pageId === "analytics") renderCharts();
}

document.querySelectorAll(".nav-link").forEach(link => {
  link.addEventListener("click", event => {
    event.preventDefault();
    showPage(link.dataset.section);
    history.replaceState(null, "", "#" + link.dataset.section);
  });
});

// MODALS
function openModal(id) {
  document.getElementById(id).classList.add("show");
}

function closeModal(id) {
  document.getElementById(id).classList.remove("show");
}

document.querySelectorAll(".modal").forEach(modal => {
  modal.addEventListener("click", event => {
    if (event.target === modal) {
      modal.classList.remove("show");
    }
  });
});

// PROFILE
function updateProfile() {
  document.getElementById("sideName").textContent = data.name;
  document.getElementById("welcomeTitle").textContent =
    `Welcome back, ${data.name}!`;

  document.getElementById("profileButton").textContent =
    data.name.charAt(0).toUpperCase();

  document.getElementById("profileName").value = data.name;
}

document.getElementById("profileButton").addEventListener("click", () => {
  openModal("profileModal");
});

document.getElementById("profileForm").addEventListener("submit", event => {
  event.preventDefault();
  data.name = document.getElementById("profileName").value.trim() || "Student";
  saveData();
  closeModal("profileModal");
});

document.getElementById("clearData").addEventListener("click", () => {
  if (confirm("Are you sure? All your saved student data will be erased.")) {
    localStorage.removeItem("studentlyData");
    location.reload();
  }
});

// ADD SKILL
document.getElementById("skillForm").addEventListener("submit", event => {
  event.preventDefault();

  const name = document.getElementById("skillName").value.trim();
  const level = Number(document.getElementById("skillLevel").value);

  if (!name || !Number.isFinite(level) || level < 0 || level > 100) {
    alert("Enter a valid skill name and percentage.");
    return;
  }

  data.skills.push({
    id: Date.now(),
    name,
    category: document.getElementById("skillCategory").value,
    level
  });

  event.target.reset();
  saveData();
  closeModal("skillModal");
});

// SKILL ACTIONS
function changeSkill(id, amount) {
  const skill = data.skills.find(item => item.id === id);
  if (!skill) return;

  skill.level = Math.max(0, Math.min(100, skill.level + amount));
  saveData();
}

function deleteSkill(id) {
  if (!confirm("Delete this skill?")) return;
  data.skills = data.skills.filter(item => item.id !== id);
  saveData();
}

// ADD TASK
document.getElementById("taskForm").addEventListener("submit", event => {
  event.preventDefault();

  const name = document.getElementById("taskName").value.trim();
  const date = document.getElementById("taskDate").value;

  if (!name || !date) return;

  data.tasks.push({
    id: Date.now(),
    name,
    priority: document.getElementById("taskPriority").value,
    date,
    completed: false
  });

  event.target.reset();
  saveData();
  closeModal("taskModal");
});

// TASK FILTER
let currentFilter = "all";

document.querySelectorAll(".filter-btn").forEach(button => {
  button.addEventListener("click", () => {
    currentFilter = button.dataset.filter;

    document.querySelectorAll(".filter-btn").forEach(btn => {
      btn.classList.toggle("active", btn === button);
    });

    renderTasks();
  });
});

function toggleTask(id) {
  const task = data.tasks.find(item => item.id === id);
  if (!task) return;

  task.completed = !task.completed;
  saveData();
}

function deleteTask(id) {
  if (!confirm("Delete this task?")) return;

  data.tasks = data.tasks.filter(item => item.id !== id);
  saveData();
}

// ADD STUDY SCHEDULE
document.getElementById("scheduleForm").addEventListener("submit", event => {
  event.preventDefault();

  const subject = document.getElementById("scheduleSubject").value.trim();
  const time = document.getElementById("scheduleTime").value;
  const duration = Number(document.getElementById("scheduleDuration").value);

  if (!subject || !time || !Number.isFinite(duration) || duration < 1) return;

  data.schedules.push({
    id: Date.now(),
    subject,
    time,
    duration
  });

  event.target.reset();
  saveData();
  closeModal("scheduleModal");
});

function deleteSchedule(id) {
  data.schedules = data.schedules.filter(item => item.id !== id);
  saveData();
}

// GOALS
document.getElementById("goalForm").addEventListener("submit", event => {
  event.preventDefault();

  const name = document.getElementById("goalName").value.trim();
  const date = document.getElementById("goalDate").value;

  if (!name || !date) return;

  data.goals.push({
    id: Date.now(),
    name,
    date,
    progress: 0
  });

  event.target.reset();
  saveData();
  closeModal("goalModal");
});

function updateGoal(id, amount) {
  const goal = data.goals.find(item => item.id === id);
  if (!goal) return;

  goal.progress = Math.max(0, Math.min(100, goal.progress + amount));
  saveData();
}

function deleteGoal(id) {
  if (!confirm("Delete this goal?")) return;
  data.goals = data.goals.filter(item => item.id !== id);
  saveData();
}

// TIME TRACKER
let startTime = null;
let timerInterval = null;
let elapsedSeconds = 0;

const timerDisplay = document.getElementById("timerDisplay");
const timerStatus = document.getElementById("timerStatus");

function formatTime(seconds) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;

  return [hours, minutes, secs]
    .map(value => String(value).padStart(2, "0"))
    .join(":");
}

function updateTimerDisplay() {
  let seconds = elapsedSeconds;

  if (startTime !== null) {
    seconds += Math.floor((Date.now() - startTime) / 1000);
  }

  timerDisplay.textContent = formatTime(seconds);
}

document.getElementById("startTimer").addEventListener("click", () => {
  if (startTime !== null) return;

  startTime = Date.now();
  timerStatus.textContent = "Your focus session is running. Keep going!";

  timerInterval = setInterval(updateTimerDisplay, 1000);
});

document.getElementById("stopTimer").addEventListener("click", () => {
  if (startTime === null) return;

  elapsedSeconds += Math.floor((Date.now() - startTime) / 1000);
  startTime = null;

  clearInterval(timerInterval);
  timerInterval = null;
  updateTimerDisplay();

  if (elapsedSeconds >= 1) {
    data.sessions.push({
      id: Date.now(),
      subject: document.getElementById("timerSubject").value.trim() || "Study Session",
      seconds: elapsedSeconds,
      date: new Date().toLocaleDateString("en-CA")
    });

    elapsedSeconds = 0;
    saveData();
    timerStatus.textContent = "Session saved successfully!";
  } else {
    timerStatus.textContent = "Session too short to save.";
  }
});

document.getElementById("resetTimer").addEventListener("click", () => {
  if (startTime !== null) {
    timerStatus.textContent = "Stop your session before resetting.";
    return;
  }

  elapsedSeconds = 0;
  updateTimerDisplay();
  timerStatus.textContent = "Timer reset. Ready to focus?";
});

// RENDER SKILLS
function renderSkills() {
  const container = document.getElementById("skillList");

  if (!data.skills.length) {
    container.innerHTML = '<div class="empty">No skills added yet. Start building your skill portfolio!</div>';
    return;
  }

  container.innerHTML = data.skills.map(skill => `
    <div class="skill-item">
      <div class="skill-info">
        <div>
          <strong>${safe(skill.name)}</strong>
          <small style="display:block;color:#8993a7;margin-top:5px">
            ${safe(skill.category)}
          </small>
        </div>
        <span>${skill.level}%</span>
      </div>
      <div class="progress-track">
        <div class="progress-fill" style="width:${skill.level}%"></div>
      </div>
      <div class="item-actions" style="margin-top:12px">
        <button class="icon-btn" onclick="changeSkill(${skill.id},5)">+5%</button>
        <button class="icon-btn" onclick="changeSkill(${skill.id},-5)">-5%</button>
        <button class="icon-btn" onclick="deleteSkill(${skill.id})">Delete</button>
      </div>
    </div>
  `).join("");
}

// RENDER TASKS
function renderTasks() {
  const container = document.getElementById("taskList");

  let tasks = [...data.tasks];

  if (currentFilter === "pending") {
    tasks = tasks.filter(task => !task.completed);
  }

  if (currentFilter === "completed") {
    tasks = tasks.filter(task => task.completed);
  }

  tasks.sort((a, b) => a.date.localeCompare(b.date));

  if (!tasks.length) {
    container.innerHTML = '<div class="empty">No tasks here. Add a new task to get started!</div>';
    return;
  }

  container.innerHTML = tasks.map(task => `
    <div class="task-item">
      <div class="item-main">
        <div>
          <strong class="${task.completed ? "done" : ""}">${safe(task.name)}</strong>
          <small>Due: ${safe(task.date)}</small>
        </div>
      </div>
      <div class="item-actions">
        <span class="priority ${safe(task.priority)}">${safe(task.priority)}</span>
        <button class="icon-btn" onclick="toggleTask(${task.id})">
          ${task.completed ? "Undo" : "Complete"}
        </button>
        <button class="icon-btn" onclick="deleteTask(${task.id})">×</button>
      </div>
    </div>
  `).join("");
}

// RENDER SCHEDULE
function renderSchedules() {
  const container = document.getElementById("scheduleList");

  const schedules = [...data.schedules].sort((a,b) =>
    a.time.localeCompare(b.time)
  );

  if (!schedules.length) {
    container.innerHTML = '<div class="empty">Your timetable is empty. Add your first study session!</div>';
    return;
  }

  container.innerHTML = schedules.map(item => `
    <div class="schedule-item">
      <div class="item-main">
        <div class="stat-icon blue">◷</div>
        <div>
          <strong>${safe(item.subject)}</strong>
          <small>${safe(item.time)} · ${item.duration} minutes</small>
        </div>
      </div>
      <button class="icon-btn" onclick="deleteSchedule(${item.id})">Remove</button>
    </div>
  `).join("");
}

// RENDER GOALS
function renderGoals() {
  const container = document.getElementById("goalList");

  if (!data.goals.length) {
    container.innerHTML = '<div class="empty">No goals yet. Set your first target today!</div>';
    return;
  }

  container.innerHTML = data.goals.map(goal => `
    <div class="goal-card">
      <span class="small-pill">PERSONAL GOAL</span>
      <h3>${safe(goal.name)}</h3>
      <p>Target date: ${safe(goal.date)}</p>
      <div class="progress-track">
        <div class="progress-fill" style="width:${goal.progress}%"></div>
      </div>
      <strong>${goal.progress}% completed</strong>
      <div class="item-actions">
        <button class="icon-btn" onclick="updateGoal(${goal.id},10)">+10%</button>
        <button class="icon-btn" onclick="updateGoal(${goal.id},-10)">-10%</button>
        <button class="icon-btn" onclick="deleteGoal(${goal.id})">Delete</button>
      </div>
    </div>
  `).join("");
}

// TIME HISTORY
function renderHistory() {
  const container = document.getElementById("timeHistory");

  const sessions = [...data.sessions].reverse();

  if (!sessions.length) {
    container.innerHTML = '<div class="empty">Your study sessions will appear here.</div>';
    return;
  }

  container.innerHTML = sessions.map(session => `
    <div class="history-item">
      <div>
        <strong>${safe(session.subject)}</strong>
        <small style="display:block;color:#8993a7;margin-top:5px">${safe(session.date)}</small>
      </div>
      <strong>${(session.seconds / 3600).toFixed(2)} hours</strong>
    </div>
  `).join("");
}

// DASHBOARD
function renderDashboard() {
  const completed = data.tasks.filter(task => task.completed).length;
  const total = data.tasks.length;
  const rate = total ? Math.round(completed / total * 100) : 0;

  const totalSeconds = data.sessions.reduce(
    (sum, session) => sum + session.seconds, 0
  );

  const hours = (totalSeconds / 3600).toFixed(1);

  document.getElementById("skillCount").textContent = data.skills.length;
  document.getElementById("taskCount").textContent = completed;
  document.getElementById("studyHours").textContent = hours + "h";
  document.getElementById("goalCount").textContent =
    data.goals.filter(goal => goal.progress < 100).length;

  document.getElementById("progressPercent").textContent = rate + "%";

  document.getElementById("progressCircle").style.background =
    `conic-gradient(var(--blue) ${rate}%, #edf0f6 ${rate}%)`;

  document.getElementById("progressMessage").textContent =
    total ? `${completed} out of ${total} tasks completed` :
    "Start adding your daily tasks!";

  const preview = document.getElementById("dashboardTasks");
  const pending = data.tasks.filter(task => !task.completed).slice(0,4);

  preview.innerHTML = pending.length
    ? pending.map(task => `
      <div class="task-row">
        <div>
          <strong>${safe(task.name)}</strong>
          <small>Due ${safe(task.date)}</small>
        </div>
        <span class="priority ${safe(task.priority)}">${safe(task.priority)}</span>
      </div>
    `).join("")
    : '<div class="empty">You have no pending tasks. Great work!</div>';

  const insights = document.getElementById("insights");

  let messages = [];

  if (total === 0) messages.push("Start by adding daily tasks to monitor your productivity.");
  if (rate < 50 && total > 0) messages.push("Try completing your pending tasks one at a time.");
  if (rate >= 80) messages.push("Excellent task completion! Keep maintaining your consistency.");
  if (data.skills.length === 0) messages.push("Add your technical and soft skills to track your development.");

  if (data.sessions.length === 0) {
    messages.push("Use the Time Tracker to understand your study habits.");
  } else {
    messages.push(`You've recorded ${hours} hours of study. Keep learning consistently!`);
  }

  insights.innerHTML = messages.map(message =>
    `<p style="margin-bottom:10px">✦ ${safe(message)}</p>`
  ).join("");

  document.getElementById("analyticsCompletion").textContent = rate + "%";
  document.getElementById("analyticsHours").textContent = hours + "h";
  document.getElementById("analyticsSkills").textContent = data.skills.length;
  document.getElementById("analyticsGoals").textContent =
    data.goals.filter(goal => goal.progress === 100).length;
}

// CHARTS
let productivityChart = null;
let skillsChart = null;

function renderCharts() {
  if (typeof Chart === "undefined") return;

  const days = [];

  for (let i = 6; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    days.push(date.toLocaleDateString("en-CA"));
  }

  const labels = days.map(day =>
    new Date(day + "T12:00:00").toLocaleDateString("en-US", {
      weekday: "short"
    })
  );

  const hours = days.map(day => {
    const seconds = data.sessions
      .filter(session => session.date === day)
      .reduce((sum, session) => sum + session.seconds, 0);

    return Number((seconds / 3600).toFixed(2));
  });

  const ctx = document.getElementById("productivityChart");

  if (ctx) {
    if (productivityChart) productivityChart.destroy();

    productivityChart = new Chart(ctx, {
      type: "bar",
      data: {
        labels,
        datasets: [{
          label: "Study Hours",
          data: hours,
          backgroundColor: "#5872ec",
          borderRadius: 6,
          barThickness: 23
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          y: { beginAtZero: true, grid: { color: "#edf0f6" } },
          x: { grid: { display: false } }
        }
      }
    });
  }

  const skillCtx = document.getElementById("skillsChart");

  if (skillCtx) {
    if (skillsChart) skillsChart.destroy();

    skillsChart = new Chart(skillCtx, {
      type: "bar",
      data: {
        labels: data.skills.map(skill => skill.name),
        datasets: [{
          label: "Skill Level",
          data: data.skills.map(skill => skill.level),
          backgroundColor: "#5872ec",
          borderRadius: 6
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          y: { beginAtZero: true, max: 100 }
        }
      }
    });
  }
}

// DATE AND INITIALIZATION
function renderAll() {
  updateProfile();
  renderSkills();
  renderTasks();
  renderSchedules();
  renderGoals();
  renderHistory();
  renderDashboard();
  renderCharts();
}

document.getElementById("todayDate").textContent =
  new Date().toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric"
  });

document.getElementById("taskDate").min =
  new Date().toLocaleDateString("en-CA");

document.getElementById("goalDate").min =
  new Date().toLocaleDateString("en-CA");

renderAll();

const initialPage = location.hash.slice(1);
const validPages = [
  "dashboard", "skills", "planner",
  "tasks", "time", "goals", "analytics"
];

if (validPages.includes(initialPage)) {
  showPage(initialPage);
}
