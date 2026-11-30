// ============================================================
// CONFIGURACIÓN DE CLOUDINARY
// Cambia estos dos valores por los tuyos
// ============================================================
const CLOUD_NAME = "TU_CLOUD_NAME";          // ← cámbialo
const UPLOAD_PRESET = "TU_UPLOAD_PRESET";    // ← cámbialo
// ============================================================

document.addEventListener('DOMContentLoaded', () => {
    const folderInput = document.getElementById('folderInput');
    const selectBtn = document.getElementById('selectBtn');
    const fileListDiv = document.getElementById('fileList');

    // Al pulsar el botón, abrimos el selector de carpeta
    selectBtn.addEventListener('click', () => folderInput.click());

    // Cuando el usuario selecciona una carpeta
    folderInput.addEventListener('change', async (event) => {
        const files = event.target.files;

        if (files.length === 0) {
            fileListDiv.innerHTML = '<p class="placeholder-text">No hay archivos seleccionados</p>';
            return;
        }

        // Vaciamos la lista
        fileListDiv.innerHTML = '';

        const fileArray = Array.from(files);

        // Cabecera con el total
        const header = document.createElement('div');
        header.style.cssText = 'margin-bottom:10px;font-weight:bold;font-size:13px;color:#333;';
        header.textContent = `Subiendo ${fileArray.length} archivos...`;
        fileListDiv.appendChild(header);

        // Contadores
        let subidosOK = 0;
        let fallidos = 0;

        // Subimos los archivos de uno en uno (para no saturar)
        for (let i = 0; i < fileArray.length; i++) {
            const file = fileArray[i];

            // Creamos la fila visual para este archivo
            const fila = document.createElement('div');
            fila.className = 'file-item';

            const nombreSpan = document.createElement('span');
            nombreSpan.textContent = file.webkitRelativePath || file.name;
            nombreSpan.style.overflow = 'hidden';
            nombreSpan.style.textOverflow = 'ellipsis';
            nombreSpan.style.whiteSpace = 'nowrap';
            nombreSpan.style.maxWidth = '65%';

            const estadoSpan = document.createElement('span');
            estadoSpan.className = 'file-size';
            estadoSpan.textContent = '⏳ subiendo...';

            fila.appendChild(nombreSpan);
            fila.appendChild(estadoSpan);
            fileListDiv.appendChild(fila);

            // Auto-scroll al último archivo
            fileListDiv.scrollTop = fileListDiv.scrollHeight;

            // Subimos a Cloudinary
            try {
                const url = await subirACloudinary(file);
                if (url) {
                    estadoSpan.textContent = '✅';
                    estadoSpan.style.color = 'green';

                    // Hacemos que el nombre sea clicable para abrir el archivo
                    nombreSpan.style.cursor = 'pointer';
                    nombreSpan.style.textDecoration = 'underline';
                    nombreSpan.style.color = '#6200ee';
                    nombreSpan.title = 'Clic para abrir';
                    nombreSpan.addEventListener('click', () => {
                        window.open(url, '_blank');
                    });

                    subidosOK++;
                } else {
                    estadoSpan.textContent = '❌ error';
                    estadoSpan.style.color = 'red';
                    fallidos++;
                }
            } catch (err) {
                console.error('Error subiendo:', file.name, err);
                estadoSpan.textContent = '❌ error';
                estadoSpan.style.color = 'red';
                fallidos++;
            }
        }

        // Mensaje final resumen
        header.textContent = `Completado: ${subidosOK} subidos, ${fallidos} fallidos`;
        header.style.color = fallidos === 0 ? 'green' : 'orange';
    });

    // ------------------------------------------------------------
    // Función que sube UN archivo a Cloudinary y devuelve su URL
    // ------------------------------------------------------------
    async function subirACloudinary(file) {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('upload_preset', UPLOAD_PRESET);

        // Usamos 'auto' para aceptar imágenes, vídeos, PDFs y archivos raw (cualquier cosa)
        const endpoint = `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/auto/upload`;

        const respuesta = await fetch(endpoint, {
            method: 'POST',
            body: formData
        });

        if (!respuesta.ok) {
            const errorTexto = await respuesta.text();
            console.error('Cloudinary respondió con error:', errorTexto);
            return null;
        }

        const data = await respuesta.json();

        // Devolvemos el enlace seguro (HTTPS)
        return data.secure_url || null;
    }
});
