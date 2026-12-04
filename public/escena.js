// WebGL dibuja triángulos. Las mallas de muebles y enemigos vienen del proyecto de Processing.
const VERTICE = `
attribute vec3 posicion, normal, pigmento;
attribute vec2 uv;
uniform vec3 origen, escala; uniform mediump vec3 ojo;
uniform vec2 rotacion, vista, lente;
uniform float sesgo;
varying vec3 mundo, n, color;
varying vec2 textura;
varying float profundidad;
void main(){
  vec3 p=posicion*escala;
  p.x+=p.y*sesgo;
  float c=cos(rotacion.x),s=sin(rotacion.x),b=cos(rotacion.y),a=sin(rotacion.y);
  p.yz=mat2(b,a,-a,b)*p.yz;
  p.xz=mat2(c,-s,s,c)*p.xz;
  mundo=p+origen;
  vec3 d=mundo-ojo;
  float lado=d.x*cos(vista.x)-d.z*sin(vista.x);
  float frente=d.x*sin(vista.x)+d.z*cos(vista.x);
  profundidad=frente*cos(vista.y)+d.y*sin(vista.y);
  float arriba=d.y*cos(vista.y)-frente*sin(vista.y);
  gl_Position=vec4(lado*lente.x,arriba*lente.y,profundidad*1.002-.061,profundidad);
  n=normal;n.xz=mat2(c,-s,s,c)*n.xz;color=pigmento;textura=uv;
}`;
const FRAGMENTO = `
precision mediump float;
uniform sampler2D muestra;
uniform vec3 foco[4],tono[4],tinte, ojo;
uniform float luces,emision;
varying vec3 mundo,n,color;varying vec2 textura;varying float profundidad;
void main(){
  vec3 N=normalize(n);vec3 V=normalize(ojo-mundo);
  vec3 luz=vec3(.37,.36,.40)+.31*max(0.,dot(N,normalize(vec3(-.25,.85,-.4))));
  for(int i=0;i<4;i++){
    vec3 d=foco[i]-mundo;float r=length(d);vec3 L=d/max(.001,r);
    luz+=tono[i]*(.22+.9*max(0.,dot(N,L))+.46*pow(max(0.,dot(N,normalize(L+V))),18.))/(1.+r*r*.65);
  }
  vec3 base=texture2D(muestra,textura).rgb*color*tinte;
  vec3 finalColor=base*mix(vec3(.94),luz,luces)+base*emision;
  gl_FragColor=vec4(mix(finalColor,vec3(.075,.052,.068),clamp(profundidad/30.,0.,.80)),1.);
}`;
function cubo(lista,x,y,z,w,h,d,color=[1,1,1],repetir=true){
  const caras=[
    [[1,0,0],[1,-1,-1],[1,-1,1],[1,1,1],[1,1,-1]],
    [[-1,0,0],[-1,-1,1],[-1,-1,-1],[-1,1,-1],[-1,1,1]],
    [[0,1,0],[-1,1,-1],[1,1,-1],[1,1,1],[-1,1,1]],
    [[0,-1,0],[-1,-1,1],[1,-1,1],[1,-1,-1],[-1,-1,-1]],
    [[0,0,1],[1,-1,1],[-1,-1,1],[-1,1,1],[1,1,1]],
    [[0,0,-1],[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1]]];
  for(const [n,...v] of caras)for(const i of [0,1,2,0,2,3]){
    const p=[x+v[i][0]*w/2,y+v[i][1]*h/2,z+v[i][2]*d/2];
    lista.push(...p,...n,...color,repetir?(n[0]?p[2]:p[0]):0,repetir?(n[1]?p[2]:-p[1]):0);
  }
}
function rgb(hex){return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);}
class Escena {
  constructor(canvas){
    const gl=this.gl=canvas.getContext("webgl",{alpha:false,antialias:false});
    if(!gl)throw Error("Activa la aceleración gráfica o abre el juego en un navegador con WebGL.");
    const programa=this.programa=gl.createProgram();
    for(const [tipo,texto] of [[gl.VERTEX_SHADER,VERTICE],[gl.FRAGMENT_SHADER,FRAGMENTO]]){
      const s=gl.createShader(tipo);gl.shaderSource(s,texto);gl.compileShader(s);
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
      gl.attachShader(programa,s);
    }
    gl.linkProgram(programa);if(!gl.getProgramParameter(programa,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(programa));
    gl.useProgram(programa);gl.enable(gl.DEPTH_TEST);
    this.u={};for(const nombre of ["origen","escala","ojo","rotacion","vista","lente","foco","tono","tinte","luces","emision","sesgo"])
      this.u[nombre]=gl.getUniformLocation(programa,["foco","tono"].includes(nombre)?nombre+"[0]":nombre);
    this.attrs=["posicion","normal","pigmento","uv"].map(k=>gl.getAttribLocation(programa,k));
    for(const loc of this.attrs)gl.enableVertexAttribArray(loc);
    this.texturas={};this.modelos={};this.grupos={};
    this.textura("blanco");
    for(const [clave,url] of Object.entries(TEXTURAS))this.textura(clave,url);
    for(const [clave,cadena] of Object.entries(MALLAS)){
      const bytes=Uint8Array.from(atob(cadena),c=>c.charCodeAt(0));
      const view=new DataView(bytes.buffer),v=[];
      for(let i=0;i<bytes.length;i+=12){
        for(let j=0;j<3;j++)v.push(view.getInt16(i+j*2,true)/32/82);
        for(let j=6;j<9;j++)v.push(view.getInt8(i+j)/126);
        for(let j=9;j<12;j++)v.push(bytes[i+j]/255);
        v.push(0,0);
      }
      this.modelos[clave]=this.buffer(v);
    }
    const caja=[];cubo(caja,0,0,0,1,1,1);this.caja=this.buffer(caja);
  }
  textura(nombre,url){
    const g=this.gl,t=this.texturas[nombre]=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);
    g.texImage2D(g.TEXTURE_2D,0,g.RGBA,1,1,0,g.RGBA,g.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]));
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR);
    if(url){const im=new Image();im.onload=()=>{g.bindTexture(g.TEXTURE_2D,t);
      g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,im);g.generateMipmap(g.TEXTURE_2D);
      g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);};im.src=url;}
  }
  buffer(v){const g=this.gl,b=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,new Float32Array(v),g.STATIC_DRAW);return {b,n:v.length/11};}
  cargar(j){
    for(const m of Object.values(this.grupos))this.gl.deleteBuffer(m.b);
    this.grupos={};const listas={};
    const bloque=(tex,...args)=>cubo(listas[tex]??=([]),...args);
    const muro=["muro-arsenal","muro-capilla","muro-azotea"][j.indice];
    const piso=["piso-taller","piso-nave","piso-azotea"][j.indice];
    j.nivel.plano.forEach((fila,z)=>[...fila].forEach((tile,x)=>{
      if(tile==="#"){
        if([[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dz])=>j.baldosa(x+dx,z+dz)!=="#"))
          bloque(muro,x,1,z,1,j.indice===2?1.55:2.3,1);
        return;
      }
      bloque(piso,x,-.05,z,1,.10,1);
      if(j.indice!==2)bloque("techo",x,2.10,z,1,.12,1);
      if("xdm".includes(tile))bloque("patina",x,.24,z,.84,.48,.84);
      if("sg".includes(tile))bloque(muro,x,.85,z,1,1.7,1);
      if(tile==="J")bloque("patina",x,.12,z,.13,.24,1,[1,.69,.35]);
      if(tile==="T")bloque("patina",x,1.3,z,.14,1.42,1,[.5,.8,.96]);
    }));
    for(const l of j.nivel.luces){
      bloque("patina",l.x,1.63,l.z,.21,.33,.19);
      bloque("blanco",l.x,1.60,l.z-.095,.13,.21,.014,rgb(l.color).map(n=>n*1.55));
    }
    for(const [k,v] of Object.entries(listas))this.grupos[k]=this.buffer(v);
  }
  dibujar(m,x=0,y=0,z=0,sx=1,sy=1,sz=1,giro=0,tinte=[1,1,1],emision=0,tex="blanco",balanceo=0,sesgo=0){
    if(!m)return;
    const g=this.gl,u=this.u;g.bindBuffer(g.ARRAY_BUFFER,m.b);
    this.attrs.forEach((loc,i)=>g.vertexAttribPointer(loc,i===3?2:3,g.FLOAT,false,44,i*12));
    g.bindTexture(g.TEXTURE_2D,this.texturas[tex]);
    g.uniform3f(u.origen,x,y,z);g.uniform3f(u.escala,sx,sy,sz);g.uniform2f(u.rotacion,giro,balanceo);
    g.uniform1f(u.sesgo,sesgo);
    g.uniform3fv(u.tinte,tinte);g.uniform1f(u.emision,emision);g.drawArrays(g.TRIANGLES,0,m.n);
  }
  cuadro(j){
    const g=this.gl,u=this.u,canvas=g.canvas,w=Math.round(Math.min(innerWidth*devicePixelRatio,1100)),h=Math.max(1,Math.round(w*innerHeight/innerWidth));
    if(canvas.width!==w || canvas.height!==h){canvas.width=w;canvas.height=h;}
    aspecto=w/h;g.viewport(0,0,w,h);g.clearColor(.105,.065,.09,1);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);
    const fy=1/Math.tan(limitar(AJUSTES.VISION_GRADOS,45,100)*Math.PI/360);
    g.uniform3f(u.ojo,j.x,j.ojo,j.z);g.uniform2f(u.vista,j.yaw,j.pitch);g.uniform2f(u.lente,fy/aspecto,fy);
    g.uniform1f(u.luces,AJUSTES.LUCES?1:0);
    const luces=[...j.nivel.luces].sort((a,b)=>distancia(a,j)-distancia(b,j)).slice(0,4);
    const focos=new Float32Array(12),tonos=new Float32Array(12);
    luces.forEach((l,i)=>{focos.set([l.x,1.55,l.z],3*i);tonos.set(rgb(l.color),3*i);});
    if(j.flash>0){focos.set([j.x,j.ojo,j.z],0);tonos.set([1.5,.9,.3],0);}
    g.uniform3fv(u.foco,focos);g.uniform3fv(u.tono,tonos);
    for(const [k,m] of Object.entries(this.grupos))this.dibujar(m,0,0,0,1,1,1,0,[1,1,1],0,k);
    if(!j.puerta)this.dibujar(this.caja,7,.99,7,1,1.98,.92,0,[.52,.4,.34],0,"patina");
    for(const m of j.nivel.muebles){
      const p=proyectar(j,m.x,m.y,m.z);
      if(!p || p.z>18 || Math.abs(p.x)>1.2+1/p.z)continue;
      this.dibujar(this.modelos[m.modelo],m.x,m.y,m.z,1,1,1,-m.giro);
    }
    for(const bz of [13,17])for(const bx of [3,13]){
      const p=proyectar(j,bx,1.45,bz);
      if(!p || p.z>18 || Math.abs(p.x)>1.3+1/p.z)continue;
      const sesgo=Math.sin(j.reloj*1.9+bx+bz)*.08;
      this.dibujar(this.caja,bx,1.45,bz,bx===13?-.58:.58,.86,.04,0,[.55,.22,.20],.08,"patina",0,sesgo);
    }
    const tonalidades={PIEZA:[.98,.71,.24],PUESTO:[.32,.9,.86],SALIDA:[.55,1,.68]};
    for(const k of j.destinos()){
      const p=j.puntos[k],t=tonalidades[k]||[.44,.82,1];
      this.dibujar(this.caja,p.x,.33+.045*Math.sin(j.reloj*3),p.z,.21,.14,.20,j.reloj*1.15,t,1);
      this.dibujar(this.caja,p.x,.014,p.z,.65,.018,.65,0,t,.2);
    }
    for(const o of j.objetos)if(!o.usado)this.dibujar(this.caja,o.x,.12,o.z,.28,.17,.19,0,
      {SALUD:[.9,.24,.3],ESCUDO:[.3,.82,1],MUNICION:[.86,.67,.35],ACELERADOR:[.85,.4,.85]}[o.tipo]);
    for(const e of [...j.caidos,...j.enemigos]){
      if(!proyectar(j,e.x,.5,e.z)||distancia(j,e)>17)continue;
      const vivo=e.vida>0,fig=limitar(AJUSTES.FIGURAS[e.tipo]??e.tipo,0,5),tam=e.jefe?1.14:.71;
      const giro=Math.atan2(j.x-e.x,j.z-e.z)+Math.PI;
      if(AJUSTES.SOMBRAS)this.dibujar(this.caja,e.x,.009,e.z,.42,.012,.35,0,[.085,.06,.07]);
      for(let i=0;i<5;i++){
        const balance=vivo&&AJUSTES.ANIMAR_ENEMIGOS&&i?(i%2?1:-1)*.09*Math.sin(j.reloj*7+e.fase):0;
        this.dibujar(this.modelos["e"+fig+"p"+i],e.x,vivo?0:.11,e.z,tam,tam,tam,giro,e.impacto>0?[1.7,.7,.65]:[1,1,1],.12,"blanco",vivo?balance:-1.53);
      }
      if(vivo&&e.carga>0)this.dibujar(this.caja,e.x,e.jefe?.98:.6,e.z-.13,.16,.16,.16,j.reloj*8,[1,.19,.23],1.1);
    }
    for(const m of j.manchas)this.dibujar(this.caja,m.x,.014,m.z,.45,.009,.32,.45,[.31,.025,.045]);
    for(const o of j.orbes)this.dibujar(this.caja,o.x,.61,o.z,.13,.13,.13,j.reloj*5,o.devuelto?[.1,.9,1]:[1,.15,.27],1.6);
  }
}

