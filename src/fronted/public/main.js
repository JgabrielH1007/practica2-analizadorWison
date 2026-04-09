
//Historial 
let historialWison = JSON.parse(localStorage.getItem('wisonHistory')) || [];

function renderizarHistorial() {
    const historyList = document.getElementById('historyList');
    historyList.innerHTML = ""; 

    historialWison.forEach((item, index) => {
        const newItem = document.createElement('li');
        newItem.className = 'history-item';
        
        const textSpan = document.createElement('span');
        textSpan.textContent = item.nombre;
        
        newItem.appendChild(textSpan);

        newItem.onclick = () => {
            if(confirm(`¿Deseas cargar el código: ${item.nombre}? Se perderá el codigo en el editor actual.`)) {
                editorWison.setValue(item.codigo);
                alert("Código cargado con éxito.");
            }
        };

        historyList.appendChild(newItem);
    });
}

renderizarHistorial();
//Editores
const editorWison = CodeMirror.fromTextArea(document.getElementById("editorWison"), {
    lineNumbers: true, theme: "dracula"
});
editorWison.setSize("100%", "100%");

const editorCadena = CodeMirror.fromTextArea(document.getElementById("editorCadena"), {
    lineNumbers: true, theme: "dracula", readOnly: "nocursor"
});
editorCadena.setSize("100%", "100%");
document.getElementById("containerCadena").classList.add("editor-disabled");

let listaDeErroresActual = [];
let arbolDerivacionActual = null; 
let listaErroresCadena = []; 

const modal = document.getElementById('modalErrores');
const spanClose = document.getElementById('closeModal');
const tbodyErrores = document.querySelector('#tablaErrores tbody');
const tituloModal = document.querySelector('#modalErrores h2'); // Para cambiar el título dinámicamente


document.getElementById('btnAnalizarWison').addEventListener('click', async () => {
    const contenido = editorWison.getValue();
    listaDeErroresActual = []; 
    
    if(contenido.trim() === "") {
        alert("El editor de Wison está vacío.");
        return;
    }

    try {
        const respuesta = await fetch('/api/analizar-wison', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ codigo_wison: contenido })
        });

        const data = await respuesta.json();

        if (respuesta.ok && data.exito) {
            alert("ANALISIS WISON EXITOSO");
            
            const fecha = new Date().toLocaleString();
            const nuevoRegistro = {
                nombre: `Wison - ${fecha}`,
                codigo: contenido 
            };
        
            historialWison.unshift(nuevoRegistro);
        
            if (historialWison.length > 10) historialWison.pop();
        
            localStorage.setItem('wisonHistory', JSON.stringify(historialWison));
            renderizarHistorial();
        
            editorCadena.setOption("readOnly", false);
            document.getElementById("containerCadena").classList.remove("editor-disabled");
            document.getElementById('btnAnalizarCadena').disabled = false;
        } else {
            alert("ERROR EN ANALISIS: Revisa el reporte de errores.");
            listaDeErroresActual = data.errores;
        }

    } catch (error) {
        console.error("Error en la conexión con el servidor:", error);
        alert("Error al conectar con el servidor backend.");
    }
});

const btnVerErroresWison = document.getElementById('btnVerErroresWison');

btnVerErroresWison.addEventListener('click', () => {
    if (!listaDeErroresActual || listaDeErroresActual.length === 0) {
        alert("No hay errores recientes para mostrar. Realiza un análisis primero.");
        return;
    }

    tituloModal.textContent = "Reporte de Errores Wison";
    tbodyErrores.innerHTML = "";

    listaDeErroresActual.forEach(err => {
        const fila = document.createElement('tr');
        const claseColor = err.tipo === "Léxico" ? "error-lexico" : "error-sintactico";
        
        const mensajeSeguro = err.mensaje || "Error no especificado";
        const lineaSegura = err.linea || "?";
        const columnaSegura = err.columna || "?";
        
        fila.innerHTML = `
            <td class="${claseColor}"><strong>${err.tipo}</strong></td>
            <td>${lineaSegura}</td>
            <td>${columnaSegura}</td>
            <td>${mensajeSeguro}</td>
        `;
        tbodyErrores.appendChild(fila);
    });

    modal.style.display = "block";
});

document.getElementById('btnAnalizarCadena').addEventListener('click', async () => {
    const contenidoCadena = editorCadena.getValue();
    listaErroresCadena = []; 
    
    if(contenidoCadena.trim() === "") {
        alert("El editor de cadena está vacío.");
        return;
    }

    try {
        const respuesta = await fetch('/api/analizar-cadena', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ cadena: contenidoCadena })
        });

        const data = await respuesta.json();

        if (respuesta.ok && data.exito) {
            alert(data.mensaje);
            arbolDerivacionActual = data.arbol;
            
            document.getElementById('btnArbol').disabled = false;
            document.getElementById('btnErroresCadena').disabled = true; 
            
        } else {
            alert("Error en la cadena o la gramática. Revisa el reporte de errores.");
            
            listaErroresCadena = data.errores || [];
            document.getElementById('btnErroresCadena').disabled = false;
            document.getElementById('btnArbol').disabled = true; 
        }

    } catch (error) {
        console.error("Error de red:", error);
        alert("Hubo un error al comunicarse con el servidor.");
    }
});

const btnErroresCadena = document.getElementById('btnErroresCadena');

btnErroresCadena.addEventListener('click', () => {
    if (!listaErroresCadena || listaErroresCadena.length === 0) {
        alert("No hay errores recientes para mostrar en la cadena.");
        return;
    }

    tituloModal.textContent = "Reporte de Errores: Cadena Entrada"; 
    tbodyErrores.innerHTML = "";

    listaErroresCadena.forEach(err => {
        const fila = document.createElement('tr');
        const claseColor = (err.tipo && err.tipo.includes("Léxico")) ? "error-lexico" : "error-sintactico";
        
        const mensajeSeguro = err.mensaje || "Error no especificado";
        const lineaSegura = err.linea || "?";
        const columnaSegura = err.columna || "?";
        const tipoSeguro = err.tipo || "Error";
        
        fila.innerHTML = `
            <td class="${claseColor}"><strong>${tipoSeguro}</strong></td>
            <td>${lineaSegura}</td>
            <td>${columnaSegura}</td>
            <td>${mensajeSeguro}</td>
        `;
        tbodyErrores.appendChild(fila);
    });

    modal.style.display = "block";
});

spanClose.onclick = () => { modal.style.display = "none"; }
window.onclick = (event) => {
    if (event.target == modal) { modal.style.display = "none"; }
    if (event.target == modalArbol) { modalArbol.style.display = "none"; }
}


const btnArbol = document.getElementById('btnArbol');
const modalArbol = document.getElementById('modalArbol');
const spanCloseArbol = document.getElementById('closeModalArbol');

btnArbol.addEventListener('click', () => {
    if (!arbolDerivacionActual) {
        alert("No hay un árbol para mostrar. Analiza una cadena válida primero.");
        return;
    }

    modalArbol.style.display = "block";
    dibujarArbol(arbolDerivacionActual);
});

spanCloseArbol.onclick = () => { modalArbol.style.display = "none"; }

function dibujarArbol(data) {
    d3.select("#svgContainer").selectAll("*").remove();

    const width = Math.max(1000, data.hijos ? data.hijos.length * 150 : 800);
    const height = 600;
    const margin = {top: 50, right: 90, bottom: 50, left: 90};

    const svg = d3.select("#svgContainer")
        .append("svg")
        .attr("width", width)
        .attr("height", height)
        .call(d3.zoom().on("zoom", function (event) {
            svgGroup.attr("transform", event.transform);
        }))
        .append("g")
        .attr("transform", `translate(${margin.left},${margin.top})`);

    const svgGroup = svg;

    const root = d3.hierarchy(data, d => d.hijos);

    const treeLayout = d3.tree().size([width - margin.left - margin.right, height - margin.top - margin.bottom]);
    treeLayout(root);

    svgGroup.selectAll(".link")
        .data(root.links())
        .join("path")
        .attr("class", "link")
        .attr("d", d3.linkVertical()
            .x(d => d.x)
            .y(d => d.y)
        );

    const node = svgGroup.selectAll(".node")
        .data(root.descendants())
        .join("g")
        .attr("class", d => "node" + (d.data.tipo === "Terminal" ? " node--terminal" : ""))
        .attr("transform", d => `translate(${d.x},${d.y})`);

    node.append("circle")
        .attr("r", 20);

    node.append("text")
        .attr("dy", "0.31em")
        .attr("y", d => d.children ? -30 : 30) 
        .attr("text-anchor", "middle")
        .text(d => {
            if (d.data.tipo === 'Terminal' && d.data.valor && d.data.valor !== 'ε') {
                return `${d.data.etiqueta} ('${d.data.valor}')`;
            }
            return d.data.etiqueta;
        })
        .clone(true).lower() 
        .attr("stroke", "var(--bg-panel)")
        .attr("stroke-width", 3);
}