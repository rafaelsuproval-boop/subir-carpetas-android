document.addEventListener('DOMContentLoaded', function() {
var folderInput = document.getElementById('folderInput');
var selectBtn = document.getElementById('selectBtn');
var fileListDiv = document.getElementById('fileList');
selectBtn.addEventListener('click', function() { folderInput.click(); });
folderInput.addEventListener('change', function(event) {
var files = event.target.files;
if (files.length === 0) { fileListDiv.innerHTML = '<p class="placeholder-text">No hay archivos seleccionados</p>'; return; }
fileListDiv.innerHTML = '';
var fileArray = Array.from(files);
var header = document.createElement('div');
header.style.cssText = 'margin-bottom:10px;font-weight:bold;font-size:13px;';
header.textContent = 'Seleccionados: ' + fileArray.length + ' archivos';
fileListDiv.appendChild(header);
fileArray.slice(0, 20).forEach(function(file) {
var div = document.createElement('div');
div.className = 'file-item';
var nameSpan = document.createElement('span');
nameSpan.textContent = file.webkitRelativePath || file.name;
var sizeSpan = document.createElement('span');
sizeSpan.className = 'file-size';
sizeSpan.textContent = formatSize(file.size);
div.appendChild(nameSpan);
div.appendChild(sizeSpan);
fileListDiv.appendChild(div);
});
if (fileArray.length > 20) {
var moreDiv = document.createElement('div');
moreDiv.style.cssText = 'text-align:center;font-size:11px;color:#666;padding:5px;';
moreDiv.textContent = '... y ' + (fileArray.length - 20) + ' archivos mas';
fileListDiv.appendChild(moreDiv);
}
});
function formatSize(bytes) {
if (bytes === 0) return '0 B';
var k = 1024;
var sizes = ['B', 'KB', 'MB', 'GB'];
var i = Math.floor(Math.log(bytes) / Math.log(k));
return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}
});
