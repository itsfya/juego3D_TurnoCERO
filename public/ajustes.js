// Cambia un valor, guarda y recarga la página. Los ajustes del menú duran una sesión.
const AJUSTES = {
  LUCES: true, BRILLOS: true, SOMBRAS: true, LLUVIA: true,
  MINIMAPA: true, BORDES: true, MOSTRAR_ARMA: true, BALANCEO_CAMARA: true,
  VISION_GRADOS: 62, NIVEL_INICIAL: 1, GIRO_TECLADO: 2.33,
  ENEMIGOS: true, MOVIMIENTO_ENEMIGO: true, ATAQUES_ENEMIGOS: true,
  ANIMAR_ENEMIGOS: true, JEFES: true, ARMAS_DE_FUEGO: true, SONIDO: true,
  // Modelos disponibles del 0 al 5. Orden: acechador, corredor, vigía y los tres jefes.
  FIGURAS: [0,1,2,3,4,5],
  // 0 = golpe, 1 = embestida, 2 = orbe.
  ATAQUE_POR_TIPO: [0,1,2]
};
const ARMAS = [
  // Nombre, cargador, daño, disparos por segundo, perdigones.
  ["Pistola",12,29,3.7,1], ["Escopeta",6,16,1.55,7],
  ["Rifle de pulsos",24,23,7.6,1], ["Clavador",5,102,1.8,1],
  ["Arco de plasma",12,23,3.5,3], ["Aguijón",36,12,12.8,1], ["Rompealmas",4,92,1.6,1]
];
