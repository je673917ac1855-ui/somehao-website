import { Renderer, Camera, Mesh, Plane, Program, Texture, Transform } from 'https://esm.sh/ogl';

function debounce(func, wait) {
  var t; return function() { var a=arguments, c=t; clearTimeout(t); t=setTimeout(function(){func.apply(null,a);},wait); };
}
function lerp(a,b,t){return a+(b-a)*t;}

var DEFAULT_FONT='bold 30px Figtree';
function getFontSize(f){var m=f.match(/(\d+)px/);return m?parseInt(m[1],10):30;}

function createTextTexture(gl,text,font,color){
  var c=document.createElement('canvas'),x=c.getContext('2d');
  x.font=font;var m=x.measureText(text),tw=Math.ceil(m.width),th=Math.ceil(getFontSize(font)*1.2);
  c.width=tw+20;c.height=th+20;x.font=font;x.fillStyle=color;x.textBaseline='middle';x.textAlign='center';
  x.clearRect(0,0,c.width,c.height);x.fillText(text,c.width/2,c.height/2);
  var tex=new Texture(gl,{generateMipmaps:false});tex.image=c;
  return{texture:tex,width:c.width,height:c.height};
}

function Title(o){
  this.gl=o.gl;this.plane=o.plane;
  var info=createTextTexture(this.gl,o.text,o.font,o.textColor);
  var geo=new Plane(this.gl);
  var prog=new Program(this.gl,{
    vertex:'attribute vec3 position;attribute vec2 uv;uniform mat4 modelViewMatrix;uniform mat4 projectionMatrix;varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragment:'precision highp float;uniform sampler2D tMap;varying vec2 vUv;void main(){vec4 c=texture2D(tMap,vUv);if(c.a<0.1)discard;gl_FragColor=c;}',
    uniforms:{tMap:{value:info.texture}},transparent:true
  });
  this.mesh=new Mesh(this.gl,{geometry:geo,program:prog});
  var as=info.width/info.height,tH=this.plane.scale.y*0.15,tW=tH*as;
  this.mesh.scale.set(tW,tH,1);
  this.mesh.position.y=-this.plane.scale.y*0.5-tH*0.5-0.05;
  this.mesh.setParent(this.plane);
}

function Media(o){
  this.extra=0;this.geometry=o.geometry;this.gl=o.gl;this.image=o.image;
  this.index=o.index;this.length=o.length;this.scene=o.scene;this.screen=o.screen;
  this.text=o.text;this.viewport=o.viewport;this.bend=o.bend;this.textColor=o.textColor;
  this.borderRadius=o.borderRadius;this.font=o.font;
  this.createShader();this.createMesh();this.createTitle();this.onResize();
}
Media.prototype.createShader=function(){
  var tex=new Texture(this.gl,{generateMipmaps:true});
  this.program=new Program(this.gl,{
    depthTest:false,depthWrite:false,
    vertex:'precision highp float;attribute vec3 position;attribute vec2 uv;uniform mat4 modelViewMatrix;uniform mat4 projectionMatrix;uniform float uTime;uniform float uSpeed;varying vec2 vUv;void main(){vUv=uv;vec3 p=position;p.z=(sin(p.x*4.0+uTime)*1.5+cos(p.y*2.0+uTime)*1.5)*(0.1+uSpeed*0.5);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);}',
    fragment:'precision highp float;uniform vec2 uImageSizes;uniform vec2 uPlaneSizes;uniform sampler2D tMap;uniform float uBorderRadius;varying vec2 vUv;float roundedBoxSDF(vec2 p,vec2 b,float r){vec2 d=abs(p)-b;return length(max(d,vec2(0.0)))+min(max(d.x,d.y),0.0)-r;}void main(){vec2 ratio=vec2(min((uPlaneSizes.x/uPlaneSizes.y)/(uImageSizes.x/uImageSizes.y),1.0),min((uPlaneSizes.y/uPlaneSizes.x)/(uImageSizes.y/uImageSizes.x),1.0));vec2 uv=vec2(vUv.x*ratio.x+(1.0-ratio.x)*0.5,vUv.y*ratio.y+(1.0-ratio.y)*0.5);vec4 color=texture2D(tMap,uv);float d=roundedBoxSDF(vUv-0.5,vec2(0.5-uBorderRadius),uBorderRadius);float alpha=1.0-smoothstep(-0.002,0.002,d);gl_FragColor=vec4(color.rgb,alpha);}',
    uniforms:{tMap:{value:tex},uPlaneSizes:{value:[0,0]},uImageSizes:{value:[0,0]},uSpeed:{value:0},uTime:{value:100*Math.random()},uBorderRadius:{value:this.borderRadius}},
    transparent:true
  });
  var img=new Image();img.crossOrigin='anonymous';img.src=this.image;
  var self=this;
  img.onload=function(){tex.image=img;self.program.uniforms.uImageSizes.value=[img.naturalWidth,img.naturalHeight];};
};
Media.prototype.createMesh=function(){this.plane=new Mesh(this.gl,{geometry:this.geometry,program:this.program});this.plane.setParent(this.scene);};
Media.prototype.createTitle=function(){this.title=new Title({gl:this.gl,plane:this.plane,text:this.text,textColor:this.textColor,font:this.font});};
Media.prototype.update=function(scroll,dir){
  this.plane.position.x=this.x-scroll.current-this.extra;
  var x=this.plane.position.x,H=this.viewport.width/2;
  if(this.bend===0){this.plane.position.y=0;this.plane.rotation.z=0;}
  else{var B=Math.abs(this.bend),R=(H*H+B*B)/(2*B),ex=Math.min(Math.abs(x),H),arc=R-Math.sqrt(R*R-ex*ex);
    if(this.bend>0){this.plane.position.y=-arc;this.plane.rotation.z=-Math.sign(x)*Math.asin(ex/R);}
    else{this.plane.position.y=arc;this.plane.rotation.z=Math.sign(x)*Math.asin(ex/R);}}
  this.speed=scroll.current-scroll.last;this.program.uniforms.uTime.value+=0.04;this.program.uniforms.uSpeed.value=this.speed;
  var po=this.plane.scale.x/2,vo=this.viewport.width/2;
  this.isBefore=this.plane.position.x+po<-vo;this.isAfter=this.plane.position.x-po>vo;
  if(dir==='right'&&this.isBefore){this.extra-=this.widthTotal;this.isBefore=this.isAfter=false;}
  if(dir==='left'&&this.isAfter){this.extra+=this.widthTotal;this.isBefore=this.isAfter=false;}
};
Media.prototype.onResize=function(o){
  if(o&&o.screen)this.screen=o.screen;if(o&&o.viewport)this.viewport=o.viewport;
  this.scale=this.screen.height/1500;
  this.plane.scale.y=(this.viewport.height*(900*this.scale))/this.screen.height;
  this.plane.scale.x=(this.viewport.width*(700*this.scale))/this.screen.width;
  this.plane.program.uniforms.uPlaneSizes.value=[this.plane.scale.x,this.plane.scale.y];
  this.padding=2;this.width=this.plane.scale.x+this.padding;this.widthTotal=this.width*this.length;this.x=this.width*this.index;
};

function App(container,opts){
  this.container=container;this.scrollSpeed=opts.scrollSpeed||2;
  this.scroll={ease:opts.scrollEase||0.05,current:0,target:0,last:0};
  this.onCheckDebounce=debounce(this.onCheck.bind(this),200);
  this.createRenderer();this.createCamera();this.createScene();this.onResize();
  this.createGeometry();this.createMedias(opts.items,opts.bend,opts.textColor,opts.borderRadius,opts.font);
  this.update();this.addEventListeners();
}
App.prototype.createRenderer=function(){
  this.renderer=new Renderer({alpha:true,antialias:true,dpr:Math.min(window.devicePixelRatio||1,2)});
  this.gl=this.renderer.gl;this.gl.clearColor(0,0,0,0);
  this.container.appendChild(this.gl.canvas);
  this.gl.canvas.style.width='100%';this.gl.canvas.style.height='100%';
};
App.prototype.createCamera=function(){this.camera=new Camera(this.gl);this.camera.fov=45;this.camera.position.z=20;};
App.prototype.createScene=function(){this.scene=new Transform();};
App.prototype.createGeometry=function(){this.planeGeometry=new Plane(this.gl,{heightSegments:50,widthSegments:100});};
App.prototype.createMedias=function(items,bend,textColor,borderRadius,font){
  var g=(items&&items.length)?items:[];this.mediasImages=g.concat(g);var self=this;
  this.medias=this.mediasImages.map(function(d,i){
    return new Media({geometry:self.planeGeometry,gl:self.gl,image:d.image,index:i,length:self.mediasImages.length,
      scene:self.scene,screen:self.screen,text:d.text,viewport:self.viewport,bend:bend,textColor:textColor,borderRadius:borderRadius,font:font});
  });
};
App.prototype.onTouchDown=function(e){this.isDown=true;this.scroll.position=this.scroll.current;this.start=e.touches?e.touches[0].clientX:e.clientX;};
App.prototype.onTouchMove=function(e){if(!this.isDown)return;var x=e.touches?e.touches[0].clientX:e.clientX;this.scroll.target=this.scroll.position+(this.start-x)*(this.scrollSpeed*0.025);};
App.prototype.onTouchUp=function(){this.isDown=false;this.onCheck();};
App.prototype.onWheel=function(e){var d=e.deltaY||e.wheelDelta||e.detail;this.scroll.target+=(d>0?this.scrollSpeed:-this.scrollSpeed)*0.2;this.onCheckDebounce();};
App.prototype.onKeyDown=function(e){
  if(e.key==='ArrowRight'){e.preventDefault();this.scroll.target+=this.scrollSpeed*5;this.onCheckDebounce();}
  else if(e.key==='ArrowLeft'){e.preventDefault();this.scroll.target-=this.scrollSpeed*5;this.onCheckDebounce();}
};
App.prototype.onCheck=function(){
  if(!this.medias||!this.medias[0])return;var w=this.medias[0].width,idx=Math.round(Math.abs(this.scroll.target)/w);
  var item=w*idx;this.scroll.target=this.scroll.target<0?-item:item;
};
App.prototype.onResize=function(){
  this.screen={width:this.container.clientWidth,height:this.container.clientHeight};
  this.renderer.setSize(this.screen.width,this.screen.height);
  this.camera.perspective({aspect:this.screen.width/this.screen.height});
  var fov=(this.camera.fov*Math.PI)/180,h=2*Math.tan(fov/2)*this.camera.position.z,w=h*this.camera.aspect;
  this.viewport={width:w,height:h};
  if(this.medias){var self=this;this.medias.forEach(function(m){m.onResize({screen:self.screen,viewport:self.viewport});});}
};
App.prototype.update=function(){
  this.scroll.current=lerp(this.scroll.current,this.scroll.target,this.scroll.ease);
  var dir=this.scroll.current>this.scroll.last?'right':'left';
  if(this.medias){var s=this.scroll;this.medias.forEach(function(m){m.update(s,dir);});}
  this.renderer.render({scene:this.scene,camera:this.camera});this.scroll.last=this.scroll.current;
  this.raf=requestAnimationFrame(this.update.bind(this));
};
App.prototype.getCenterIndex=function(){
  if(!this.medias||!this.medias[0])return 0;var w=this.medias[0].width;
  return Math.round(Math.abs(this.scroll.current)/w)%(this.mediasImages.length/2);
};
App.prototype.addEventListeners=function(){
  this._r=this.onResize.bind(this);this._w=this.onWheel.bind(this);
  this._d=this.onTouchDown.bind(this);this._m=this.onTouchMove.bind(this);
  this._u=this.onTouchUp.bind(this);this._k=this.onKeyDown.bind(this);
  window.addEventListener('resize',this._r);
  this.container.addEventListener('wheel',this._w,{passive:false});
  this.container.addEventListener('mousedown',this._d);
  window.addEventListener('mousemove',this._m);window.addEventListener('mouseup',this._u);
  this.container.addEventListener('touchstart',this._d,{passive:true});
  this.container.addEventListener('touchmove',this._m,{passive:true});
  this.container.addEventListener('touchend',this._u);
  this.container.addEventListener('keydown',this._k);
};
App.prototype.destroy=function(){
  cancelAnimationFrame(this.raf);
  window.removeEventListener('resize',this._r);
  this.container.removeEventListener('wheel',this._w);
  this.container.removeEventListener('mousedown',this._d);
  window.removeEventListener('mousemove',this._m);window.removeEventListener('mouseup',this._u);
  this.container.removeEventListener('touchstart',this._d);
  this.container.removeEventListener('touchmove',this._m);this.container.removeEventListener('touchend',this._u);
  this.container.removeEventListener('keydown',this._k);
  if(this.gl&&this.gl.canvas&&this.gl.canvas.parentNode)this.gl.canvas.parentNode.removeChild(this.gl.canvas);
};

window.initCircularGallery=function(container,items,opts){
  return new App(container,{
    items:items,bend:opts.bend||3,textColor:opts.textColor||'#ffffff',
    borderRadius:opts.borderRadius||0.05,font:opts.font||'bold 30px Figtree',
    scrollSpeed:opts.scrollSpeed||2,scrollEase:opts.scrollEase||0.05
  });
};
