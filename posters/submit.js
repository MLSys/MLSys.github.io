// Only the upload endpoint is available from the course website. The TA dashboard
// serves all downloads separately and requires the teaching assistant's login.
const endpoint = "https://mlsys-2026-poster-day.auralfluke64.chatgpt.site/api/posters";
const byId = id => document.getElementById(id);
const form = byId("poster-form");
const fields = byId("poster-fields");
const button = byId("submit-poster");
const picker = byId("poster-file");
const drop = byId("file-drop");
const updatePanel = byId("replace-poster");
const classInput = byId("class-code");
const editInput = byId("edit-code");
let file = null;
let uploading = false;
let lastCode = "";
const pendingCodes = new Map();

function stored(key) {
  try { return sessionStorage.getItem("mlsys.posters." + key) || ""; }
  catch { return ""; }
}
function remember(key, value) {
  try { sessionStorage.setItem("mlsys.posters." + key, value); }
  catch { /* The receipt can also be saved manually. */ }
}
function showError(message) {
  const error = byId("form-error");
  error.textContent = message;
  error.hidden = !message;
}
function useClassLink() {
  const code = new URLSearchParams(location.hash.slice(1)).get("k") || stored("class");
  classInput.value = code;
  byId("class-field").hidden = Boolean(code);
  classInput.required = !code;
}
function sizeLabel(bytes) {
  return bytes < 1024 * 1024 ? Math.max(1, Math.round(bytes / 1024)) + " KB" : (bytes / 1024 / 1024).toFixed(1) + " MB";
}
function selectFile(next) {
  file = null;
  showError("");
  if (next && /\.pdf$/i.test(next.name) && next.size > 0 && next.size <= 50 * 1024 * 1024) {
    file = next;
  } else if (next) {
    picker.value = "";
    showError("Choose a PDF no larger than 50 MB.");
  }
  byId("file-name").textContent = file ? file.name : "Choose a PDF";
  byId("file-hint").textContent = file ? sizeLabel(file.size) + " · Choose another file" : "or drag and drop it here";
}
function setProgress(percent) {
  byId("upload-progress").value = percent;
  byId("upload-label").textContent = percent === 100 ? "Checking and saving your PDF…" : "Uploading " + percent + "%";
}
function sendFile(pdf, info, classCode, editCode) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", endpoint);
    xhr.withCredentials = false;
    xhr.setRequestHeader("Content-Type", "application/pdf");
    xhr.setRequestHeader("X-Poster-Info", encodeURIComponent(JSON.stringify(info)));
    xhr.setRequestHeader("X-Poster-Class", classCode);
    xhr.setRequestHeader("X-Poster-Edit", editCode);
    xhr.setRequestHeader("X-Poster-Size", String(pdf.size));
    xhr.timeout = 10 * 60 * 1000;
    xhr.responseType = "json";
    xhr.upload.onprogress = e => { if (e.lengthComputable) setProgress(Math.round(e.loaded / e.total * 100)); };
    xhr.onerror = () => reject(new Error("Could not reach the upload service. Keep this page open and try again."));
    xhr.ontimeout = () => reject(new Error("The upload timed out. Check your connection and try again."));
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300 && xhr.response?.poster) return resolve(xhr.response.poster);
      const problem = new Error(xhr.response?.error || "The upload did not finish. Please try again.");
      problem.status = xhr.status;
      reject(problem);
    };
    xhr.send(pdf);
  });
}
function showReceipt(poster, code) {
  lastCode = code;
  byId("receipt-title").textContent = poster.title;
  byId("receipt-student").textContent = poster.studentName + " · " + poster.studentId;
  const time = new Intl.DateTimeFormat("en-GB", {month:"short", day:"numeric", hour:"2-digit", minute:"2-digit", timeZone:"Asia/Shanghai"}).format(new Date(poster.updatedAt));
  byId("receipt-version").textContent = "Version " + poster.version + " · " + sizeLabel(poster.size) + " · " + time + " (Beijing time)";
  byId("receipt-code").value = code;
  byId("copy-result").textContent = "";
  form.hidden = true;
  byId("poster-receipt").hidden = false;
  byId("poster-heading").textContent = "Poster received";
  byId("poster-heading").focus();
}
useClassLink();
window.addEventListener("hashchange", useClassLink);
picker.addEventListener("change", () => selectFile(picker.files[0]));
drop.addEventListener("dragover", e => { e.preventDefault(); if (!uploading) drop.classList.add("is-dragging"); });
drop.addEventListener("dragleave", () => drop.classList.remove("is-dragging"));
drop.addEventListener("drop", e => {
  e.preventDefault();
  drop.classList.remove("is-dragging");
  if (uploading) return;
  if (e.dataTransfer.files.length !== 1) return showError("Choose one poster PDF at a time.");
  selectFile(e.dataTransfer.files[0]);
});
updatePanel.addEventListener("toggle", () => {
  editInput.required = updatePanel.open;
  button.textContent = updatePanel.open ? "Submit revised poster" : "Submit poster";
});
button.disabled = false;
form.addEventListener("submit", async e => {
  e.preventDefault();
  if (uploading) return;
  showError("");
  const info = {
    studentId: byId("student-id").value.trim().normalize("NFKC").toUpperCase(),
    studentName: byId("student-name").value.trim(),
    title: byId("poster-title").value.trim(),
  };
  const classCode = classInput.value.trim();
  if (!classCode) { byId("class-field").hidden = false; classInput.focus(); return showError("Enter the class code from your TA."); }
  if (!file) { picker.focus(); return showError("Choose the PDF you would like to print."); }
  const key = "edit." + info.studentId;
  let code = updatePanel.open ? editInput.value.trim().toLowerCase() : (pendingCodes.get(key) || stored(key));
  if (!code && !updatePanel.open) code = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2,"0")).join("");
  if (!/^[a-f0-9]{32}$/.test(code)) return showError("Enter the 32-character edit code from your receipt.");
  pendingCodes.set(key, code);
  if (!updatePanel.open) remember(key, code);
  uploading = true;
  fields.disabled = button.disabled = true;
  byId("upload-state").hidden = false;
  setProgress(0);
  try {
    const poster = await sendFile(file, info, classCode, code);
    remember(key, code);
    remember("class", classCode);
    showReceipt(poster, code);
  } catch (err) {
    if (err.status === 409) updatePanel.open = true;
    if (err.status === 403) { byId("class-field").hidden = false; classInput.required = true; }
    showError(err.message || "The upload did not finish. Please try again.");
  } finally {
    uploading = false;
    fields.disabled = button.disabled = false;
    byId("upload-state").hidden = true;
  }
});
byId("copy-code").addEventListener("click", async () => {
  try { await navigator.clipboard.writeText(lastCode); byId("copy-result").textContent = "Edit code copied."; }
  catch { byId("receipt-code").focus(); byId("receipt-code").select(); byId("copy-result").textContent = "Select and copy your edit code above."; }
});
byId("revise-poster").addEventListener("click", () => {
  byId("poster-receipt").hidden = true;
  form.hidden = false;
  byId("poster-heading").textContent = "Submission details";
  updatePanel.open = true;
  editInput.value = lastCode;
  picker.value = "";
  selectFile(null);
  picker.focus();
});
