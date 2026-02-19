const { invoke } = window.__TAURI__.core;
const { open } = window.__TAURI__.dialog;

let selectedPath = "";
let filesToProcess = [];

async function selectFolder() {
    try {
        const selected = await open({
            directory: true,
            multiple: false,
            title: "Selecciona la carpeta a escanear"
        });
        if (selected) {
            selectedPath = selected;
            document.getElementById("path-display").value = selected;
        }
    } catch (err) {
        console.error(err);
        showStatus("Error al seleccionar carpeta: " + err);
    }
}

async function scanFiles() {
    const dateInput = document.getElementById("date-input").value;
    if (!selectedPath) {
        showStatus("Por favor, selecciona una ubicación.");
        return;
    }
    if (!dateInput) {
        showStatus("Por favor, selecciona una fecha.");
        return;
    }

    const beforeTimestamp = Math.floor(new Date(dateInput).getTime() / 1000);
    showStatus("Escaneando...");

    try {
        const files = await invoke("get_old_files", { 
            path: selectedPath, 
            beforeTimestamp 
        });
        
        filesToProcess = files;
        renderTable(files);
        
        if (files.length === 0) {
            showStatus("No se encontraron archivos anteriores a esa fecha.");
            document.getElementById("table-container").style.display = "none";
            document.getElementById("actions-panel").style.display = "none";
        } else {
            showStatus(`Se encontraron ${files.length} archivos.`);
            document.getElementById("table-container").style.display = "block";
            document.getElementById("actions-panel").style.display = "flex";
        }
    } catch (err) {
        console.error(err);
        showStatus("Error al escanear: " + err);
    }
}

function renderTable(files) {
    const body = document.getElementById("files-body");
    body.innerHTML = "";

    files.forEach(file => {
        const tr = document.createElement("tr");
        
        const date = new Date(file.modified * 1000).toLocaleString();
        const size = formatSize(file.size);

        tr.innerHTML = `
            <td>${file.name}</td>
            <td>${size}</td>
            <td>${date}</td>
            <td class="col-path" title="${file.path}">${file.path}</td>
        `;
        body.appendChild(tr);
    });
}

function formatSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

async function deleteFiles() {
    if (filesToProcess.length === 0) return;

    const confirmed = await window.confirm(`¿Estás seguro de que quieres borrar ${filesToProcess.length} archivos?`);
    if (!confirmed) return;

    showStatus("Borrando archivos...");
    try {
        const paths = filesToProcess.map(f => f.path);
        await invoke("delete_files", { paths });
        showStatus("Archivos borrados con éxito.");
        filesToProcess = [];
        document.getElementById("files-body").innerHTML = "";
        document.getElementById("table-container").style.display = "none";
        document.getElementById("actions-panel").style.display = "none";
    } catch (err) {
        console.error(err);
        showStatus("Error al borrar: " + err);
    }
}

function showStatus(msg) {
    document.getElementById("status").textContent = msg;
}

document.getElementById("select-folder").addEventListener("click", selectFolder);
document.getElementById("scan-btn").addEventListener("click", scanFiles);
document.getElementById("delete-btn").addEventListener("click", deleteFiles);

// Set default date to today
document.getElementById("date-input").valueAsDate = new Date();
