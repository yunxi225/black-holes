"use strict";
const get = (id) => document.getElementById(id);
const query = get("paper-query");
if (query) {
  const topic = get("paper-topic"), level = get("paper-level");
  const rows = [...document.querySelectorAll("[data-paper]")];
  const filter = () => {
    const words = query.value.toLowerCase().trim();
    let visible = 0;
    for (const row of rows) {
      row.hidden = !(row.dataset.query.toLowerCase().includes(words) &&
        (!topic.value || topic.value === row.dataset.topic) &&
        (!level.value || level.value === row.dataset.level));
      if (!row.hidden) visible++;
    }
    get("paper-count").textContent = "显示 " + visible + " / " + rows.length + " 篇";
  };
  query.addEventListener("input", filter);
  topic.addEventListener("change", filter);
  level.addEventListener("change", filter);
  filter();
}

const tasks = [...document.querySelectorAll("[data-study-id]")];
if (tasks.length) {
  const key = "gaia-research-study-v1:" + new URL("../", location.href).pathname;
  const ids = new Set(tasks.map(task => task.dataset.studyId));
  const message = get("study-message");
  let completed = new Set();
  const validate = (data) => {
    if (!data || data.schema !== 1 || !Array.isArray(data.completed) ||
        data.completed.length > 1000 || data.completed.some(id => typeof id !== "string")) {
      throw new Error("无法识别学习进度格式。");
    }
    return new Set(data.completed.filter(id => ids.has(id)));
  };
  const snapshot = () => ({schema: 1, completed: [...completed].sort()});
  const update = () => {
    for (const task of tasks) task.checked = completed.has(task.dataset.studyId);
  };
  const save = () => {
    try {
      localStorage.setItem(key, JSON.stringify(snapshot()));
      return true;
    } catch {
      message.textContent = "无法保存到浏览器。请导出 JSON 保留本次状态。";
      return false;
    }
  };
  try {
    const stored = localStorage.getItem(key);
    if (stored) completed = validate(JSON.parse(stored));
  } catch {
    message.textContent = "无法读取浏览器记录。可通过导入 JSON 恢复。";
  }
  update();
  for (const task of tasks) {
    task.addEventListener("change", () => {
      if (task.checked) completed.add(task.dataset.studyId);
      else completed.delete(task.dataset.studyId);
      if (save()) message.textContent = "已保存到此浏览器。";
    });
  }
  get("study-export").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(snapshot(), null, 2)], {type:"application/json"});
    const url = URL.createObjectURL(blob), link = document.createElement("a");
    link.href = url;
    link.download = "gaia-study-progress.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  get("study-import").addEventListener("change", async (event) => {
    const file = event.target.files[0];
    if (!file) return;
    try {
      if (file.size > 65536) throw new Error("进度文件过大。");
      completed = validate(JSON.parse(await file.text()));
      update();
      if (save()) message.textContent = "已导入 " + completed.size + " 项。";
    } catch {
      message.textContent = "未导入。请使用本站导出的 JSON。";
    } finally {
      event.target.value = "";
    }
  });
}
