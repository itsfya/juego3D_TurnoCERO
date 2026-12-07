// ============================================================================
// TRADUCTOR DECLARATIVO DE ZONAS Y CAJAS SÓLIDAS DE MOBILIARIO (1:1 Processing)
// ============================================================================
// Guarda tanto coordenadas WebGL (en casillas) como coordenadas exactas de
// Processing (px = col*82 + lado, py = -altura, pz = -fila*82 + frente) y las
// cajas sólidas exactas de F_Modelos.pde para colisión y raycasting idénticos.

const NIVELES = [];

const catalogo = {
  mesa: "M", silla: "C", taquilla: "L", taquillaClara: "l",
  estanteria: "E", banco: "B", atril: "K", carro: "U",
  bobinaCable: "u", compresor: "A", barandal: "R", tabique: "P",
  expediente: "F", taza: "t", lamparaMesa: "H",
  caja: "v", cajaMadera: "w", cajaLaton: "y", cajaAlta: "z",
  archivador1: "1", archivador2: "2", archivador3: "3",
  archivador4: "4", archivador5: "5", archivador6: "6",
  libro: "b", jeringa: "j", bandeja: "h"
};

// PiezaSolida(x, y, z, mitadX, mitadY, mitadZ) exacta de F_Modelos.pde (en unidades Processing)
const SOLIDOS_MUEBLE = {
  M: [[0, -33, 0, 33, 2, 16], [-28, -15.5, -12, 1.5, 15.5, 1.5], [-28, -15.5, 12, 1.5, 15.5, 1.5], [28, -15.5, -12, 1.5, 15.5, 1.5], [28, -15.5, 12, 1.5, 15.5, 1.5], [-21, -24, 0, 9, 7, 13]],
  C: [[0, -18, 0, 11, 1.5, 10], [0, -31, 9, 11, 7.5, 1.4], [-9, -19, 9, 1.25, 19, 1.25], [9, -19, 9, 1.25, 19, 1.25]],
  L: [[0, -39, 0, 10.75, 39, 14], [0, -40, 14.8, 9.5, 35.5, 0.9]],
  l: [[0, -39, 0, 10.75, 39, 14], [0, -40, 14.8, 9.5, 35.5, 0.9]],
  E: [[0, -38, 0, 33, 38, 13]],
  B: [[-27, -11, 0, 2.5, 11, 11], [27, -11, 0, 2.5, 11, 11], [0, -21, 0, 34.5, 2, 11.5], [0, -36, -10, 34, 5.5, 1.75]],
  K: [[0, -2, 0, 12, 2, 10.5], [0, -24, 0, 3, 22.5, 3], [0, -47, 0, 16, 1.5, 10]],
  U: [[0, -9, 0, 22, 2, 13], [-20, -19, 0, 1.5, 10, 3], [20, -19, 0, 1.5, 10, 3]],
  u: [[0, -20, 0, 19.25, 20, 20]],
  A: [[0, -3, 0, 34.5, 3, 18], [0, -25, 0, 29.5, 15, 15], [-9, -45, 0, 11, 6, 8]],
  R: [[-30, -22, 0, 1.75, 22, 1.75], [30, -22, 0, 1.75, 22, 1.75], [0, -24, 0, 41, 1.25, 1.25], [0, -44, 0, 41, 1.75, 1.75]],
  P: [[0, -18, 0, 40, 18, 3], [-39, -43, 0, 2, 43, 3.5], [39, -43, 0, 2, 43, 3.5], [0, -84, 0, 40, 2, 3.5], [0, -39, 0, 40, 1.5, 3.5]],
  v: [[0, -8.5, 0, 9, 8.5, 10]],
  w: [[0, -8.5, 0, 9, 8.5, 10]],
  y: [[0, -5, 0, 8.5, 5, 8.5]],
  z: [[0, -5.5, 0, 10, 5.5, 9]]
};

const OBJETOS_PEQUENOS = new Set(["F", "t", "H", "b", "j", "h", "1", "2", "3", "4", "5", "6"]);

function definirNivel(nombre, plano, montar) {
  const nivel = {
    nombre,
    plano,
    puntos: {},
    muebles: [],
    casillasMuebles: Array.from({ length: plano.length }, () => Array.from({ length: plano[0].length }, () => [])),
    luces: [],
    patrulla: [],
    oleadas: [],
    suministros: []
  };

  const sala = {
    ubicar(tipo, col, fila) {
      nivel.puntos[tipo] = { x: col, z: fila, col, fila, px: col * 82, pz: -fila * 82 };
    },
    lampara(col, fila, lado, frente, color) {
      nivel.luces.push({
        col, fila, color,
        x: col + lado / 82,
        z: fila - frente / 82,
        px: col * 82 + lado,
        pz: -fila * 82 + frente
      });
    },
    enemigo(tipo, col, fila) {
      nivel.patrulla.push({ tipo, x: col, z: fila, col, fila });
    },
    oleada(...grupo) {
      nivel.oleadas.push(grupo);
    },
    suministro(tipo, col, fila) {
      nivel.suministros.push({ tipo, x: col, z: fila, col, fila, px: col * 82, pz: -fila * 82 });
    }
  };

  for (const [nombreModelo, claveMalla] of Object.entries(catalogo)) {
    sala[nombreModelo] = (col, fila, lado = 0, frente = 0, altura = 0, giroGrados = 0) => {
      const giroRad = ((giroGrados % 360) * Math.PI) / 180;
      const ocupaPaso = !OBJETOS_PEQUENOS.has(claveMalla) && altura < 65;
      const solidos = SOLIDOS_MUEBLE[claveMalla] || [];
      let anchoSombra = 0, fondoSombra = 0;
      for (const s of solidos) {
        anchoSombra = Math.max(anchoSombra, Math.abs(s[0]) + s[3]);
        fondoSombra = Math.max(fondoSombra, Math.abs(s[2]) + s[5]);
      }
      const item = {
        modelo: claveMalla,
        col, fila, lado, frente, altura,
        x: col + lado / 82,
        z: fila - frente / 82,
        y: altura / 82,
        px: col * 82 + lado,
        py: -altura,
        pz: -fila * 82 + frente,
        giro: giroRad,
        seno: Math.sin(giroRad),
        coseno: Math.cos(giroRad),
        ocupaPaso,
        solidos,
        anchoSombra,
        fondoSombra
      };
      nivel.muebles.push(item);
      if (fila >= 0 && fila < plano.length && col >= 0 && col < plano[0].length) {
        nivel.casillasMuebles[fila][col].push(item);
      }
    };
  }

  montar(sala);
  NIVELES.push(nivel);
}

function acechador(col, fila) { return { tipo: 0, x: col, z: fila, col, fila }; }
function corredor(col, fila)  { return { tipo: 1, x: col, z: fila, col, fila }; }
function vigia(col, fila)     { return { tipo: 2, x: col, z: fila, col, fila }; }
