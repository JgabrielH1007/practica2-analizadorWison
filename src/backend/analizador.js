
const parser = require('./wison'); 

const ErrorLexico = require('./errores/errorLexico');
const ErrorSintactico = require('./errores/errorSintactico');

class Analizador {
    
    analizarWison(entrada) {
        let respuesta = {
            exito: false,
            ast: null,
            errores: []
        };

        try {
            const ast = parser.parse(entrada);
            
            respuesta.exito = true;
            respuesta.ast = ast;

        } catch (error) {
            if (error.hash) {
                const linea = error.hash.loc.first_line;
                const columna = error.hash.loc.first_column;
                const texto = error.hash.text;
                const token = error.hash.token;
                const esperados = error.hash.expected;

                if (token === 'INVALID') {
                    respuesta.errores.push(new ErrorLexico(linea, columna, texto));
                } else {
                    respuesta.errores.push(new ErrorSintactico(linea, columna, texto, esperados));
                }
            } else {
                console.error("Error crítico de ejecución:", error.message);
            }
        }

        return respuesta;
    }
}

module.exports = Analizador;