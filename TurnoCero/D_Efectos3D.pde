// ============================================================================
// PERSONALIZAR EFECTOS 3D, PROYECTILES, SANGRE, CLIMA Y REJILLAS
// ============================================================================
// Aquí cambias colores, tamaños, velocidades y cantidades de los efectos 3D.

final ConfigEfectos3D efectos3D = new ConfigEfectos3D();

class ConfigEfectos3D {
  // --------------------------------------------------------------------------
  // 1. ORBES / PROYECTILES ENEMIGOS Y DEVUELTOS CON PARRY
  // --------------------------------------------------------------------------
  float velocidadOrbe          = 360;
  float velocidadOrbeDevuelto  = 790;
  float radioOrbe              = 12;
  float radioOrbeDevuelto      = 10;
  float vidaOrbe               = 2.6;
  float velocidadGiroOrbe      = 14;
  float velocidadGiroDevuelto  = 23;
  int   colorOrbeEnemigo       = #FF75B0;
  int   colorOrbeEnergia       = #F755A2;
  int   colorOrbeDevuelto      = #92FFDD;
  int   colorOrbeDevueltoEnerg = #70F8D4;
  int   colorOrbeNucleo        = #FFEACF;
  int   segmentosEstelaOrbe    = 4;
  int   danoOrbe               = 20;
  int   danoOrbeDevuelto       = 84;
  float radioExplosionDevuelto = 79;
  int   danoExplosionDevuelto  = 37;

  // --------------------------------------------------------------------------
  // 2. TRAZOS DE DISPARO, EXPLOSIONES Y ONDA DE PARRY
  // --------------------------------------------------------------------------
  int   colorTrazoNormal       = #FFC879;
  int   colorTrazoPulso        = #84F8F0;
  float grosorTrazoNormal      = 1.4;
  float grosorTrazoPulso       = 3.0;
  float duracionTrazoNormal    = 0.045;
  float duracionTrazoPulso     = 0.11;

  int   colorExplosion         = #FFA47B;
  float radioExplosion         = 112;
  int   danoExplosion          = 58;

  int   colorOndaParry         = #6AC7FF;
  float radioOndaParry         = 83;
  float duracionOnda           = 0.30;

  // --------------------------------------------------------------------------
  // 3. PARTÍCULAS, CHISPAS Y CASCOTES
  // --------------------------------------------------------------------------
  float tamanoParticula        = 4.0;
  float gravedadParticulas     = 410;
  int   colorChispasPared      = DEFAULT;  // DEFAULT = usa el color acento de la zona
  int   colorChispasOrbe       = #F789BA;
  int   colorChispasEsquive    = #7DE8EE;
  int   colorChispasParry      = #A8FFF0;
  int   colorCascotes          = #796872;
  int   cantidadCascotes       = 9;

  // --------------------------------------------------------------------------
  // 4. SANGRE, GOTAS, FRAGMENTOS Y MANCHAS
  // --------------------------------------------------------------------------
  boolean sangreActiva         = true;
  int   gotasPorImpacto        = 9;
  int   gotasPorMuerte         = 28;
  int   fragmentosPorMuerte    = 3;
  int   colorSangreOscura      = #781B31;
  int   colorSangreClara       = #D63F50;
  int   colorFragmentoCarne    = #5F2736;
  int   colorFragmentoHueso    = #C99A82;
  float escalaManchaMuerte     = 2.15;
  int   maxManchasSuelo        = 130;
  int   maxSangreEnMuros       = 42;

  // --------------------------------------------------------------------------
  // 5. REJILLAS DE ASEDIO, LLUVIA Y LUCES DE ALARMA
  // --------------------------------------------------------------------------
  int   colorRejilla           = #717480;
  int   colorDestelloRejilla   = #CF896A;
  float segundosCaidaRejilla   = 0.85;

  int   cantidadLluvia         = 148;
  int   colorLluvia            = #94C7EB;
  int   opacidadLluvia         = 130;
  float velocidadLluvia        = 320;
  float largoLluvia            = 12;

  int   colorAlarmaAsalto      = #ED262D;
  int   colorPuestoInactivo    = #3E4551;
  int   colorPuestoListo       = #E6B981;
  int   colorPuestoActivo      = #FF4559;
  int   colorPuertaAbierta     = #77FFD0;
  int   colorPuertaAlarma      = #FF566F;
}
