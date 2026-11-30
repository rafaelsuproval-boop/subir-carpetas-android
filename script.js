```javascript
const CLOUD_NAME = "gpz0va14";
const UPLOAD_PRESET = "ml_default";

const API_BASE_URL = "https://miexplorador-carpetas-android.onrender.com";

const folderInput = document.getElementById("folderInput");
const fileList = document.getElementById("fileList");
const explorerGrid = document.getElementById("explorerGrid");
const explorerStatus = document.getElementById("explorerStatus");
const loadMoreBtn = document.getElementById("loadMoreBtn");

let currentCategory = "photos";
let cursors = {};
let loading = false;
let loadedCategory = null;


// NAVEGACIÓN PRINCIPAL

document.querySelectorAll(".nav-item").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".nav-item").forEach(b => {
      b.classList.remove("active");
    });

    document.querySelectorAll(".view").forEach(v => {
      v.classList.remove("active");
    });

    button.classList.add("active");

    const view = document.getElementById(button.dataset.view);

    if (view) {
      view.classList.add("active");
    }

    if (
      button.dataset.view === "explorerView" &&
      loadedCategory !== currentCategory
    ) {
      loadExplorer(currentCategory, true);
    }
  });
});


// SELECCIONAR CARPETA

document.getElementById("selectBtn").addEventListener("click", () => {
  folderInput.click();
});


// SUBIR ARCHIVOS A CLOUDINARY

folderInput.addEventListener("change", async () => {
  const files = Array.from(folderInput.files);

  fileList.innerHTML = "";

  for (const file of files) {
    const item = document.createElement("div");

    item.className = "file-item";
    item.textContent = "⏳ " + file.name;

    fileList.appendChild(item);

    try {
      const form = new FormData();

      form.append("file", file);
      form.append("upload_preset", UPLOAD_PRESET);

      const response = await fetch(
        `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/auto/upload`,
        {
          method: "POST",
          body: form
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error?.message || "Error de subida"
        );
      }

      item.textContent = "✅ " + file.name;

    } catch (error) {
      item.textContent = "❌ " + file.name + ": " + error.message;
    }
  }

  const done = document.createElement("p");

  done.className = "placeholder-text";
  done.textContent = "Proceso de subida terminado.";

  fileList.appendChild(done);

  folderInput.value = "";
});


// CAMBIAR ENTRE CATEGORÍAS

document.querySelectorAll(".category-btn").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".category-btn").forEach(b => {
      b.classList.remove("active");
    });

    button.classList.add("active");

    loadExplorer(button.dataset.category, true);
  });
});


// CARGAR ARCHIVOS DEL BACKEND

async function loadExplorer(category, reset = false) {
  if (loading) return;

  loading = true;
  currentCategory = category;
  loadedCategory = category;

  if (reset) {
    cursors[category] = null;
    explorerGrid.innerHTML = "";
    explorerStatus.textContent = "Cargando archivos...";
  }

  loadMoreBtn.classList.add("hidden");

  try {
    const params = new URLSearchParams({
      category,
      limit: "50"
    });

    if (cursors[category]) {
      params.set("cursor", cursors[category]);
    }

    const response = await fetch(
      `${API_BASE_URL}/api/resources?${params.toString()}`
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Error del servidor");
    }

    const resources = data.resources || [];

    resources.forEach(createResourceCard);

    explorerStatus.textContent = resources.length
      ? `${resources.length} archivos cargados.`
      : "No hay archivos en esta categoría.";

    cursors[category] = data.nextCursor || null;

    if (cursors[category]) {
      loadMoreBtn.classList.remove("hidden");
    }

  } catch (error) {
    explorerStatus.textContent = "Error: " + error.message;

  } finally {
    loading = false;
  }
}


// BOTÓN CARGAR MÁS

loadMoreBtn.addEventListener("click", () => {
  loadExplorer(currentCategory, false);
});


// CREAR TARJETAS DE ARCHIVOS

function createResourceCard(resource) {
  const card = document.createElement("div");

  card.className = "resource-card";

  const isImage =
    resource.resource_type === "image" &&
    resource.format !== "pdf";

  const thumb = document.createElement(
    isImage ? "img" : "div"
  );

  thumb.className = "resource-thumb";

  if (isImage) {
    thumb.src = resource.secure_url;
    thumb.alt = resource.filename || "Imagen";

  } else {
    thumb.textContent =
      resource.resource_type === "video"
        ? "🎬"
        : resource.format === "pdf"
          ? "📕"
          : "📄";
  }

  const info = document.createElement("div");

  info.className = "resource-info";

  const name = document.createElement("p");

  name.className = "resource-name";
  name.textContent =
    resource.filename || resource.public_id;

  const size = document.createElement("p");

  size.className = "resource-size";
  size.textContent = formatSize(resource.bytes);

  info.append(name, size);

  card.append(thumb, info);

  card.addEventListener("click", () => {
    openPreview(resource);
  });

  explorerGrid.appendChild(card);
}


// ABRIR IMÁGENES, VÍDEOS Y DOCUMENTOS

function openPreview(resource) {
  const modal = document.getElementById("previewModal");
  const content = document.getElementById("previewContent");
  const download = document.getElementById("downloadFile");

  content.replaceChildren();

  download.href = resource.secure_url;
  download.removeAttribute("download");

  if (
    resource.resource_type === "image" &&
    resource.format !== "pdf"
  ) {
    const img = document.createElement("img");

    img.src = resource.secure_url;
    img.alt = resource.filename || "Imagen";

    content.appendChild(img);

    modal.classList.remove("hidden");

  } else if (resource.resource_type === "video") {
    const video = document.createElement("video");

    video.src = resource.secure_url;
    video.controls = true;
    video.playsInline = true;

    content.appendChild(video);

    modal.classList.remove("hidden");

  } else if (resource.format === "pdf") {
    window.open(
      resource.secure_url,
      "_blank",
      "noopener"
    );

  } else {
    const message = document.createElement("p");

    message.textContent =
      "Abre o descarga este archivo con el botón inferior.";

    content.appendChild(message);

    modal.classList.remove("hidden");
  }
}


// CERRAR VISTA PREVIA

document.getElementById("closePreview").addEventListener("click", () => {
  document.getElementById("previewModal").classList.add("hidden");
});

document.getElementById("previewModal").addEventListener("click", event => {
  if (event.target.id === "previewModal") {
    event.currentTarget.classList.add("hidden");
  }
});


// FORMATEAR TAMAÑO DE ARCHIVOS

function formatSize(bytes) {
  if (!bytes) return "";

  if (bytes < 1024) {
    return bytes + " B";
  }

  if (bytes < 1048576) {
    return (bytes / 1024).toFixed(1) + " KB";
  }

  return (bytes / 1048576).toFixed(1) + " MB";
}
```
