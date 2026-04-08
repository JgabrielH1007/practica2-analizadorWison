class NodoArbol {
    constructor(etiqueta, tipo) {
        this.etiqueta = etiqueta; 
        this.tipo = tipo;        
        this.valor = null;       
        this.hijos = [];       
    }
}

class EvaluadorLL {

    constructor(tablaLL, tokens) {
        this.tablaLL = tablaLL;
        this.tokens = tokens;
        this.indiceToken = 0;
        this.raizArbol = null;
    }


    evaluar() {
        let pila = [];
        
        pila.push(new NodoArbol('EOF', 'Terminal'));

        this.raizArbol = new NodoArbol(this.tablaLL.simboloInicial, 'No_Terminal');
        pila.push(this.raizArbol);

        while (pila.length > 0) {
            let nodoActual = pila.pop(); 
            let tokenIngreso = this.tokens[this.indiceToken];

            if (nodoActual.etiqueta === 'EPSILON') {
                nodoActual.valor = 'ε';
                continue;
            }

            let esNoTerminal = this.tablaLL.noTerminales.has(nodoActual.etiqueta);

            if (esNoTerminal) {
                let produccion = this.tablaLL.obtenerProduccion(nodoActual.etiqueta, tokenIngreso.id);

                if (produccion) {
                    if (produccion.length === 0) {
                        let nodoEpsilon = new NodoArbol('EPSILON', 'Terminal');
                        nodoActual.hijos.push(nodoEpsilon);
                        pila.push(nodoEpsilon);
                    } else {
                        let nodosHijos = [];
                        for (let simbolo of produccion) {
                            let tipoNodo = (simbolo.tipo === 'Ref_No_Terminal') ? 'No_Terminal' : 'Terminal';
                            nodosHijos.push(new NodoArbol(simbolo.id, tipoNodo));
                        }

                        nodoActual.hijos = nodosHijos;

                        for (let i = nodosHijos.length - 1; i >= 0; i--) {
                            pila.push(nodosHijos[i]);
                        }
                    }
                } else {
                    this.lanzarErrorSintactico(nodoActual.etiqueta, tokenIngreso);
                }

            } else {
                if (nodoActual.etiqueta === tokenIngreso.id) {
                    nodoActual.valor = tokenIngreso.lexema;
                    this.indiceToken++;
                } else {
                    this.lanzarErrorSintactico(nodoActual.etiqueta, tokenIngreso);
                }
            }
        }

        return this.raizArbol;
    }


    lanzarErrorSintactico(esperado, tokenIngreso) {
        throw {
            tipo: "Sintáctico de Cadena",
            linea: tokenIngreso.linea,
            columna: tokenIngreso.columna,
            token_encontrado: tokenIngreso.lexema,
            id_encontrado: tokenIngreso.id,
            esperado: esperado,
            mensaje: `Se encontró '${tokenIngreso.lexema}' (${tokenIngreso.id}), pero el analizador esperaba '${esperado}'.`
        };
    }
}

module.exports = EvaluadorLL;