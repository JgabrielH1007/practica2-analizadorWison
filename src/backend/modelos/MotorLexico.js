class MotorLexico {

    constructor(astLexico) {
        this.astLexico = astLexico;
        this.reglasTokens = []; 
        this.mapaRegexStrings = new Map(); 

        this.compilarTerminales();
    }


    compilarTerminales() {
        for (let def of this.astLexico) {
            if (def.tipo === 'Def_Terminal') {
                const nombreTerminal = def.identificador;
                
                const regexString = this.compilarExpresion(def.expresion);
                
                this.mapaRegexStrings.set(nombreTerminal, regexString);

                const regexFinal = new RegExp('^' + regexString);
                
                this.reglasTokens.push({
                    id: nombreTerminal,
                    regex: regexFinal
                });
            }
        }
    }

    compilarExpresion(arregloExpresiones) {
        let resultado = "";
        for (let item of arregloExpresiones) {
            resultado += this.resolverItem(item);
        }
        return resultado;
    }

    resolverItem(item) {
        if (item.tipo === 'Kleene') return '(?:' + this.resolverBase(item.expresion) + ')*';
        if (item.tipo === 'Cerradura_Positiva') return '(?:' + this.resolverBase(item.expresion) + ')+';
        if (item.tipo === 'Opcional') return '(?:' + this.resolverBase(item.expresion) + ')?';
        
        return this.resolverBase(item);
    }

    resolverBase(base) {
        switch (base.tipo) {
            case 'Cadena':
                let texto = base.valor.slice(1, -1);
                return texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            
            case 'Rango_Letras':
                return '[a-zA-Z]';
            
            case 'Rango_Numeros':
                return '[0-9]';
            
            case 'Referencia_Terminal':
                if (!this.mapaRegexStrings.has(base.id)) {
                    throw new Error(`Error Semántico: El terminal ${base.id} no ha sido declarado antes de usarse.`);
                }
                return '(?:' + this.mapaRegexStrings.get(base.id) + ')';
            
            case 'Agrupacion':
                return '(?:' + this.compilarExpresion(base.expresion) + ')';
                
            default:
                return '';
        }
    }


    escanear(codigo) {
        let tokens = [];
        let index = 0;
        let linea = 1;
        let columna = 1;

        while (index < codigo.length) {
            let char = codigo[index];
            
            if (char === ' ' || char === '\t' || char === '\r') {
                index++;
                columna++;
                continue;
            }
            if (char === '\n') {
                index++;
                linea++;
                columna = 1;
                continue;
            }

            let substring = codigo.substring(index);
            
            let lexemaGanador = "";
            let reglaGanadora = null;

            for (let regla of this.reglasTokens) {
                let match = regla.regex.exec(substring);
                
                if (match && match.index === 0) {
                    if (match[0].length > lexemaGanador.length) {
                        lexemaGanador = match[0];
                        reglaGanadora = regla;
                    }
                }
            }

            if (reglaGanadora) {
                tokens.push({
                    id: reglaGanadora.id,
                    lexema: lexemaGanador,
                    linea: linea,
                    columna: columna
                });

                index += lexemaGanador.length;
                columna += lexemaGanador.length;
            } else {
                throw {
                    tipo: "Léxico de Cadena",
                    linea: linea,
                    columna: columna,
                    caracter: char,
                    mensaje: `El carácter '${char}' no coincide con ningún Terminal de tu Wison.`
                };
            }
        }

        tokens.push({ id: 'EOF', lexema: '$', linea: linea, columna: columna });

        return tokens;
    }
}

module.exports = MotorLexico;