// El menú y el HUD leen la partida. Solo los controles envían acciones al juego.
const $ = id => document.getElementById(id);
const panel=$("panel"), contenido=$("contenido"), visor=$("visor"), ctx=visor.getContext("2d");
let juego,escena,activo=false,modo="",ultimo=0,toque=null;
$("sector").value=limitar(AJUSTES.NIVEL_INICIAL,1,3)-1;
function sonidoListo(){
  try{const AudioWeb=window.AudioContext||window.webkitAudioContext;
    if(AudioWeb){audioJuego??=new AudioWeb();audioJuego.resume().catch(()=>{});}}catch{}
}
function iniciar(indice){
  sonidoListo();
  try{
    escena??=new Escena($("mundo")); juego=new Partida(indice);escena.cargar(juego);
    panel.close();teclas.clear();$("portada").hidden=true;$("juego").hidden=false;activo=true;ultimo=performance.now();
  }catch(error){abrir("Compatibilidad","<p></p>");contenido.querySelector("p").textContent=error.message;}
}
function abrir(titulo,html){
  activo=false;teclas.clear();toque=null;modo=titulo;
  contenido.innerHTML="<h2></h2>"+html;contenido.firstChild.textContent=titulo;
  if(!panel.open)panel.showModal();
}
function volver(){
  panel.close();teclas.clear();toque=null;
  if(!$("juego").hidden && !juego.fin){activo=true;ultimo=performance.now();}
}
function portada(){
  activo=false;panel.close();$("portada").hidden=false;$("juego").hidden=true;juego=null;teclas.clear();
}
function pausa(){if(!juego || juego.fin)return;abrir("En pausa",'<button id="seguir" class="principal">Continuar</button><button id="teclas">Controles</button><button id="salir">Portada</button>');
  $("seguir").onclick=volver;$("teclas").onclick=ayuda;$("salir").onclick=portada;}
function ayuda(){abrir("Controles",`<p><b>Exploración</b><br>WASD para caminar. Flechas para girar y mirar. V salta, C desliza y Shift impulsa.</p>
<p><b>Combate</b><br>Espacio o clic dispara. R recarga, 1–7 cambia de arma, Q golpea y F devuelve orbes con el escudo.</p>
<p><b>Misión</b><br>E recoge y activa. H indica las coordenadas del objetivo. En el puesto fijo, apunta con el ratón o las flechas.</p>
<p><b>Pantalla táctil</b><br>Usa la cruceta para caminar y arrastra en la escena para mirar. En el puesto, toca al enemigo para apuntar y disparar.</p>`);}
function ajustes(){
  abrir("Ajustes",'<div class="opciones"></div><p><label>Campo visual <input id="vision" type="range" min="45" max="100"><output id="grados"></output></label></p>');
  const nombres={LUCES:"Luces",BRILLOS:"Halos",SOMBRAS:"Sombras",LLUVIA:"Lluvia",MINIMAPA:"Minimapa",BORDES:"Bordes",MOSTRAR_ARMA:"Ver arma",BALANCEO_CAMARA:"Balanceo",ENEMIGOS:"Enemigos",MOVIMIENTO_ENEMIGO:"Movimiento enemigo",ATAQUES_ENEMIGOS:"Ataques enemigos",ANIMAR_ENEMIGOS:"Animaciones",JEFES:"Jefes",ARMAS_DE_FUEGO:"Armas de fuego",SONIDO:"Sonido"};
  for(const [k,nombre] of Object.entries(nombres)){
    const label=document.createElement("label"),input=document.createElement("input");
    input.type="checkbox";input.checked=AJUSTES[k];input.onchange=()=>AJUSTES[k]=input.checked;
    label.append(input,nombre);contenido.querySelector(".opciones").append(label);
  }
  $("vision").value=AJUSTES.VISION_GRADOS;$("grados").value=AJUSTES.VISION_GRADOS+"°";
  $("vision").oninput=e=>{$("grados").value=e.target.value+"°";AJUSTES.VISION_GRADOS=Number(e.target.value);};
}
function compartir(){
  abrir("Compartir el juego",'<p id="nota"></p><canvas id="codigo" hidden></canvas><p><a id="guardar" hidden download="Turno-Cero-QR.png">Descargar QR en PNG</a></p>');
  if(location.protocol==="file:" || ["localhost","127.0.0.1"].includes(location.hostname)){
    $("nota").textContent="Abre la dirección publicada o la dirección de red del servidor para generar un QR que otro dispositivo pueda usar.";return;
  }
  const url=new URL("./",location.href).href;
  const qr=new CrearQR(-1,0);qr.addData(url);qr.make();
  const n=qr.getModuleCount(),c=$("codigo"),g=c.getContext("2d");c.width=c.height=(n+8)*8;c.hidden=false;
  g.fillStyle="white";g.fillRect(0,0,c.width,c.height);g.fillStyle="#101515";
  for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(qr.isDark(y,x))g.fillRect((x+4)*8,(y+4)*8,8,8);
  $("nota").textContent=url;$("guardar").hidden=false;$("guardar").href=c.toDataURL();
}
$("compartir").onclick=compartir;$("ajustes").onclick=ajustes;$("ayuda").onclick=ayuda;
$("entregables").onclick=()=>abrir("Entregables del proyecto",`<p>El juego funciona directamente aquí en WebGL. Si deseas descargar la versión completa de escritorio o consultar la documentación del proyecto:</p>
<p><a href="descargas/TurnoCero-CodigoFuente-y-Ejecutable.zip" download style="color:var(--oro)">⬇ Descargar Código Fuente Processing + Ejecutable Windows (.zip)</a></p>
<p><a href="descargas/Manual-de-Usuario.pdf" target="_blank" style="color:var(--verde)">📘 Abrir Manual de Usuario (.pdf)</a></p>
<p><a href="descargas/Manual-Tecnico.pdf" target="_blank" style="color:var(--verde)">🛠 Abrir Manual Técnico (.pdf)</a></p>`);
$("iniciar").onclick=()=>iniciar(Number($("sector").value));$("cerrar").onclick=()=>juego?.fin?portada():volver();
$("pausar").onclick=pausa;panel.oncancel=e=>{e.preventDefault();juego?.fin?portada():volver();};
function terminar(){
  const sigue=juego.fin==="siguiente",victoria=juego.fin==="victoria";
  abrir(sigue?"Sector liberado":victoria?"Incursión completada":"Has caído",'<p></p><button class="principal" id="otra"></button><button id="salir">Portada</button>');
  contenido.querySelector("p").textContent=juego.nivel.nombre+" · "+juego.bajas+" bajas";
  $("otra").textContent=sigue?"Entrar al siguiente sector":victoria?"Nueva campaña":"Reintentar sector";
  $("otra").onclick=()=>iniciar(sigue?juego.indice+1:victoria?0:juego.indice);$("salir").onclick=portada;
}
addEventListener("keydown",e=>{
  if(!activo){if(e.code==="Enter" && !panel.open && e.target===document.body)$("iniciar").click();return;}
  e.preventDefault();if(e.code==="Escape"){pausa();return;}
  teclas.add(e.code);if(!e.repeat)juego.accion(e.code);
});
addEventListener("keyup",e=>teclas.delete(e.code));
addEventListener("blur",()=>{if(activo)pausa();});
document.addEventListener("visibilitychange",()=>{if(document.hidden && activo)pausa();});
function apuntar(e){juego.miraX=2*e.clientX/innerWidth-1;juego.miraY=1-2*e.clientY/innerHeight;}
visor.onpointerdown=e=>{
  if(!activo)return;visor.setPointerCapture(e.pointerId);toque={id:e.pointerId,x:e.clientX,y:e.clientY};
  if(juego.fija)apuntar(e);
  if(juego.fija || e.pointerType==="mouse"){juego.disparar();teclas.add("Space");}
};
visor.onpointermove=e=>{
  if(!activo)return;
  if(juego.fija){if(e.pointerType==="mouse" || toque)apuntar(e);return;}
  if(toque?.id!==e.pointerId)return;
  juego.yaw+=(e.clientX-toque.x)*.006;juego.pitch=limitar(juego.pitch-(e.clientY-toque.y)*.006,-.9,.9);
  toque.x=e.clientX;toque.y=e.clientY;
};
visor.onpointerup=visor.onpointercancel=()=>{toque=null;teclas.delete("Space");};
for(const b of document.querySelectorAll("[data-key]")){
  const k=b.dataset.key;b.onpointerdown=e=>{if(!activo)return;e.preventDefault();b.setPointerCapture(e.pointerId);
    if(k==="Arma")juego.cambiar(juego.arma+1);else {teclas.add(k);juego.accion(k);if(k==="Space")juego.disparar();}};
  b.onpointerup=b.onpointercancel=()=>teclas.delete(k);
}
function mapa(j,w){
  const cel=Math.max(2,Math.min(5,Math.floor(w/150))),ox=w-12-cel*25,oy=54;
  ctx.fillStyle="#111b20df";ctx.fillRect(ox-4,oy-4,cel*25+8,cel*22+8);
  j.nivel.plano.forEach((r,z)=>[...r].forEach((t,x)=>{ctx.fillStyle=t==="#"?"#414956":"#202b30";ctx.fillRect(ox+x*cel,oy+z*cel,cel,cel);}));
  for(const k of j.destinos()){const p=j.puntos[k];ctx.fillStyle="#ffc474";ctx.fillRect(ox+(p.x-.3)*cel,oy+(p.z-.3)*cel,cel*1.6,cel*1.6);}
  ctx.save();ctx.translate(ox+(j.x+.5)*cel,oy+(j.z+.5)*cel);ctx.rotate(-j.yaw);ctx.fillStyle="#9ef0ce";
  ctx.beginPath();ctx.moveTo(0,cel*1.4);ctx.lineTo(-cel,-cel);ctx.lineTo(cel,-cel);ctx.fill();ctx.restore();
}
function arma(j,w,h){
  ctx.save();const s=Math.min(w/590,h/320);ctx.translate(w*.56,h+Math.sin(j.pasos)*2+j.flash*85);ctx.scale(s,s);
  const colores=["#aa9272","#b28756","#53b7ad","#dfab58","#9bc5da","#b18aaa","#cb7a65"];
  const largo=48+j.arma*4,ancho=j.arma===1?32:21;
  ctx.fillStyle="#171a1b";ctx.beginPath();ctx.moveTo(-55,3);ctx.lineTo(-ancho,-largo);ctx.lineTo(-8,-largo-15);
  ctx.lineTo(16,-largo-15);ctx.lineTo(ancho,-largo);ctx.lineTo(50,3);ctx.fill();
  ctx.fillStyle="#626664";ctx.fillRect(-12,-largo-14,25,15);ctx.fillStyle="#232929";ctx.fillRect(-7,-largo-14,14,8);
  ctx.fillStyle=colores[j.arma];ctx.fillRect(-11,-largo,22,6);ctx.fillRect(-19,-largo+15,38,3);
  ctx.fillStyle="#363c3b";for(let i=0;i<5;i++)ctx.fillRect(-19-i,-largo+22+i*6,39+i*2,3);
  if(j.flash>.04){ctx.fillStyle="#ffe5a1";ctx.beginPath();ctx.moveTo(-11,-largo-14);ctx.lineTo(-14,-largo-39);ctx.lineTo(0,-largo-30);
    ctx.lineTo(7,-largo-57);ctx.lineTo(14,-largo-19);ctx.fill();}
  ctx.restore();
}
function hud(j){
  const w=innerWidth,h=innerHeight;if(visor.width!==w||visor.height!==h){visor.width=w;visor.height=h;}ctx.clearRect(0,0,w,h);
  if(AJUSTES.BORDES){const grad=ctx.createRadialGradient(w/2,h/2,h*.18,w/2,h/2,Math.max(w,h)*.63);grad.addColorStop(0,"transparent");
    grad.addColorStop(1,"#040908ac");ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);}
  if(AJUSTES.BRILLOS)for(const l of j.nivel.luces){
    const p=proyectar(j,l.x,1.60,l.z);if(!p||p.z<.25||p.z>7||Math.abs(p.x)>1.2||!j.visible(j,l))continue;
    const x=(p.x+1)*w/2,y=(1-p.y)*h/2,r=Math.min(60,h*.13/p.z),g=ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,l.color+"84");g.addColorStop(1,l.color+"00");ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);
  }
  if(AJUSTES.LLUVIA && j.indice===2){ctx.strokeStyle="#acbdcc61";ctx.beginPath();for(let i=0;i<60;i++){
    const x=(i*73+j.reloj*28)%w,y=(i*97+j.reloj*295)%h;ctx.moveTo(x,y);ctx.lineTo(x-2,y-9);}ctx.stroke();}
  if(AJUSTES.MOSTRAR_ARMA && AJUSTES.ARMAS_DE_FUEGO)arma(j,w,h);
  const x=(1+(j.fija?j.miraX:0))*w/2,y=(1-(j.fija?j.miraY:0))*h/2;
  ctx.strokeStyle=j.parry>0?"#65efff":"#f4e8cc";ctx.lineWidth=2;ctx.beginPath();
  for(let i=0;i<4;i++){const a=i*Math.PI/2;ctx.moveTo(x+Math.cos(a)*4,y+Math.sin(a)*4);ctx.lineTo(x+Math.cos(a)*10,y+Math.sin(a)*10);}ctx.stroke();
  if(j.herida>0 || j.parry>0){ctx.fillStyle=j.parry>0?"#53d9ff27":"#ad163034";ctx.fillRect(0,0,w,h);}
  if(AJUSTES.MINIMAPA)mapa(j,w);
  $("sectorActual").textContent="0"+(j.indice+1)+"  /  "+j.nivel.nombre.toUpperCase();$("objetivo").textContent=j.objetivo();
  $("vida").textContent="VIDA   "+Math.ceil(Math.max(0,j.salud));$("escudo").textContent="CAMPO   "+Math.ceil(j.escudo);
  $("municion").textContent=AJUSTES.ARMAS_DE_FUEGO?ARMAS[j.arma][0]+"  ·  "+(j.recarga?"Recargando":j.cargadores[j.arma]+" / "+j.reserva[j.arma]):"Martillo de arco · Q";
  const cerca=j.destinos().some(k=>distancia(j,j.puntos[k])<1.08);
  $("mensaje").textContent=j.avisoHasta>j.reloj?j.aviso:cerca?"E · Usar":j.fija?"Puesto fijo · Apunta y dispara · E para moverte":"";
}
function cuadro(t){
  if(activo){const dt=Math.min(.05,Math.max(0,(t-ultimo)/1000));juego.actualizar(dt);escena.cuadro(juego);hud(juego);if(juego.fin)terminar();}
  ultimo=t;requestAnimationFrame(cuadro);
}
requestAnimationFrame(cuadro);
