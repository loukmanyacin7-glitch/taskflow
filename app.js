const colors = [
  { name: "Personnel", dot: "#86a0ff", bg: "#edf1ff", color: "#6682ed" },
  { name: "Travail", dot: "#efad79", bg: "#fff1e7", color: "#ca7f4c" },
  { name: "Santé", dot: "#65b89a", bg: "#edf8f2", color: "#658b77" }
];

const today = new Date();
const isoToday = [
  today.getFullYear(),
  String(today.getMonth() + 1).padStart(2, "0"),
  String(today.getDate()).padStart(2, "0")
].join("-");

let projects = JSON.parse(localStorage.getItem("taskflow-projects")) || colors;
let tasks = JSON.parse(localStorage.getItem("taskflow-tasks")) || [
  { id: 1, title: "Préparer la présentation client", project: "Travail", date: isoToday, priority: "high", completed: false },
  { id: 2, title: "Faire 30 minutes de sport", project: "Santé", date: isoToday, priority: "medium", completed: true },
  { id: 3, title: "Planifier les objectifs du mois", project: "Personnel", date: isoToday, priority: "medium", completed: false },
  { id: 4, title: "Réviser les documents du projet", project: "Travail", date: isoToday, priority: "low", completed: false }
];

let currentView = "overview";
let currentProject = null;
let searchValue = "";
let taskFilter = "all";

const taskList = document.querySelector("#task-list");
const taskDialog = document.querySelector("#task-dialog");
const projectDialog = document.querySelector("#project-dialog");
const pricingDialog = document.querySelector("#pricing-dialog");

function save() {
  localStorage.setItem("taskflow-projects", JSON.stringify(projects));
  localStorage.setItem("taskflow-tasks", JSON.stringify(tasks));
}

function projectStyle(name) {
  return projects.find(project => project.name === name) || { name, dot: "#86a0ff", bg: "#edf1ff", color: "#6682ed" };
}

function renderProjects() {
  const list = document.querySelector("#project-list");
  list.innerHTML = projects.map(project => `
    <button class="project-link ${currentProject === project.name ? "active" : ""}" type="button" data-project="${escapeHtml(project.name)}">
      <span class="project-dot" style="--dot:${project.dot}"></span>
      <span>${escapeHtml(project.name)}</span>
    </button>
  `).join("");

  document.querySelector("#project-select").innerHTML =
    projects.map(project => `<option value="${escapeHtml(project.name)}">${escapeHtml(project.name)}</option>`).join("");

  document.querySelectorAll(".project-link").forEach(button => {
    button.addEventListener("click", () => {
      currentView = "project";
      currentProject = button.dataset.project;
      document.querySelectorAll(".nav-item").forEach(item => item.classList.remove("active"));
      document.querySelector("#page-title").textContent = currentProject;
      document.querySelector("#list-title").textContent = currentProject;
      render();
    });
  });
}

function filteredTasks() {
  let result = [...tasks];
  if (currentView === "today") result = result.filter(task => task.date === isoToday);
  if (currentView === "project" && currentProject) result = result.filter(task => task.project === currentProject);
  if (taskFilter === "pending") result = result.filter(task => !task.completed);
  if (taskFilter === "completed") result = result.filter(task => task.completed);
  if (searchValue) {
    result = result.filter(task => task.title.toLowerCase().includes(searchValue));
  }
  return result;
}

function formatDate(value) {
  const date = new Date(`${value}T12:00:00`);
  if (value === isoToday) return "Aujourd'hui";
  return new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short" }).format(date);
}

function renderTasks() {
  const result = filteredTasks();
  if (!result.length) {
    taskList.innerHTML = '<div class="empty"><div><strong>Aucune tâche</strong><br><small>Profitez-en pour ajouter une nouvelle tâche.</small></div></div>';
    return;
  }

  taskList.innerHTML = result.map(task => {
    const style = projectStyle(task.project);
    return `
      <div class="task ${task.completed ? "completed" : ""}" data-id="${task.id}">
        <button class="task-check" type="button" aria-label="${task.completed ? "Marquer comme active" : "Marquer comme terminée"}">
          ${task.completed ? '<svg viewBox="0 0 16 16"><path d="m3 8 3 3 7-7"/></svg>' : ""}
        </button>
        <div>
          <div class="task-title">${escapeHtml(task.title)}</div>
          <div class="task-meta"><span>${formatDate(task.date)}</span></div>
        </div>
        <div class="task-project" style="--project-bg:${style.bg};--project-color:${style.color}">
          <i></i>${escapeHtml(task.project)}
        </div>
        <span class="priority ${task.priority}">${task.priority === "high" ? "Élevée" : task.priority === "low" ? "Basse" : "Moyenne"}</span>
        <button class="task-menu" type="button" aria-label="Supprimer la tâche" title="Supprimer">×</button>
      </div>
    `;
  }).join("");

  taskList.querySelectorAll(".task-check").forEach(button => {
    button.addEventListener("click", () => {
      const task = tasks.find(item => item.id === Number(button.closest(".task").dataset.id));
      task.completed = !task.completed;
      save();
      render();
    });
  });
  taskList.querySelectorAll(".task-menu").forEach(button => {
    button.addEventListener("click", () => {
      const id = Number(button.closest(".task").dataset.id);
      tasks = tasks.filter(task => task.id !== id);
      save();
      render();
    });
  });
}

function escapeHtml(value) {
  const div = document.createElement("div");
  div.textContent = value;
  return div.innerHTML;
}

function renderStats() {
  const completed = tasks.filter(task => task.completed).length;
  const pending = tasks.length - completed;
  const percent = tasks.length ? Math.round(completed / tasks.length * 100) : 0;
  document.querySelector("#completed-stat").textContent = completed;
  document.querySelector("#pending-stat").textContent = pending;
  document.querySelector("#project-stat").textContent = projects.length;
  document.querySelector("#today-count").textContent = tasks.filter(task => task.date === isoToday && !task.completed).length;
  document.querySelector("#progress-value").textContent = `${percent}%`;
  document.querySelector("#progress-ring").style.background =
    `conic-gradient(var(--primary) ${percent}%, #e9edf5 ${percent}%`;
}

function render() {
  renderProjects();
  renderTasks();
  renderStats();
}

document.querySelector("#date-label").textContent =
  new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long" }).format(today);

document.querySelector("#new-task").addEventListener("click", () => {
  const dateInput = taskDialog.querySelector('[name="date"]');
  dateInput.value = isoToday;
  taskDialog.showModal();
});
taskDialog.querySelector(".dialog-close").addEventListener("click", () => taskDialog.close());
taskDialog.querySelector(".cancel-button").addEventListener("click", () => taskDialog.close());
taskDialog.querySelector("#task-form").addEventListener("submit", event => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  tasks.unshift({
    id: Date.now(),
    title: form.get("title").trim(),
    project: form.get("project"),
    date: form.get("date"),
    priority: form.get("priority"),
    completed: false
  });
  save();
  taskDialog.close();
  event.currentTarget.reset();
  render();
});

document.querySelector("#add-project").addEventListener("click", () => projectDialog.showModal());
projectDialog.querySelector(".project-close").addEventListener("click", () => projectDialog.close());
projectDialog.querySelector(".project-cancel").addEventListener("click", () => projectDialog.close());
projectDialog.querySelector("#project-form").addEventListener("submit", event => {
  event.preventDefault();
  const name = new FormData(event.currentTarget).get("name").trim();
  if (!name) return;
  if (projects.some(project => project.name.toLocaleLowerCase() === name.toLocaleLowerCase())) {
    alert("Un projet porte déjà ce nom.");
    return;
  }
  const palette = [
    ["#86a0ff", "#edf1ff", "#6682ed"],
    ["#efad79", "#fff1e7", "#ca7f4c"],
    ["#65b89a", "#edf8f2", "#658b77"]
  ][projects.length % 3];
  projects.push({ name, dot: palette[0], bg: palette[1], color: palette[2] });
  save();
  projectDialog.close();
  event.currentTarget.reset();
  render();
});

document.querySelector("#open-pricing").addEventListener("click", () => pricingDialog.showModal());
pricingDialog.querySelector(".pricing-close").addEventListener("click", () => pricingDialog.close());
pricingDialog.querySelectorAll(".plan-button").forEach(button => {
  button.addEventListener("click", () => {
    if (button.dataset.plan === "Gratuit") {
      pricingDialog.close();
      return;
    }
    alert(`Le forfait ${button.dataset.plan} sera activé après la configuration du paiement sécurisé.`);
  });
});

document.querySelectorAll(".nav-item[data-view]").forEach(button => {
  button.addEventListener("click", () => {
    currentView = button.dataset.view;
    currentProject = null;
    document.querySelectorAll(".nav-item").forEach(item => item.classList.remove("active"));
    button.classList.add("active");
    document.querySelector("#page-title").textContent =
      currentView === "today" ? "Aujourd'hui" : currentView === "projects" ? "Mes projets" : "Bonjour, Loukmane";
    document.querySelector("#list-title").textContent =
      currentView === "today" ? "Tâches du jour" : currentView === "projects" ? "Tous les projets" : "Mes tâches";
    document.querySelector("#list-subtitle").textContent =
      currentView === "today" ? "Votre priorité du moment" : "Organisez votre journée";
    render();
  });
});

document.querySelector("#search").addEventListener("input", event => {
  searchValue = event.target.value.trim().toLocaleLowerCase();
  renderTasks();
});

document.querySelector("#filter-button").addEventListener("click", () => {
  taskFilter = taskFilter === "all" ? "pending" : taskFilter === "pending" ? "completed" : "all";
  document.querySelector("#filter-button").lastChild.textContent =
    taskFilter === "all" ? "Toutes" : taskFilter === "pending" ? "En cours" : "Terminées";
  renderTasks();
});

document.querySelector("#theme-toggle").addEventListener("click", () => {
  document.body.classList.toggle("dark");
  localStorage.setItem("taskflow-theme", document.body.classList.contains("dark") ? "dark" : "light");
});

document.querySelector(".mobile-menu").addEventListener("click", () => {
  document.querySelector(".sidebar").classList.toggle("open");
});

document.addEventListener("keydown", event => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    document.querySelector("#search").focus();
  }
});

if (localStorage.getItem("taskflow-theme") === "dark") document.body.classList.add("dark");
render();

if (new URLSearchParams(window.location.search).get("action") === "new-task") {
  document.querySelector("#new-task").click();
}

let installPrompt = null;
const installDialog = document.querySelector("#install-dialog");
const installButton = document.querySelector("#install-app");
installButton.addEventListener("click", async () => {
  if (!installPrompt) {
    installDialog.showModal();
    return;
  }
  installPrompt.prompt();
  await installPrompt.userChoice;
  installPrompt = null;
  installButton.hidden = true;
});
installDialog.querySelector(".install-close").addEventListener("click", () => installDialog.close());
window.addEventListener("beforeinstallprompt", event => {
  event.preventDefault();
  installPrompt = event;
  installButton.hidden = false;
});
window.addEventListener("appinstalled", () => {
  installPrompt = null;
  installButton.hidden = true;
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(error => {
      console.error("TaskFlow: impossible d'activer le mode hors ligne.", error);
    });
  });
}
