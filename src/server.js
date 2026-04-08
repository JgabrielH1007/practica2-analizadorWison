// server.js
const express = require('express');
const path = require('path');
const Analizador = require('./backend/analizador');

// CORRECCIÓN: Nombres de archivo en minúscula (dependiendo de cómo los guardaste)
const MotorLexico = require('./backend/modelos/MotorLexico');
const TablaLL = require('./backend/modelos/TablaLL');
const EvaluadorLL = require('./backend/modelos/evaluadorLL');

const app = express();
const PORT = 3000;

app.use(express.json());

// Servir archivos estáticos
app.use(express.static(path.join(__dirname, 'fronted', 'public')));

// Forzar a que la ruta principal '/' devuelva el index.html
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'fronted', 'public', 'index.html'));
});

// Guardamos el AST del último Wison correcto en memoria
let ultimoAstWison = null; 

app.post('/api/analizar-wison', (req, res) => {
    const { codigo_wison } = req.body;
    const miAnalizador = new Analizador();
    const resultado = miAnalizador.analizarWison(codigo_wison);

    if (resultado.exito) {
        ultimoAstWison = resultado.ast; // Guardamos el AST para la Fase 2
        res.status(200).json(resultado);
    } else {
        res.status(400).json(resultado);
    }
});

app.post('/api/analizar-cadena', (req, res) => {
    const { cadena } = req.body;

    if (!ultimoAstWison) {
        return res.status(400).json({ exito: false, mensaje: "Debes analizar un archivo Wison primero." });
    }

    try {
        // 1. Motor Léxico Dinámico
        const lexer = new MotorLexico(ultimoAstWison.lexico);
        const tokens = lexer.escanear(cadena);

        // 2. Generador de Tabla LL(1)
        const tabla = new TablaLL(ultimoAstWison.sintactico);

        // 3. Evaluador de Pila (ASD)
        const evaluador = new EvaluadorLL(tabla, tokens);
        const arbolDerivacion = evaluador.evaluar();

        // Si todo sale bien, enviamos el árbol al Frontend
        res.status(200).json({ 
            exito: true, 
            mensaje: "Cadena aceptada correctamente.",
            arbol: arbolDerivacion 
        });

    } catch (error) {
        console.error("Error al analizar cadena:", error);
        res.status(400).json({ 
            exito: false, 
            error: error 
        });
    }
});

// CORRECCIÓN: Faltaba esta parte vital para arrancar el servidor
app.listen(PORT, () => {
    console.log(`Servidor corriendo en http://localhost:${PORT}`);
});