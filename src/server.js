const express = require('express');
const path = require('path');
const Analizador = require('./backend/analizador');

const MotorLexico = require('./backend/modelos/MotorLexico');
const TablaLL = require('./backend/modelos/Tabla');
const EvaluadorLL = require('./backend/modelos/evaluadorLL');
const Tabla = require('./backend/modelos/Tabla');

const app = express();
const PORT = 3000;

app.use(express.json());

app.use(express.static(path.join(__dirname, 'fronted', 'public')));

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'fronted', 'public', 'index.html'));
});

let ultimoAstWison = null; 

app.post('/api/analizar-wison', (req, res) => {
    const { codigo_wison } = req.body;
    const miAnalizador = new Analizador();
    const resultado = miAnalizador.analizarWison(codigo_wison);

    if (resultado.exito) {
        ultimoAstWison = resultado.ast; 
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
        const lexer = new MotorLexico(ultimoAstWison.lexico);
        const tokens = lexer.escanear(cadena);

        const tabla = new Tabla(ultimoAstWison.sintactico);

        const evaluador = new EvaluadorLL(tabla, tokens);
        const arbolDerivacion = evaluador.evaluar();

        res.status(200).json({ 
            exito: true, 
            mensaje: "Cadena aceptada correctamente.",
            arbol: arbolDerivacion 
        });

    } catch (error) {
        console.error("Error al analizar cadena:", error);
        res.status(400).json({ 
            exito: false, 
            errores: [error] 
        });
    }
});

app.listen(PORT, () => {
    console.log(`Servidor corriendo en http://localhost:${PORT}`);
});