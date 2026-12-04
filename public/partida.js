// Reglas de la campaña. x y z se miden en casillas y el tiempo en segundos.
const limitar = (n,min,max) => Math.max(min,Math.min(max,n));
const distancia = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
const teclas = new Set();
let audioJuego;
function sonido(frecuencia, duracion=.12, tipo="triangle") {
  if (!AJUSTES.SONIDO || !audioJuego) return;
  const t=audioJuego.currentTime, osc=audioJuego.createOscillator(), vol=audioJuego.createGain();
  osc.type=tipo; osc.frequency.setValueAtTime(frecuencia,t);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30,frecuencia*.3),t+duracion);
  vol.gain.setValueAtTime(.075,t); vol.gain.exponentialRampToValueAtTime(.001,t+duracion);
  osc.connect(vol); vol.connect(audioJuego.destination); osc.start(t); osc.stop(t+duracion);
}

class Partida {
  constructor(indice) {
    this.indice=limitar(indice,0,NIVELES.length-1);
    this.nivel=NIVELES[this.indice]; this.puntos=this.nivel.puntos;
    Object.assign(this,this.puntos.INICIO);
    this.yaw=0; this.pitch=0; this.altura=0; this.vy=0;
    this.salud=100; this.escudo=100; this.bajas=0; this.reloj=0;
    this.arma=0; this.cargadores=ARMAS.map(a=>a[1]); this.reserva=ARMAS.map(a=>a[1]*6);
    this.fase="buscar"; this.patrulla=false; this.ola=0; this.mecanismos=new Set();
    this.objetos=this.nivel.suministros.map(o=>({...o}));
    this.enemigos=[]; this.caidos=[]; this.orbes=[]; this.manchas=[];
    this.espera=0; this.recarga=0; this.parry=0; this.parryEspera=0;
    this.desliz=0; this.impulso=0; this.impulsoEspera=0; this.rapidez=0;
    this.flash=0; this.herida=0; this.ultimoDano=-10; this.pasos=0; this.aviso=""; this.avisoHasta=0;
    this.miraX=0; this.miraY=0; this.fin=""; this.ascensor=0;
  }
  avisar(texto) { this.aviso=texto; this.avisoHasta=this.reloj+2; }
  get fija() { return this.fase==="oleadas" && !this.puestoLibre && AJUSTES.MOVIMIENTO_ENEMIGO && AJUSTES.ARMAS_DE_FUEGO; }
  get puerta() { return ["puesto","jefe","salida"].includes(this.fase); }
  get ojo() { return (this.desliz>0?.4:.76)+this.altura+(AJUSTES.BALANCEO_CAMARA?.018*Math.sin(this.pasos):0); }
  baldosa(x,z) { return this.nivel.plano[Math.round(z)]?.[Math.round(x)] || "#"; }
  muro(x,z,actor=false) {
    const t=this.baldosa(x,z);
    if ("#xmdsg".includes(t)) return true;
    if (t==="|") return !this.puerta;
    if (!actor && (t==="J" || t==="T") && Math.abs(x-Math.round(x))<.17)
      return t==="J" ? this.altura<.23 : this.desliz<=0;
    return false;
  }
  libre(x,z,r=.16,actor=false) {
    for(const dx of [-r,r]) for(const dz of [-r,r]) if(this.muro(x+dx,z+dz,actor))return false;
    for(const m of this.nivel.muebles) {
      if (!"MCLlEBKUAuRP".includes(m.modelo) || Math.abs(m.x-x)>.9 || Math.abs(m.z-z)>.9) continue;
      const dx=x-m.x,dz=z-m.z,c=Math.cos(m.giro),s=Math.sin(m.giro);
      const medidas={M:[.39,.19],C:[.13,.13],L:[.13,.18],l:[.13,.18],R:[.49,.035],P:[.49,.045],K:[.17,.12],E:[.39,.16]};
      const [a,b]=medidas[m.modelo]||[.30,.18];
      if(Math.abs(dx*c+dz*s)<a+r && Math.abs(-dx*s+dz*c)<b+r)return false;
    }
    return true;
  }
  mover(obj,dx,dz,actor=false) {
    if(this.libre(obj.x+dx,obj.z,.15,actor))obj.x+=dx;
    if(this.libre(obj.x,obj.z+dz,.15,actor))obj.z+=dz;
  }
  visible(a,b) {
    const pasos=Math.ceil(distancia(a,b)*5);
    for(let i=1;i<pasos;i++)if(this.muro(a.x+(b.x-a.x)*i/pasos,a.z+(b.z-a.z)*i/pasos,true))return false;
    return true;
  }
  objetivo() {
    if(this.fase==="buscar")return ["Busca la bobina","Busca la llave","Busca el rotor"][this.indice];
    if(this.fase==="reparar")return this.indice===1?"Activa los dos generadores":"Instala la pieza";
    if(this.fase==="puesto")return "Activa el puesto de defensa";
    if(this.fase==="oleadas")return "Resiste la oleada "+this.ola+" / "+this.nivel.oleadas.length;
    if(this.fase==="jefe")return "Derrota a "+["El Capataz","La Bobina","El Celador"][this.indice];
    return this.ascensor>0?"Espera al ascensor":"Alcanza la salida";
  }
  destinos() {
    if(this.fase==="buscar")return ["PIEZA"];
    if(this.fase==="reparar")return Object.keys(this.puntos).filter(k=>k.startsWith("MECANISMO")&&!this.mecanismos.has(k));
    return {puesto:["PUESTO"],salida:["SALIDA"]}[this.fase]||[];
  }
  interactuar() {
    if(this.fija){
      this.puestoLibre=true;this.miraX=this.miraY=0;
      this.avisar("Movimiento libre · Completa la oleada");return;
    }
    const id=this.destinos().find(k=>distancia(this,this.puntos[k])<1.08);
    if(!id){ this.avisar(this.objetivo());return; }
    sonido(540);
    if(id==="PIEZA")this.fase="reparar";
    else if(id.startsWith("MECANISMO")){
      this.mecanismos.add(id); if(!this.destinos().length)this.fase="puesto";
    } else if(id==="PUESTO"){
      this.fase="oleadas"; this.yaw=0;this.pitch=0;this.miraX=this.miraY=0;
      Object.assign(this,this.puntos.PUESTO);this.siguienteOleada();
    } else if(id==="SALIDA" && this.ascensor<=0)this.fin=this.indice===2?"victoria":"siguiente";
  }
  aparecer(datos,jefe=false) {
    this.enemigos.push({...datos,jefe,vida:jefe?280+70*this.indice:[58,48,92][datos.tipo],
      fase:this.enemigos.length*1.7,espera:.9+Math.random(),carga:0,oleada:this.fase==="oleadas"});
  }
  siguienteOleada() {
    if(AJUSTES.ENEMIGOS && this.ola<this.nivel.oleadas.length){
      for(const ficha of this.nivel.oleadas[this.ola++])this.aparecer(ficha);
      this.cargadores[this.arma]=ARMAS[this.arma][1];this.reserva[this.arma]+=12;
    } else if(AJUSTES.ENEMIGOS && AJUSTES.JEFES){
      this.fase="jefe"; this.aparecer({...this.puntos.JEFE,tipo:this.indice+3},true);
    } else this.liberar();
  }
  liberar(){this.fase="salida";this.orbes=[];this.ascensor=this.indice===2?2:0;}
  recargar(){if(this.recarga || !this.reserva[this.arma] || this.cargadores[this.arma]>=ARMAS[this.arma][1])return;
    this.recarga=1;sonido(155); }
  cambiar(i){this.arma=(i+ARMAS.length)%ARMAS.length; this.recarga=0;}
  defensa(){if(this.parryEspera<=0){this.parry=.38;this.parryEspera=.8;sonido(740,.17);}}
  dano(n) {
    if(this.parry>0){this.escudo=Math.min(100,this.escudo+8);sonido(930);return;}
    if(this.impulso>0)return;
    const absorbido=Math.min(n,this.escudo);this.escudo-=absorbido; this.salud-=n-absorbido;
    this.ultimoDano=this.reloj;this.herida=.22; if(this.salud<=0)this.fin="derrota";
  }
  herir(e,n) {
    if(e.vida<=0)return;
    e.vida-=n;e.impacto=.14;
    if(e.vida<=0){this.bajas++;this.caidos.push({...e});this.manchas.push({x:e.x,z:e.z});
      if(e.jefe)this.liberar();}
  }
  disparar(martillo=false) {
    if(this.espera>0 || this.fin || (!martillo && (!AJUSTES.ARMAS_DE_FUEGO || this.recarga)))return;
    const a=ARMAS[this.arma];
    if(!martillo && !this.cargadores[this.arma]){this.recargar();return;}
    this.espera=martillo?.38:1/a[3];this.flash=.095;sonido(martillo?83:130+this.arma*18,.14,"sawtooth");
    if(!martillo)this.cargadores[this.arma]--;
    let mejor=null, distanciaMin=Infinity, cabeza=false;
    for(const e of this.enemigos){
      if(e.vida<=0 || !this.visible(this,e))continue;
      const alto=e.jefe?1.48:.91, radio=e.jefe?.43:.26;
      const p=proyectar(this,e.x,alto*.53,e.z);
      if(!p || p.z>=distanciaMin)continue;
      const mx=this.fija?this.miraX:0, my=this.fija?this.miraY:0;
      if(martillo ? (p.z<1.32 && Math.abs(p.x)<.85) :
        (Math.abs(p.x-mx)<radio*p.fx/p.z && Math.abs(p.y-my)<alto*.53*p.fy/p.z)){
        mejor=e;distanciaMin=p.z;cabeza=my>p.y+alto*.23*p.fy/p.z;
      }
    }
    if(mejor)this.herir(mejor,(martillo?60:a[2]*a[4])*(cabeza?1.7:1));
  }
  accion(k) {
    if(k==="KeyE")this.interactuar();
    if(k==="KeyF")this.defensa();
    if(k==="KeyQ")this.disparar(true);
    if(k==="KeyR")this.recargar();
    if(k==="KeyV" && this.altura<=0 && !this.fija)this.vy=3.6;
    if(k==="KeyC" && !this.fija)this.desliz=.75;
    if(k.startsWith("Shift") && !this.fija && this.impulsoEspera<=0){this.impulso=.19;this.impulsoEspera=.68;}
    if(/^Digit[1-7]$/.test(k))this.cambiar(Number(k.slice(-1))-1);
    if(k==="KeyH")this.avisar(this.objetivo()+" · "+this.destinos().map(k=>this.puntos[k].x+", "+this.puntos[k].z).join(" / "));
  }
  actualizar(dt){
    this.reloj+=dt;
    for(const k of ["espera","parry","parryEspera","flash","herida","impulso","impulsoEspera","desliz","rapidez","ascensor"])
      this[k]=Math.max(0,this[k]-dt);
    if(this.recarga>0 && (this.recarga-=dt)<=0){const n=Math.min(ARMAS[this.arma][1]-this.cargadores[this.arma],this.reserva[this.arma]);
      this.cargadores[this.arma]+=n;this.reserva[this.arma]-=n;this.recarga=0;}
    if(this.reloj-this.ultimoDano>3)this.escudo=Math.min(100,this.escudo+7*dt);
    const eje=(a,b)=>Number(teclas.has(a))-Number(teclas.has(b));
    const giro=eje("ArrowRight","ArrowLeft"), vertical=eje("ArrowUp","ArrowDown");
    if(this.fija){this.miraX=limitar(this.miraX+giro*dt*1.8,-1,1);this.miraY=limitar(this.miraY+vertical*dt*1.8,-1,1);}
    else{
      this.yaw+=giro*dt*AJUSTES.GIRO_TECLADO;this.pitch=limitar(this.pitch+vertical*dt*1.5,-.9,.9);
      const adelante=eje("KeyW","KeyS") || (this.desliz || this.impulso?1:0),lado=eje("KeyD","KeyA");
      const v=(this.impulso?8:this.desliz?5.3:this.rapidez?4.5:3.1)*dt/Math.max(1,Math.hypot(adelante,lado));
      this.mover(this,(adelante*Math.sin(this.yaw)+lado*Math.cos(this.yaw))*v,(adelante*Math.cos(this.yaw)-lado*Math.sin(this.yaw))*v);
      if(adelante||lado)this.pasos+=dt*11;
    }
    this.vy-=10*dt;this.altura=Math.max(0,this.altura+this.vy*dt);if(!this.altura)this.vy=0;
    if(teclas.has("Space"))this.disparar();
    if(!this.patrulla && (this.indice>0 || this.z>3.65 || this.x>11.5)){
      this.patrulla=true;if(AJUSTES.ENEMIGOS)for(const e of this.nivel.patrulla)this.aparecer(e);
    }
    for(const o of this.objetos)if(!o.usado && distancia(this,o)<.6){
      o.usado=true;sonido(630);
      if(o.tipo==="SALUD")this.salud=Math.min(100,this.salud+30);
      if(o.tipo==="ESCUDO")this.escudo=100;
      if(o.tipo==="ACELERADOR")this.rapidez=6;
      if(o.tipo==="MUNICION")this.reserva=this.reserva.map((v,i)=>v+ARMAS[i][1]);
    }
    for(const e of this.enemigos)if(e.vida>0)this.actualizarEnemigo(e,dt);
    this.enemigos=this.enemigos.filter(e=>e.vida>0);
    if(this.fase==="oleadas"&&!this.enemigos.some(e=>e.oleada))this.siguienteOleada();
    for(const o of this.orbes){
      o.t-=dt;o.x+=o.dx*dt;o.z+=o.dz*dt;
      if(this.muro(o.x,o.z,true))o.t=0;
      if(!o.devuelto && distancia(o,this)<.46){
        if(this.parry>0){o.dx*=-1.6;o.dz*=-1.6;o.devuelto=true;sonido(890);}
        else{this.dano(17);o.t=0;}
      }
      if(o.devuelto)for(const e of this.enemigos)if(distancia(e,o)<.5){this.herir(e,80);o.t=0;break;}
    }
    this.orbes=this.orbes.filter(o=>o.t>0);
  }
  actualizarEnemigo(e,dt){
    const d=Math.max(.01,distancia(this,e)),dx=(this.x-e.x)/d,dz=(this.z-e.z)/d;
    e.impacto=Math.max(0,(e.impacto||0)-dt);
    if(d>9 && !e.oleada && !e.jefe)return;
    const tipo=e.jefe?(e.tipo===3?1:2):(AJUSTES.ATAQUE_POR_TIPO[e.tipo]??0);
    e.espera-=dt;
    if(e.carga>0){
      e.carga-=dt;
      if(e.carga<=0){
        if(tipo===2)this.orbes.push({x:e.x,z:e.z,dx:dx*3,dz:dz*3,t:4});
        else if(d<(tipo===1?1.65:.95) && this.visible(e,this))this.dano(e.jefe?24:12);
        e.espera=e.jefe?.95:1.5;
      }
    }else if(AJUSTES.ATAQUES_ENEMIGOS && d<(tipo===2?6:tipo===1?1.5:.8) && e.espera<=0 && this.visible(e,this)){
      e.carga=.55;
    }else if(AJUSTES.MOVIMIENTO_ENEMIGO && d>(tipo===2?2.5:.49)){
      const v=dt*(tipo===1?1.28:.82);
      this.mover(e,dx*v,dz*v,true);
    }
  }
}
// Comparte la proyección entre la mira y el dibujo. El eje vertical de pantalla crece hacia arriba.
let aspecto=1.6;
function proyectar(j,x,y,z){
  const dx=x-j.x,dz=z-j.z,dy=y-j.ojo;
  const delante=dx*Math.sin(j.yaw)+dz*Math.cos(j.yaw);
  const profundidad=delante*Math.cos(j.pitch)+dy*Math.sin(j.pitch);
  if(profundidad<.02)return null;
  const fy=1/Math.tan(limitar(AJUSTES.VISION_GRADOS,45,100)*Math.PI/360),fx=fy/aspecto;
  return {x:(dx*Math.cos(j.yaw)-dz*Math.sin(j.yaw))*fx/profundidad,
    y:(dy*Math.cos(j.pitch)-delante*Math.sin(j.pitch))*fy/profundidad,z:profundidad,fx,fy};
}
