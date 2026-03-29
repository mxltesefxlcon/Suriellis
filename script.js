let layers = [];
let activeIdx = 0;
let isDrawing = false;
let currentMode = 'draw';
let undoStack = [];
let redoStack = []; 
let points = []; 

const container = document.getElementById('canvas-container');
const zoomRange = document.getElementById('zoomRange');

zoomRange.oninput = function() { container.style.transform = `scale(${this.value})`; };

function addNewLayer() {
    const c = document.createElement('canvas');
    c.width = 2000; c.height = 2000;
    container.appendChild(c);
    
    const layer = { el: c, ctx: c.getContext('2d') };
    layers.push(layer);
    activeIdx = layers.length - 1;
    
    c.addEventListener('pointerdown', startDraw);
    c.addEventListener('pointermove', draw);
    window.addEventListener('pointerup', stopDraw);
    
    renderLayerUI();
}

function renderLayerUI() {
    const list = document.getElementById('layer-list');
    list.innerHTML = "";
    for (let i = layers.length - 1; i >= 0; i--) {
        const div = document.createElement('div');
        div.className = `layer-item ${i === activeIdx ? 'active' : ''}`;
        div.innerText = `Layer ${i}`;
        div.onclick = () => { activeIdx = i; renderLayerUI(); };
        list.appendChild(div);
    }
}

function setMode(mode) {
    currentMode = mode;
    document.getElementById('drawBtn').className = mode === 'draw' ? 'active-mode' : '';
    document.getElementById('eraseBtn').className = mode === 'erase' ? 'active-mode' : '';
}

function getCoords(e) {
    const rect = container.getBoundingClientRect();
    const scale = zoomRange.value;
    return {
        x: (e.clientX - rect.left) / scale,
        y: (e.clientY - rect.top) / scale
    };
}

function startDraw(e) {
    saveToUndo();
    isDrawing = true;
    points = [getCoords(e)]; 
}

function draw(e) {
    if (!isDrawing) return;
    points.push(getCoords(e));

    const ctx = layers[activeIdx].ctx;
    const size = document.getElementById('brushSize').value;
    const color = document.getElementById('colorPicker').value;
    const type = document.getElementById('brushType').value;
    const stabLevel = parseInt(document.getElementById('stabilizer').value);

    // ERASER LOGIC: Now supports Airbrush
    ctx.globalCompositeOperation = (currentMode === 'erase') ? 'destination-out' : 'source-over';
    
    // Check if Airbrush is on (even for Eraser)
    if (type === 'airbrush') {
        ctx.shadowBlur = size / 2;
        // If erasing, shadow color doesn't matter, but shadowBlur creates the soft edge
        ctx.shadowColor = (currentMode === 'erase') ? 'black' : color;
    } else {
        ctx.shadowBlur = 0;
    }

    ctx.strokeStyle = color;
    ctx.lineWidth = size;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    if (points.length > stabLevel) {
        ctx.beginPath();
        ctx.moveTo(points[points.length - 2].x, points[points.length - 2].y);
        
        let avgX = 0, avgY = 0;
        const lookback = Math.min(points.length, stabLevel);
        for (let i = 1; i <= lookback; i++) {
            avgX += points[points.length - i].x;
            avgY += points[points.length - i].y;
        }
        ctx.lineTo(avgX / lookback, avgY / lookback);
        ctx.stroke();
    }
}

function stopDraw() { isDrawing = false; }

function saveToUndo() {
    undoStack.push(layers[activeIdx].el.toDataURL());
    if (undoStack.length > 40) undoStack.shift();
    redoStack = []; 
}

function undo() {
    if (undoStack.length === 0) return;
    redoStack.push(layers[activeIdx].el.toDataURL());
    applyState(undoStack.pop());
}

function redo() {
    if (redoStack.length === 0) return;
    undoStack.push(layers[activeIdx].el.toDataURL());
    applyState(redoStack.pop());
}

function applyState(dataUrl) {
    const img = new Image();
    img.src = dataUrl;
    img.onload = () => {
        layers[activeIdx].ctx.clearRect(0, 0, 2000, 2000);
        layers[activeIdx].ctx.drawImage(img, 0, 0);
    };
}

function clearCurrentLayer() {
    layers[activeIdx].ctx.clearRect(0, 0, 2000, 2000);
}

function saveArt() {
    const temp = document.createElement('canvas');
    temp.width = 2000; temp.height = 2000;
    const tCtx = temp.getContext('2d');
    tCtx.fillStyle = "white";
    tCtx.fillRect(0, 0, 2000, 2000);
    layers.forEach(l => tCtx.drawImage(l.el, 0, 0));
    const link = document.createElement('a');
    link.download = 'suriellis_art.png';
    link.href = temp.toDataURL();
    link.click();
}

window.onload = addNewLayer;