"use strict";
const find = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const byId = id => document.getElementById(id);
const element = (tag, text) => {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  return node;
};

// Часы и навигация работают на каждой странице.
function tick() {
  byId("clock").textContent = new Date().toLocaleTimeString("ru-RU");
}
tick();
setInterval(tick, 1000);
const burger = byId("burger");
function setMenu(open) {
  burger.setAttribute("aria-expanded", String(open));
}
burger.addEventListener("click", () => setMenu(burger.ariaExpanded !== "true"));
document.addEventListener("keydown", event => {
  if (event.key === "Escape") setMenu(false);
});
all("[data-open]").forEach(button => {
  button.addEventListener("click", () => {
    setMenu(false);
    byId(button.dataset.open).showModal();
  });
});
all(".close").forEach(button => {
  button.addEventListener("click", () => button.closest("dialog").close());
});

// Если хранилище отключено, интерфейс остаётся доступным.
function load(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem("mk." + key)) ?? fallback;
  } catch { return fallback; }
}
function save(key, value) {
  try {
    localStorage.setItem("mk." + key, JSON.stringify(value));
    return true;
  } catch { return false; }
}
document.body.classList.toggle("light", load("light", false));
byId("theme").addEventListener("click", () => {
  save("light", document.body.classList.toggle("light"));
});

// Биография, добавление друга и расписание.
all("[data-toggle]").forEach(button => {
  const block = byId(button.dataset.toggle);
  const title = button.textContent.trim();
  button.addEventListener("click", () => {
    block.hidden = !block.hidden;
    button.ariaExpanded = String(!block.hidden);
    button.textContent = block.hidden ? title :
      title === "Добавить друга" ? "Отмена" : title.replace("Показать","Скрыть");
    if (!block.hidden) {
      block.scrollIntoView({block:"nearest"});
      block.querySelector("input")?.focus({preventScroll:true});
    }
  });
});

// Сообщения под полями. GitHub Pages обслуживает только статические файлы.
function check(field) {
  let error = "";
  const value = field.value.trim();
  if (field.validity.valueMissing || (field.required && !value)) {
    error = ["checkbox","radio"].includes(field.type)
      ? "Подтверди выбор." : "Заполни поле.";
  } else if (field.validity.typeMismatch) error = "Проверь адрес электронной почты.";
  else if (value.length < field.minLength) error = "Минимум символов — " + field.minLength + ".";
  else if (!field.validity.valid) error = "Проверь значение поля.";
  else if (field.name === "repeat" && field.value !== field.form.elements.password.value)
    error = "Пароли не совпадают.";
  else if (field.type === "file" && field.files.length) {
    const file = field.files[0];
    if (!["image/jpeg","image/png"].includes(file.type) || file.size > 5242880)
      error = "Выбери JPG или PNG размером до 5 МБ.";
  }
  field.setAttribute("aria-invalid", String(Boolean(error)));
  byId(field.getAttribute("aria-describedby")).textContent = error;
  return !error;
}
const birth = find('[name="birthday"]');
if (birth) birth.max = new Date().toLocaleDateString("sv-SE");
all("#feedback, #subscribe, #register").forEach(form => {
  const fields = [...form.querySelectorAll("input,select,textarea")];
  const result = form.querySelector("output");
  form.noValidate = true;
  fields.forEach(field => {
    const id = form.id + "-" + field.name;
    if (!byId(id)) {
      const note = element("span");
      note.className = "error";
      note.id = id;
      note.setAttribute("role","alert");
      (field.closest("fieldset") || field.parentElement).append(note);
    }
    field.setAttribute("aria-describedby", id);
    field.addEventListener("input", () => {
      result.textContent = "";
      if (field.type === "radio") fields.filter(f => f.type === "radio").forEach(check);
      else if (field.getAttribute("aria-invalid") === "true") check(field);
      if (field.name === "password" && form.elements.repeat.value) check(form.elements.repeat);
    });
  });
  form.addEventListener("submit", event => {
    event.preventDefault();
    const wrong = fields.filter(f => !check(f));
    if (wrong.length) return wrong[0].focus();
    result.textContent = "Проверка пройдена. В учебном режиме данные остаются на устройстве.";
    form.reset();
  });
});

// Друзья. Пользовательский текст вставляется через textContent.
byId("newfriend")?.addEventListener("submit", event => {
  event.preventDefault();
  const form = event.currentTarget;
  const name = form.elements.friend.value.trim();
  if (!name) {
    form.querySelector("output").textContent = "Введи имя друга.";
    return;
  }
  const card = element("article");
  card.className = "card";
  const remove = element("button","Удалить");
  remove.addEventListener("click", () => card.remove());
  card.append(element("h3",name),element("p","Новый друг"),remove);
  byId("friendlist").append(card);
  form.reset();
  form.querySelector("output").textContent = "";
  find('[data-toggle="newfriend"]').click();
  card.scrollIntoView({block:"nearest"});
});
byId("copy")?.addEventListener("click", async () => {
  const contacts = find("#contacts tbody").innerText;
  try {
    await navigator.clipboard.writeText(contacts);
    byId("copied").textContent = "Учебные контакты скопированы.";
  } catch { byId("copied").textContent = contacts; }
});

// Галерея с переходом от последнего кадра к первому.
const thumbs = all(".thumbs button");
let slide = 0;
function showSlide(index) {
  slide = (index + thumbs.length) % thumbs.length;
  const current = thumbs[slide];
  byId("slide").src = current.firstElementChild.src;
  byId("slide").alt = current.firstElementChild.alt;
  byId("caption").textContent = current.dataset.caption;
  byId("number").textContent = "0" + (slide + 1) + " / 0" + thumbs.length;
  thumbs.forEach((button,i) => button.ariaPressed = String(i === slide));
}
thumbs.forEach((button,i) => button.addEventListener("click", () => showSlide(i)));
byId("next")?.addEventListener("click", () => showSlide(slide + 1));
byId("prev")?.addEventListener("click", () => showSlide(slide - 1));

// Список дел сохраняется только в текущем браузере.
const tasks = byId("tasks");
if (tasks) {
  const saved = load("tasks", []);
  const list = Array.isArray(saved) ? saved.filter(t => typeof t?.text === "string") : [];
  function renderTasks() {
    const items = byId("items");
    items.replaceChildren();
    list.forEach((task,i) => {
      const row = element("li");
      row.className = "row";
      const label = element("label");
      const box = element("input");
      box.type = "checkbox";
      box.checked = Boolean(task.done);
      box.addEventListener("change", () => {
        task.done = box.checked;
        updateCount();
      });
      const remove = element("button","Удалить");
      remove.addEventListener("click", () => {
        list.splice(i,1);
        renderTasks();
      });
      label.append(box,task.text);
      row.append(label,remove);
      items.append(row);
    });
    updateCount();
  }
  function updateCount() {
    const done = list.filter(t => t.done).length;
    byId("count").textContent = list.length ? "Выполнено " + done + " из " + list.length : "Пока нет задач";
    tasks.querySelector("output").textContent = save("tasks",list) ? "" :
      "Хранилище отключено. Задачи доступны до перезагрузки.";
  }
  tasks.addEventListener("submit", event => {
    event.preventDefault();
    const text = tasks.elements.task.value.trim();
    if (!text) {
      tasks.querySelector("output").textContent = "Введи текст задачи.";
      return;
    }
    list.push({text,done:false});
    tasks.reset();
    renderTasks();
  });
  renderTasks();
}

// Схема использует относительные координаты и не требует сетевого API.
const map = byId("map");
if (map) {
  let x = 50, y = 50;
  const clamp = n => Math.round(Math.max(0, Math.min(100,n)));
  function move(a,b) {
    x = clamp(a);
    y = clamp(b);
    byId("pin").style.left = x + "%";
    byId("pin").style.top = y + "%";
    byId("coords").textContent = "X = " + x + "%, Y = " + y + "%";
  }
  map.addEventListener("click", event => {
    if (!event.detail) return move(50,50);
    const rect = map.getBoundingClientRect();
    move(100*(event.clientX-rect.left)/rect.width,100*(event.clientY-rect.top)/rect.height);
  });
  map.addEventListener("keydown", event => {
    const delta = {ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[event.key];
    if (delta) {
      event.preventDefault();
      move(x+delta[0], y+delta[1]);
    }
  });
}

// В каждом tbody один день. Заголовок переносится к первой видимой паре.
const normalize = s => s.toLowerCase().replaceAll("ё","е").replaceAll("a","а");
byId("search")?.addEventListener("input", event => {
  const query = normalize(event.target.value.trim());
  let total = 0;
  all("#lessons tbody").forEach(group => {
    const day = group.querySelector("th");
    const rows = [...group.rows];
    const visible = rows.filter(row => {
      const parts = [day.firstChild.textContent,day.lastChild.textContent,...[...row.querySelectorAll("td")].map(cell => cell.textContent)];
      row.hidden = !normalize(parts.join(" ")).includes(query);
      return !row.hidden;
    });
    if (visible.length) {
      visible[0].prepend(day);
      day.rowSpan = visible.length;
    }
    total += visible.length;
  });
  byId("total").textContent = total ? "Занятий — " + total : "Занятий не найдено";
});

// Демо мониторинга. Данные не относятся к реальному устройству.
let limit = 80;
let readings = [];
function metrics(refresh) {
  const area = byId("metrics");
  area.replaceChildren();
  ["Процессор","Память","Диск"].forEach((name,i) => {
    if (refresh) readings[i] = Math.floor(Math.random()*91)+5;
    const value = readings[i];
    const row = element("p",name);
    const text = element("strong",value + (value >= limit ? "% · Высокая нагрузка" : "% · Норма"));
    text.classList.toggle("warn",value >= limit);
    row.append(text);
    area.append(row);
  });
}
byId("update").addEventListener("click", () => metrics(true));
byId("settings").addEventListener("submit", event => {
  event.preventDefault();
  limit = Number(byId("limit").value);
  metrics(false);
  find("#settings output").textContent = "Новый порог — " + limit + "%";
});
metrics(true);

// Проявляем только блоки, которые изначально находятся ниже экрана.
if ("IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.remove("waiting");
        observer.unobserve(entry.target);
      }
    }
  });
  all(".center section, .side, .banner").forEach(node => {
    if (node.getBoundingClientRect().top >= innerHeight) {
      node.classList.add("reveal","waiting");
      observer.observe(node);
    }
  });
}
