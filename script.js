
```javascript
const CLOUD_NAME = "gpz0va14";
const UPLOAD_PRESET = "ml_default";

const API_BASE_URL =
  "https://miexplorador-carpetas-android.onrender.com";

const folderInput = document.getElementById("folderInput");
const fileList = document.getElementById("fileList");
const explorerGrid = document.getElementById("explorerGrid");
const explorerStatus = document.getElementById("explorerStatus");
const loadMoreBtn = document.getElementById("loadMoreBtn");

let currentCategory = "photos";
let cursors = {};
let loading = false;
let loadedCategory = null;


// =====================================
// NAVEGACIÓN
// =====================================

document.querySelectorAll(".nav-item").forEach(button => {

  button.addEventListener("click", () => {

    document.querySelectorAll(".nav-item").forEach(b =>
      b.classList.remove("active")
    );

    document.querySelectorAll(".view").forEach(v =>
      v.classList.remove("active")
    );

    button.classList.add("active");

    document.getElementById(button.dataset.view)
      .classList.add("active");

    if (
      button.dataset.view === "explorerView" &&
      loadedCategory !== currentCategory
    ) {
      loadExplorer(currentCategory, true);
    }

  });

});


// =====================================
// SELECCIONAR CARPETA
// =====================================

document.getElementById("selectBtn").addEventListener("click", () => {
  folderInput.click();
});


// =====================================
// SUBIR ARCHIVOS A CLOUDINARY
// =====================================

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

      item.textContent =
        "❌ " + file.name + ": " + error.message;

    }

  }

  const done = document.createElement("p");

  done.className = "placeholder-text";
  done.textContent = "Proceso de subida terminado.";

  fileList.appendChild(done);

  folderInput.value = "";

});


// =====================================
// CATEGORÍAS
// =====================================

document.querySelectorAll(".category-btn").forEach(button => {

  button.addEventListener("click", () => {

    document.querySelectorAll(".category-btn").forEach(b =>
      b.classList.remove("active")
    );

    button.classList.add("active");

    loadExplorer(button.dataset.category, true);

  });

});


// =====================================
// CARGAR BIBLIOTECA
// =====================================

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

    explorerStatus.textContent =
      "Error: " + error.message;

  } finally {

    loading = false;

  }

}


// =====================================
// CARGAR MÁS ARCHIVOS
// =====================================

loadMoreBtn.addEventListener("click", () => {

  loadExplorer(currentCategory, false);

});


// =====================================
// CREAR TARJETAS DE ARCHIVOS
// =====================================

function createResourceCard(resource) {

  const card = document.createElement("div");

  card.className = "resource-card";

  const filename = (
    resource.filename ||
    resource.public_id ||
    ""
  ).toLowerCase();

  const isHTML =
    resource.is_html === true ||
    resource.format === "html" ||
    resource.format === "htm" ||
    filename.endsWith(".html") ||
    filename.endsWith(".htm");

  const isImage =
    resource.resource_type === "image" &&
    resource.format !== "pdf";

  const thumb = document.createElement(
    isImage ? "img" : "div"
  );

  thumb.className = "resource-thumb";

  if (isHTML) {

    thumb.textContent = "🌐";

  } else if (isImage) {

    thumb.src = resource.secure_url;
    thumb.alt = resource.filename || "Imagen";

  } else if (resource.resource_type === "video") {

    thumb.textContent = "🎬";

  } else if (resource.format === "pdf") {

    thumb.textContent = "📕";

  } else {

    thumb.textContent = "📄";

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


// =====================================
// PREVISUALIZACIÓN DE ARCHIVOS
// =====================================

function openPreview(resource) {

  const modal = document.getElementById("previewModal");

  const content = document.getElementById("previewContent");

  const download = document.getElementById("downloadFile");

  content.replaceChildren();

  const url =
    resource.preview_url || resource.secure_url;

  download.href = url;

  download.target = "_blank";
  download.rel = "noopener";

  const filename = (
    resource.filename ||
    resource.public_id ||
    ""
  ).toLowerCase();

  const isHTML =
    resource.is_html === true ||
    resource.format === "html" ||
    resource.format === "htm" ||
    filename.endsWith(".html") ||
    filename.endsWith(".htm");


  // =====================================
  // ARCHIVOS HTML
  // =====================================

  if (isHTML) {

    const container = document.createElement("div");

    container.style.textAlign = "center";
    container.style.padding = "20px";

    const icon = document.createElement("div");

    icon.textContent = "🌐";
    icon.style.fontSize = "60px";

    const title = document.createElement("h3");

    title.textContent = "Página web HTML";

    const description = document.createElement("p");

    description.textContent =
      "Abre este archivo como una página web.";

    const openButton = document.createElement("button");

    openButton.className = "btn-primary";
    openButton.textContent = "🌐 Abrir página web";

    openButton.addEventListener("click", () => {

      const newWindow = window.open(
        url,
        "_blank",
        "noopener"
      );

      if (!newWindow) {

        alert(
          "El navegador ha bloqueado la ventana emergente. Permite las ventanas emergentes para abrir la página."
        );

      }

    });

    container.append(
      icon,
      title,
      description,
      openButton
    );

    content.appendChild(container);

    download.textContent = "Abrir / Descargar";


  // =====================================
  // IMÁGENES
  // =====================================

  } else if (
    resource.resource_type === "image" &&
    resource.format !== "pdf"
  ) {

    const img = document.createElement("img");

    img.src = url;
    img.alt = filename;

    img.style.maxWidth = "100%";

    content.appendChild(img);

    download.textContent = "Abrir / Descargar";


  // =====================================
  // VÍDEOS
  // =====================================

  } else if (resource.resource_type === "video") {

    const video = document.createElement("video");

    video.src = url;
    video.controls = true;
    video.playsInline = true;

    video.style.width = "100%";

    content.appendChild(video);

    download.textContent = "Abrir / Descargar";


  // =====================================
  // PDF
  // =====================================

  } else if (resource.format === "pdf") {

    const frame = document.createElement("iframe");

    frame.src = url;

    frame.style.width = "100%";
    frame.style.height = "60vh";

    content.appendChild(frame);

    download.textContent = "Abrir / Descargar";


  // =====================================
  // OTROS DOCUMENTOS
  // =====================================

  } else {

    const message = document.createElement("p");

    message.textContent =
      "Abre o descarga este archivo con el botón inferior.";

    content.appendChild(message);

    download.textContent = "Abrir / Descargar";

  }

  modal.classList.remove("hidden");

}


// =====================================
// CERRAR PREVISUALIZACIÓN
// =====================================

document.getElementById("closePreview").addEventListener("click", () => {

  document.getElementById("previewModal")
    .classList.add("hidden");

});

document.getElementById("previewModal").addEventListener("click", event => {

  if (event.target.id === "previewModal") {

    event.currentTarget.classList.add("hidden");

  }

});


// =====================================
// FORMATEAR TAMAÑO
// =====================================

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
