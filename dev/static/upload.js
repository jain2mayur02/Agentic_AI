const fileInput = document.getElementById("fileInput");
const selectFileBtn = document.getElementById("selectFileBtn");
const uploadBtn = document.getElementById("uploadBtn");
const selectedFileName = document.getElementById("selectedFileName");
const progressContainer = document.getElementById("progressContainer");
const progressBar = document.getElementById("progressBar");
const progressText = document.getElementById("progressText");
const messageArea = document.getElementById("messageArea");
const retryBtn = document.getElementById("retryBtn");

const MAX_FILE_SIZE = 50 * 1024 * 1024;
let selectedFile = null;

function clearMessages() {
    messageArea.textContent = "";
    messageArea.className = "message-area";
}

function showError(message) {
    messageArea.textContent = message;
    messageArea.className = "message-area error";
}

function showSuccess(message) {
    messageArea.textContent = message;
    messageArea.className = "message-area success";
}

function resetSelection(preserveProgress = false) {
    selectedFile = null;
    fileInput.value = "";
    selectedFileName.textContent = "";
    uploadBtn.disabled = false;
    retryBtn.hidden = true;
    if (!preserveProgress) {
        progressContainer.hidden = true;
        progressBar.value = 0;
        progressText.textContent = "0%";
    }
}

function formatIstTimestamp(date) {
    const formatted = new Intl.DateTimeFormat("en-IN", {
        dateStyle: "medium",
        timeStyle: "medium",
        timeZone: "Asia/Kolkata"
    }).format(date);
    return `${formatted} IST`;
}

function handleFileChange() {
    clearMessages();
    const file = fileInput.files[0];
    selectedFile = file || null;
    retryBtn.hidden = true;
    progressContainer.hidden = true;
    progressBar.value = 0;
    progressText.textContent = "0%";

    if (!file) {
        resetSelection();
        return;
    }

    selectedFileName.textContent = `Selected: ${file.name}`;
    uploadBtn.disabled = false;
}

function uploadFile(file) {
    const formData = new FormData();
    formData.append("file", file);

    const xhr = new XMLHttpRequest();
    progressContainer.hidden = false;
    progressBar.value = 0;
    progressText.textContent = "0%";
    uploadBtn.disabled = true;
    retryBtn.hidden = true;

    xhr.upload.onprogress = function (event) {
        if (event.lengthComputable) {
            const percent = Math.max(0, Math.min(100, Math.round(
                event.loaded / event.total * 100
            )));
            progressBar.value = percent;
            progressText.textContent = `${percent}%`;
        }
    };

    xhr.upload.onload = function () {
        progressBar.value = 100;
        progressText.textContent = "100%";
    };

    xhr.onload = function () {
        if (xhr.status >= 200 && xhr.status < 300) {
            const timestamp = formatIstTimestamp(new Date());
            showSuccess(`File uploaded successfully: ${file.name}. Uploaded at ${timestamp}`);
            resetSelection(true);
            return;
        }

        progressContainer.hidden = true;
        showError("Upload failed. Please try again.");
        retryBtn.hidden = true;
        uploadBtn.disabled = false;
    };

    xhr.onerror = function () {
        progressContainer.hidden = true;
        showError("Upload failed due to network error.");
        retryBtn.hidden = false;
        uploadBtn.disabled = false;
    };

    xhr.open("POST", "/upload");
    xhr.send(formData);
}

function handleUpload() {
    if (!selectedFile) {
        showError("No file selected");
        return;
    }

    if (!selectedFile.name.toLowerCase().endsWith(".pdf") || selectedFile.type !== "application/pdf") {
        showError("Only PDF files are allowed");
        return;
    }

    if (selectedFile.size > MAX_FILE_SIZE) {
        showError("File size exceeds the 50 MB limit");
        return;
    }

    clearMessages();
    uploadFile(selectedFile);
}

function handleRetry() {
    if (!selectedFile) {
        showError("No file selected");
        return;
    }
    clearMessages();
    uploadFile(selectedFile);
}

selectFileBtn.addEventListener("click", () => fileInput.click());
fileInput.addEventListener("change", handleFileChange);
uploadBtn.addEventListener("click", handleUpload);
retryBtn.addEventListener("click", handleRetry);
