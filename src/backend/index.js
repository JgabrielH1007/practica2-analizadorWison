const fs = require('fs');
const Analizador = require('./analizador');

const miAnalizador = new Analizador();

const entradaWison = `
Wison ¿
Lex {:
    Terminal $_FIN <- 'FIN' @ ; 
:}
Syntax {{:
   %_S <= $_FIN ; 
:}}
?Wison
`;

const resultado = miAnalizador.analizarWison(entradaWison);

if (resultado.exito) {
    console.log("✅ Análisis exitoso. AST generado:");
    console.log(JSON.stringify(resultado.ast, null, 2));
} else {
    console.error("❌ Se encontraron errores durante el análisis:");
    console.error(JSON.stringify(resultado.errores, null, 2));
}