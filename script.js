
/* =========================================
   STUDENTLY - SMART STUDENT ANALYZER
   Advanced JavaScript
   ========================================= */

/* ---------- DATA STORAGE ---------- */

const STORAGE_KEY = "studently_advanced_data";

const defaultData = {
    tasks: [],
    skills: [],
    schedules: [],
    goals: [],
    studySessions: [],
    profile: {
        name: "Student"
    }
};

let data;

try {
    data = {
        ...defaultData,
        ...JSON.parse(localStorage.getItem(STORAGE_KEY))
    };

    data.profile = {
        ...defaultData.profile,
        ...(data.profile || {})
    };
} catch (error) {
    data = structuredClone(defaultData);
}

function saveData() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

/* ---------- HELPER FUNCTIONS ---------- */

const $ = (selector) => document.querySelector(selector);

const $$ = (selector) => document.querySelectorAll(selector);

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

function todayString() {
    const date = new Date();
    const offset = date.getTimezoneOffset() * 60000;
    return new Date(date.getTime() - offset)
        .toISOString()
        .slice(0, 10);
}

function formatDate(dateString) {
    if (!dateString) return "No date";

    return new Date(dateString + "T00:00:00")
        .toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric"
        });
}

function showMessage(message) {
    let toast = $("#toast");

    if (!toast) {
        toast = document.createElement("div");
        toast.id = "toast";
        toast.style.cssText = `
            position:fixed;
            bottom:25px;
            right:25px;
            background:#25243d;
            color:white;
            padding:14px 20px;
            border-radius:10px;
            font-size:13px;
            z-index:2000;
            box-shadow:0 5px 20px #0002;
        `;
        document.body.appendChild(toast);
    }

    toast.textContent = message;
    toast.style.display = "block";

    clearTimeout(toast.hideTimer);
    toast.hideTimer = setTimeout(() => {
        toast.style.display = "none";
    }, 2500);
}

/* ---------- DATE AND PROFILE ---------- */

function updateDate() {
    const dateElement = $("#current-date");

    if (dateElement) {
        dateElement.textContent = new Date().toLocaleDateString(
            "en-IN",
            {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric"
            }
        ).toUpperCase();
    }
}

function updateProfile() {
    const name = data.profile.name || "Student";

    const welcome = $(".welcome-section h1");

    if (welcome) {
        welcome.innerHTML =
            `Welcome back, ${escapeHTML(name)}! <span>👋</span>`;
    }

    const sidebarName = $(".sidebar-profile h4");

    if (sidebarName) {
        sidebarName.textContent = name;
    }

    const avatar = $(".sidebar-profile .avatar");
    const topAvatar = $(".top-avatar");

    if (avatar) avatar.textContent = name.charAt(0).toUpperCase();
    if (topAvatar) topAvatar.textContent = name.charAt(0).toUpperCase();

    const profileInput = $("#student-name");

    if (profileInput) {
        profileInput.value = name;
    }
}

/* ---------- NAVIGATION ---------- */

function navigateTo(pageId) {
    const target = document.getElementById(pageId);

    if (!target || !target.classList.contains("page")) return;

    $$(".page").forEach(page => {
        page.classList.remove("active");
    });

    target.classList.add("active");

    $$(".nav-link[data-page]").forEach(link => {
        link.classList.toggle(
            "active",
            link.dataset.page === pageId
        );
    });

    const title = $("#page-title");

    if (title) {
        title.textContent = pageId.charAt(0).toUpperCase() +
            pageId.slice(1);
    }

    if (pageId === "analytics") {
        renderAnalyticsChart();
    }

    if (pageId === "dashboard") {
        setTimeout(renderCharts, 50);
    }

    window.location.hash = pageId;
}

$$(".nav-link[data-page]").forEach(link => {
    link.addEventListener("click", event => {
        event.preventDefault();
        navigateTo(link.dataset.page);
    });
});

$$("[data-navigate]").forEach(button => {
    button.addEventListener("click", () => {
        navigateTo(button.dataset.navigate);
    });
});

/* ---------- MODAL MANAGEMENT ---------- */

function openModal(id) {
    const modal = document.getElementById(id);

    if (modal) {
        modal.classList.add("show");
    }
}

function closeModal(modal) {
    modal.classList.remove("show");
}

$$("[data-open]").forEach(button => {
    button.addEventListener("click", () => {
        openModal(button.dataset.open);
    });
});

$$("[data-close]").forEach(button => {
    button.addEventListener("click", () => {
        closeModal(button.closest(".modal"));
    });
});

$$(".modal").forEach(modal => {
    modal.addEventListener("click", event => {
        if (event.target === modal) {
            closeModal(modal);
        }
    });
});

document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
        $$(".modal.show").forEach(closeModal);
    }
});

/* ---------- TASK MANAGEMENT ---------- */

$("#task-form").addEventListener("submit", event => {
    event.preventDefault();

    const title = $("#task-title").value.trim();
    const date = $("#task-date").value;
    const priority = $("#task-priority").value;

    if (!title || !date) return;

    data.tasks.push({
        id: Date.now(),
        title,
        date,
        priority,
        completed: false
    });

    saveData();
    renderAll();

    event.target.reset();
    closeModal($("#task-modal"));

    showMessage("Task added successfully!");
});

function toggleTask(id) {
    const task = data.tasks.find(item => item.id === id);

    if (!task) return;

    task.completed = !task.completed;

    saveData();
    renderAll();
}

function deleteTask(id) {
    data.tasks = data.tasks.filter(item => item.id !== id);

    saveData();
    renderAll();

    showMessage("Task deleted!");
}

function taskHTML(task) {
    const completedClass = task.completed ? "task-completed" : "";

    const priorityClass = task.priority.toLowerCase();

    return `
        <div class="task-item ${completedClass}">
            <input
                type="checkbox"
                ${task.completed ? "checked" : ""}
                onchange="toggleTask(${task.id})"
                aria-label="Complete task"
            >

            <div class="task-info">
                <h4>${escapeHTML(task.title)}</h4>
                <p>Due: ${formatDate(task.date)}</p>
            </div>

            <span class="priority ${priorityClass}">
                ${escapeHTML(task.priority)}
            </span>

            <button
                onclick="deleteTask(${task.id})"
                aria-label="Delete task"
                style="background:none;color:#999;padding:5px;"
            >
                <i class="fa-solid fa-trash"></i>
            </button>
        </div>
    `;
}

function renderTasks() {
    const recent = $("#recent-tasks");
    const all = $("#all-tasks");

    const sorted = [...data.tasks].sort((a, b) =>
        b.id - a.id
    );

    if (recent) {
        recent.innerHTML = sorted.length
            ? sorted.slice(0, 4).map(taskHTML).join("")
            : `<div class="empty-state">
                <i class="fa-solid fa-clipboard-list"></i>
                <p>No tasks yet. Add your first task!</p>
               </div>`;
    }

    if (all) {
        all.innerHTML = sorted.length
            ? sorted.map(taskHTML).join("")
            : `<p class="empty-state">No tasks added yet.</p>`;
    }
}

/* ---------- SKILL MANAGEMENT ---------- */

$("#skill-form").addEventListener("submit", event => {
    event.preventDefault();

    const name = $("#skill-name").value.trim();
    const level = $("#skill-level").value;

    if (!name) return;

    data.skills.push({
        id: Date.now(),
        name,
        level
    });

    saveData();
    renderAll();

    event.target.reset();
    closeModal($("#skill-modal"));

    showMessage("Skill added successfully!");
});

function deleteSkill(id) {
    data.skills = data.skills.filter(skill => skill.id !== id);

    saveData();
    renderAll();

    showMessage("Skill removed!");
}

function renderSkills() {
    const container = $("#skills-list");

    if (!container) return;

    if (!data.skills.length) {
        container.innerHTML =
            `<p class="empty-state">No skills added yet.</p>`;
        return;
    }

    container.innerHTML = data.skills.map(skill => `
        <div class="skill-item">
            <div>
                <h4>${escapeHTML(skill.name)}</h4>
                <p style="font-size:11px;color:#85879b;margin-top:5px;">
                    ${escapeHTML(skill.level)}
                </p>
            </div>

            <button
                onclick="deleteSkill(${skill.id})"
                style="background:none;color:#e36b75;"
            >
                <i class="fa-solid fa-trash"></i>
            </button>
        </div>
    `).join("");
}

/* ---------- STUDY SCHEDULE ---------- */

$("#schedule-form").addEventListener("submit", event => {
    event.preventDefault();

    const subject = $("#schedule-subject").value.trim();
    const date = $("#schedule-date").value;
    const time = $("#schedule-time").value;

    if (!subject || !date || !time) return;

    data.schedules.push({
        id: Date.now(),
        subject,
        date,
        time
    });

    saveData();
    renderAll();

    event.target.reset();
    closeModal($("#schedule-modal"));

    showMessage("Study schedule saved!");
});

function deleteSchedule(id) {
    data.schedules = data.schedules.filter(item => item.id !== id);

    saveData();
    renderAll();

    showMessage("Schedule deleted!");
}

function renderSchedules() {
    const container = $("#schedule-list");

    if (!container) return;

    const schedules = [...data.schedules].sort((a, b) =>
        (a.date + a.time).localeCompare(b.date + b.time)
    );

    container.innerHTML = schedules.length
        ? schedules.map(item => `
            <div class="schedule-item">
                <div>
                    <h4>${escapeHTML(item.subject)}</h4>
                    <p style="font-size:10px;color:#85879b;margin-top:5px;">
                        ${formatDate(item.date)} · ${escapeHTML(item.time)}
                    </p>
                </div>

                <button
                    onclick="deleteSchedule(${item.id})"
                    style="background:none;color:#e36b75;"
                >
                    <i class="fa-solid fa-trash"></i>
                </button>
            </div>
        `).join("")
        : `<p class="empty-state">No schedules added yet.</p>`;
}

/* ---------- GOAL MANAGEMENT ---------- */

$("#goal-form").addEventListener("submit", event => {
    event.preventDefault();

    const title = $("#goal-title").value.trim();
    const deadline = $("#goal-deadline").value;

    if (!title || !deadline) return;

    data.goals.push({
        id: Date.now(),
        title,
        deadline,
        completed: false
    });

    saveData();
    renderAll();

    event.target.reset();
    closeModal($("#goal-modal"));

    showMessage("New goal created!");
});

function toggleGoal(id) {
    const goal = data.goals.find(item => item.id === id);

    if (!goal) return;

    goal.completed = !goal.completed;

    saveData();
    renderAll();
}

function deleteGoal(id) {
    data.goals = data.goals.filter(item => item.id !== id);

    saveData();
    renderAll();

    showMessage("Goal deleted!");
}

function renderGoals() {
    const container = $("#goals-list");

    if (!container) return;

    container.innerHTML = data.goals.length
        ? data.goals.map(goal => `
            <div class="goal-item">
                <div>
                    <h4 style="${goal.completed ? "text-decoration:line-through;color:#999;" : ""}">
                        ${escapeHTML(goal.title)}
                    </h4>
                    <p style="font-size:10px;color:#85879b;margin-top:5px;">
                        Target: ${formatDate(goal.deadline)}
                    </p>
                </div>

                <div style="display:flex;gap:10px;align-items:center;">
                    <label style="font-size:10px;">
                        <input
                            type="checkbox"
                            ${goal.completed ? "checked" : ""}
                            onchange="toggleGoal(${goal.id})"
                        >
                        Done
                    </label>

                    <button
                        onclick="deleteGoal(${goal.id})"
                        style="background:none;color:#e36b75;"
                    >
                        <i class="fa-solid fa-trash"></i>
                    </button>
                </div>
            </div>
        `).join("")
        : `<p class="empty-state">No goals added yet.</p>`;
}

/* ---------- STUDY TIMER ---------- */

let remainingSeconds = 25 * 60;
let timerInterval = null;
let sessionStart = null;

function updateTimerDisplay() {
    const minutes = Math.floor(remainingSeconds / 60);
    const seconds = remainingSeconds % 60;

    $("#timer-display").textContent =
        `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function startTimer() {
    if (timerInterval) return;

    sessionStart = Date.now();

    timerInterval = setInterval(() => {
        remainingSeconds--;

        updateTimerDisplay();

        if (remainingSeconds <= 0) {
            finishStudySession();
        }
    }, 1000);

    $("#start-timer").innerHTML =
        '<i class="fa-solid fa-pause"></i> Pause';
}

function pauseTimer() {
    if (!timerInterval) return;

    clearInterval(timerInterval);
    timerInterval = null;

    if (sessionStart) {
        const elapsed = Math.floor((Date.now() - sessionStart) / 1000);
        addStudyTime(elapsed);
        sessionStart = null;
    }

    $("#start-timer").innerHTML =
        '<i class="fa-solid fa-play"></i> Resume';

    saveData();
    updateDashboard();
}

function finishStudySession() {
    clearInterval(timerInterval);
    timerInterval = null;

    const sessionSeconds = 25 * 60;
    addStudyTime(sessionSeconds);

    remainingSeconds = 25 * 60;
    sessionStart = null;

    updateTimerDisplay();
    $("#start-timer").innerHTML =
        '<i class="fa-solid fa-play"></i> Start';

    saveData();
    renderAll();

    showMessage("🎉 Focus session completed! Great work!");
}

function addStudyTime(seconds) {
    if (seconds <= 0) return;

    data.studySessions.push({
        date: todayString(),
        seconds
    });

    saveData();
}

$("#start-timer").addEventListener("click", () => {
    if (timerInterval) {
        pauseTimer();
    } else {
        startTimer();
    }
});

$("#reset-timer").addEventListener("click", () => {
    if (timerInterval) {
        pauseTimer();
    }

    remainingSeconds = 25 * 60;
    updateTimerDisplay();

    $("#start-timer").innerHTML =
        '<i class="fa-solid fa-play"></i> Start';
});

/* ---------- STUDY STATISTICS ---------- */

function getTodayStudySeconds() {
    return data.studySessions
        .filter(session => session.date === todayString())
        .reduce((total, session) => total + session.seconds, 0);
}

function getWeekStudySeconds() {
    const today = new Date();
    const start = new Date(today);

    start.setDate(today.getDate() - 6);
    start.setHours(0, 0, 0, 0);

    return data.studySessions
        .filter(session => {
            const sessionDate = new Date(session.date + "T00:00:00");
            return sessionDate >= start && sessionDate <= today;
        })
        .reduce((total, session) => total + session.seconds, 0);
}

function updateDashboard() {
    const completed = data.tasks.filter(task => task.completed).length;
    const activeGoals = data.goals.filter(goal => !goal.completed).length;
    const totalTasks = data.tasks.length;

    const weekSeconds = getWeekStudySeconds();
    const todaySeconds = getTodayStudySeconds();

    const hours = (weekSeconds / 3600).toFixed(1);

    $("#study-hours").textContent = `${hours} hrs`;
    $("#completed-tasks").textContent = completed;
    $("#active-goals").textContent = activeGoals;

    const productivity = totalTasks
        ? Math.round((completed / totalTasks) * 100)
        : 0;

    $("#productivity-score").textContent = `${productivity}%`;

    const dailyGoal = 120 * 60;
    const progress = Math.min(100, Math.round((todaySeconds / dailyGoal) * 100));

    $("#goal-percentage").textContent = `${progress}%`;

    $(".progress-circle").style.background =
        `conic-gradient(#6258e8 ${progress * 3.6}deg, #eeeeF7 0deg)`;

    const todayMinutes = Math.floor(todaySeconds / 60);

    $("#today-study-time").textContent =
        `${todayMinutes} min`;
}

/* ---------- CHARTS ---------- */

let studyChart = null;
let skillChart = null;
let analyticsChart = null;

function getWeeklyChartData() {
    const labels = [];
    const values = [];

    for (let i = 6; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);

        const dateString = todayStringFor(date);

        labels.push(date.toLocaleDateString("en-IN", {
            weekday: "short"
        }));

        const seconds = data.studySessions
            .filter(session => session.date === dateString)
            .reduce((sum, session) => sum + session.seconds, 0);

        values.push(Number((seconds / 3600).toFixed(2)));
    }

    return { labels, values };
}

function todayStringFor(date) {
    const offset = date.getTimezoneOffset() * 60000;
    return new Date(date.getTime() - offset)
        .toISOString()
        .slice(0, 10);
}

function renderCharts() {
    if (typeof Chart === "undefined") return;

    const studyCanvas = $("#studyChart");

    if (studyCanvas) {
        const chartData = getWeeklyChartData();

        if (studyChart) studyChart.destroy();

        studyChart = new Chart(studyCanvas, {
            type: "bar",
            data: {
                labels: chartData.labels,
                datasets: [{
                    label: "Study Hours",
                    data: chartData.values,
                    backgroundColor: "#8273ed",
                    borderRadius: 7,
                    maxBarThickness: 35
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: { font: { size: 10 } },
                        grid: { color: "#f0f0f5" }
                    },
                    x: {
                        ticks: { font: { size: 10 } },
                        grid: { display: false }
                    }
                }
            }
        });
    }

    const skillCanvas = $("#skillChart");

    if (skillCanvas) {
        if (skillChart) skillChart.destroy();

        const technical = data.skills.filter(skill =>
            ["Python", "Java", "JavaScript", "HTML", "CSS", "C", "C++", "SQL"]
                .includes(skill.name)
        ).length;

        const soft = data.skills.length - technical;

        skillChart = new Chart(skillCanvas, {
            type: "doughnut",
            data: {
                labels: ["Technical", "Soft Skills", "Others"],
                datasets: [{
                    data: [
                        technical,
                        soft,
                        data.skills.length === 0 ? 1 : 0
                    ],
                    backgroundColor: ["#8067e8", "#3997e8", "#f1a03d"],
                    borderWidth: 0,
                    hoverOffset: 6
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: "72%",
                plugins: {
                    legend: { display: false }
                }
            }
        });
    }
}

function renderAnalyticsChart() {
    if (typeof Chart === "undefined") return;

    const canvas = $("#analyticsChart");

    if (!canvas) return;

    if (analyticsChart) analyticsChart.destroy();

    const weekly = getWeeklyChartData();

    analyticsChart = new Chart(canvas, {
        type: "line",
        data: {
            labels: weekly.labels,
            datasets: [{
                label: "Study Hours",
                data: weekly.values,
                borderColor: "#6258e8",
                backgroundColor: "rgba(98,88,232,0.12)",
                fill: true,
                tension: 0.4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false
        }
    });
}

/* ---------- PROFILE SETTINGS ---------- */

$("#save-profile").addEventListener("click", () => {
    const name = $("#student-name").value.trim();

    if (!name) {
        showMessage("Please enter your name.");
        return;
    }

    data.profile.name = name;

    saveData();
    updateProfile();

    showMessage("Profile updated successfully!");
});

/* ---------- RENDER EVERYTHING ---------- */

function renderAll() {
    renderTasks();
    renderSkills();
    renderSchedules();
    renderGoals();
    updateDashboard();
    updateProfile();
    renderCharts();
}

/* ---------- INITIALIZATION ---------- */

function initializeApp() {
    updateDate();
    updateTimerDisplay();

    const validPages = [
        "dashboard",
        "skills",
        "planner",
        "tasks",
        "timer",
        "goals",
        "analytics",
        "settings"
    ];

    const requestedPage = window.location.hash.replace("#", "");

    renderAll();

    if (validPages.includes(requestedPage)) {
        navigateTo(requestedPage);
    } else {
        navigateTo("dashboard");
    }
}

initializeApp();
