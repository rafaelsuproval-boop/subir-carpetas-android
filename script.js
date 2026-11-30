```javascript
// ==========================================
// CONFIGURACIÓN
// ==========================================

const CLOUD_NAME = "gpz0va14";
const UPLOAD_PRESET = "ml_default";

const API_BASE_URL = "https://miexplorador-carpetas-android.onrender.com";

// ==========================================
// ELEMENTOS HTML
// ==========================================

const folderInput = document.getElementById("folderInput");
const fileList = document.getElementById("fileList");
const explorerGrid = document.getElementById("explorerGrid");
const explorerStatus = document.getElementById("explorerStatus");
const loadMoreBtn = document.getElementById("loadMoreBtn");

let currentCategory = "photos";
let cursors = {};
let loading = false;
let loadedCategory = null;


// ==========================================
// NAVEGACIÓN PRINCIPAL
// ==========================================

document.querySelectorAll(".nav-item").forEach(button => {

  button.addEventListener("click", function(event) {

    event.preventDefault();

    const target = this.dataset.view;

    if (!target) return;

    const selectedView = document.getElementById(target);

    if (!selectedView) {
      console.error("Pantalla no encontrada:", target);
      return;
    }

    // Desactivar botones
    document.querySelectorAll(".nav-item").forEach(item => {
      item.classList.remove("active");
    });

    // Ocultar pantallas
    document.querySelectorAll(".view").forEach(view => {
      view.classList.remove("active");
    });

    // Activar botón y pantalla
    this.classList.add("active");
    selectedView.classList.add("active");

    // Cargar biblioteca
    if (target === "explorerView") {
      if (loadedCategory !== currentCategory) {
        loadExplorer(currentCategory, true);
      }
    }

  });

});


// ==========================================
// SELECCIONAR CARPETA
// ==========================================

const selectBtn = document.getElementById("selectBtn");

if (selectBtn && folderInput) {

  selectBtn.addEventListener("click", function(event) {

    event.preventDefault();

    folderInput.click();

  });

}


// ==========================================
// SUBIR ARCHIVOS A CLOUDINARY
// ==========================================

if (folderInput) {

  folderInput.addEventListener("change", async function() {

    const files = Array.from(folderInput.files);

    fileList.innerHTML = "";

    if (!files.length) {
      fileList.textContent = "No hay archivos seleccionados.";
      return;
    }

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

        console.error(error);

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

}


// ==========================================
// CAMBIAR ENTRE CATEGORÍAS
// ==========================================

document.querySelectorAll(".category-btn").forEach(button => {

  button.addEventListener("click", function() {

    document.querySelectorAll(".category-btn").forEach(item => {
      item.classList.remove("active");
    });

    this.classList.add("active");

    loadExplorer(this.dataset.category, true);

  });

});


// ==========================================
// CARGAR ARCHIVOS DEL BACKEND
// ==========================================

async function loadExplorer(category, reset = false) {

  if (loading) return;

  loading = true;

  currentCategory = category;

  if (reset) {

    cursors[category] = null;

    explorerGrid.innerHTML = "";

    explorerStatus.textContent = "Cargando archivos...";

  }

  loadMoreBtn.classList.add("hidden");

  try {

    const params = new URLSearchParams({
      category: category,
      limit: "50"
    });

    if (cursors[category]) {
      params.set("cursor", cursors[category
