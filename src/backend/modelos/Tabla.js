class Tabla {

    constructor(astSintactico) {
        this.ast = astSintactico;
        
        this.noTerminales = new Set();
        this.simboloInicial = null;
        
        this.producciones = new Map(); 
        
        this.primeros = new Map();
        this.siguientes = new Map();
        
        this.tabla = new Map(); 

        this.procesarAST();
        this.calcularPrimeros();
        this.calcularSiguientes();
        this.construirTabla();
    }

    procesarAST() {
        for (let instruccion of this.ast) {
            if (instruccion.tipo === 'Def_No_Terminal') {
                this.noTerminales.add(instruccion.id);
                this.producciones.set(instruccion.id, []);
                this.primeros.set(instruccion.id, new Set());
                this.siguientes.set(instruccion.id, new Set());
                this.tabla.set(instruccion.id, new Map());
            } 
            else if (instruccion.tipo === 'Def_Simbolo_Inicial') {
                this.simboloInicial = instruccion.id;
            } 
            else if (instruccion.tipo === 'Produccion') {
                let nt = instruccion.lado_izquierdo;
                for (let opcion of instruccion.lado_derecho) {
                    this.producciones.get(nt).push(opcion);
                }
            }
        }

        if (!this.simboloInicial) {
            throw new Error("Error Semántico: No se definió el Initial_Sim en el Wison.");
        }
    }

    calcularPrimeros() {
        let huboCambios = true;
        
        while (huboCambios) {
            huboCambios = false;
            
            for (let [nt, listaOpciones] of this.producciones) {
                let conjuntoPrimerosActual = this.primeros.get(nt);
                let tamanoAntes = conjuntoPrimerosActual.size;

                for (let opcion of listaOpciones) {
                    let primerosDeEstaOpcion = this.primerosDeSecuencia(opcion);
                    for (let p of primerosDeEstaOpcion) {
                        conjuntoPrimerosActual.add(p);
                    }
                }

                if (conjuntoPrimerosActual.size > tamanoAntes) {
                    huboCambios = true;
                }
            }
        }
    }


    primerosDeSecuencia(secuencia) {
        let resultado = new Set();
        
        if (!secuencia || secuencia.length === 0) {
            resultado.add('EPSILON');
            return resultado;
        }

        for (let i = 0; i < secuencia.length; i++) {
            let simbolo = secuencia[i];

            if (simbolo.tipo === 'Ref_Terminal') {
                resultado.add(simbolo.id);
                break; 
            } 
            else if (simbolo.tipo === 'Ref_No_Terminal') {
                let primerosDeEsteNT = this.primeros.get(simbolo.id);
                let derivaEpsilon = false;

                for (let p of primerosDeEsteNT) {
                    if (p === 'EPSILON') derivaEpsilon = true;
                    else resultado.add(p);
                }

                if (!derivaEpsilon) break;

                if (i === secuencia.length - 1 && derivaEpsilon) {
                    resultado.add('EPSILON');
                }
            }
        }
        return resultado;
    }


    calcularSiguientes() {
        let huboCambios = true;
        this.siguientes.get(this.simboloInicial).add('EOF');

        while (huboCambios) {
            huboCambios = false;

            for (let [A, listaOpciones] of this.producciones) {
                for (let produccion of listaOpciones) {
                    for (let i = 0; i < produccion.length; i++) {
                        let B = produccion[i];
                        
                        if (B.tipo === 'Ref_No_Terminal') {
                            let beta = produccion.slice(i + 1);
                            let primerosDeBeta = this.primerosDeSecuencia(beta);
                            
                            let siguientesDeB = this.siguientes.get(B.id);
                            let tamanoAntes = siguientesDeB.size;

                            for (let p of primerosDeBeta) {
                                if (p !== 'EPSILON') siguientesDeB.add(p);
                            }

                            if (primerosDeBeta.has('EPSILON') || beta.length === 0) {
                                let siguientesDeA = this.siguientes.get(A);
                                for (let s of siguientesDeA) {
                                    siguientesDeB.add(s);
                                }
                            }

                            if (siguientesDeB.size > tamanoAntes) {
                                huboCambios = true;
                            }
                        }
                    }
                }
            }
        }
    }


    construirTabla() {
        for (let [nt, listaOpciones] of this.producciones) {
            let fila = this.tabla.get(nt);

            for (let produccion of listaOpciones) {
                let primerosDeLaProduccion = this.primerosDeSecuencia(produccion);

                for (let terminal of primerosDeLaProduccion) {
                    if (terminal !== 'EPSILON') {
                        if (fila.has(terminal)) {
                            throw {
                                tipo: "Gramática No Reconocida por LL",
                                mensaje: `Colisión en la tabla [${nt}, ${terminal}]. La gramática tiene recursividad por la izquierda o requiere factorización.`
                            };
                        }
                        fila.set(terminal, produccion);
                    }
                }

                if (primerosDeLaProduccion.has('EPSILON')) {
                    let siguientesDelNT = this.siguientes.get(nt);
                    for (let terminal of siguientesDelNT) {
                        if (fila.has(terminal)) {
                            throw {
                                tipo: "Gramática No LL",
                                mensaje: `Colisión por Epsilon en la tabla [${nt}, ${terminal}]. La gramática no es LL.`
                            };
                        }
                        fila.set(terminal, produccion);
                    }
                }
            }
        }
    }

    obtenerProduccion(noTerminal, terminalToken) {
        if (!this.tabla.has(noTerminal)) return null;
        return this.tabla.get(noTerminal).get(terminalToken);
    }
}

module.exports = Tabla;