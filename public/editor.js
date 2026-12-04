// Cada llamada registra una sola copia, con coordenadas de casilla desde cero.
const NIVELES = [];
const catalogo = {"mesa": "M", "silla": "C", "taquilla": "L", "taquillaClara": "l", "estanteria": "E", "banco": "B", "atril": "K", "carro": "U", "bobinaCable": "u", "compresor": "A", "barandal": "R", "tabique": "P", "expediente": "F", "taza": "t", "lamparaMesa": "H", "caja": "v", "cajaMadera": "w", "cajaLaton": "y", "cajaAlta": "z", "archivador1": "1", "archivador2": "2", "archivador3": "3", "archivador4": "4", "archivador5": "5", "archivador6": "6", "libro": "b", "jeringa": "j", "bandeja": "h"};

function definirNivel(nombre, plano, montar) {
  const nivel = {nombre, plano, puntos:{}, muebles:[], luces:[], patrulla:[], oleadas:[], suministros:[]};
  const sala = {
    ubicar(tipo,x,z) { nivel.puntos[tipo] = {x,z}; },
    lampara(x,z,lado,frente,color) { nivel.luces.push({x:x+lado/82,z:z-frente/82,color}); },
    enemigo(tipo,x,z) { nivel.patrulla.push({tipo,x,z}); },
    oleada(...grupo) { nivel.oleadas.push(grupo); },
    suministro(tipo,x,z) { nivel.suministros.push({tipo,x,z}); }
  };
  for (const [nombre,modelo] of Object.entries(catalogo)) {
    sala[nombre] = (col,fila,lado=0,frente=0,altura=0,giro=0) => {
      nivel.muebles.push({modelo,x:col+lado/82,z:fila-frente/82,y:altura/82,giro:giro*Math.PI/180});
    };
  }
  montar(sala);
  NIVELES.push(nivel);
}
function acechador(x,z) { return {tipo:0,x,z}; }
function corredor(x,z) { return {tipo:1,x,z}; }
function vigia(x,z) { return {tipo:2,x,z}; }
