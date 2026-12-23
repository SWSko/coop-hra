// Vlastný post-processing: AO zatienenie kútov, hĺbka ostrosti (efekt miniatúry), bloom, filmový tón.
import * as THREE from 'three';

const VS = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
const quadGeo = new THREE.BufferGeometry();
quadGeo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
quadGeo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));

const mat = (fs, uniforms, extra = {}) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: 'varying vec2 vUv;\n' + fs, uniforms, depthTest: false, depthWrite: false, toneMapped: false, ...extra });
const DEPTH = `uniform sampler2D tDepth; uniform mat4 pInv;
vec3 vp(vec2 u){ float d=textureLod(tDepth,u,0.).x; vec4 c=pInv*vec4(vec3(u,d)*2.-1.,1.); return c.xyz/c.w; }`;

export class Post {
  constructor(renderer) {
    this.r = renderer; this.ao = true; this.levels = 5;
    this.scene = new THREE.Scene(); this.cam = new THREE.Camera();
    this.quad = new THREE.Mesh(quadGeo); this.quad.frustumCulled = false; this.scene.add(this.quad);
    const half = { type: THREE.HalfFloatType, depthBuffer: false };
    this.main = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
    this.main.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
    this.aoRT = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false });
    this.soft = new THREE.WebGLRenderTarget(4, 4, half);
    this.soft2 = new THREE.WebGLRenderTarget(4, 4, half);
    this.down = []; this.up = [];
    for (let i = 0; i < this.levels; i++) { this.down.push(new THREE.WebGLRenderTarget(4, 4, half)); this.up.push(new THREE.WebGLRenderTarget(4, 4, half)); }
    const px = () => ({ value: new THREE.Vector2() });

    this.mAO = mat(`${DEPTH} uniform vec2 px; uniform float scale;
      void main(){
        vec3 p=vp(vUv); if(p.z<-70.){ gl_FragColor=vec4(1.); return; }
        vec3 n=normalize(cross(dFdx(p),dFdy(p)));
        float a=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831;
        float s=0., R=1.15;
        for(int i=0;i<9;i++){
          float k=(float(i)+.5)/9.; a+=2.39996;
          vec2 o=vec2(cos(a),sin(a))*k*R*scale/-p.z; o.x*=px.x/px.y;
          vec3 v=vp(vUv+o)-p; float d=dot(v,v);
          s+=max(0.,dot(v,n)-.012*-p.z*.25-.02)/(d+.08)*step(d,R*R*2.5);
        }
        float ao=clamp(1.-s*.26,0.,1.);
        gl_FragColor=vec4(vec3(mix(ao,1.,smoothstep(35.,70.,-p.z))),1.);
      }`, { tDepth: { value: null }, pInv: { value: new THREE.Matrix4() }, px: px(), scale: { value: 1 } });

    this.mBright = mat(`uniform sampler2D t; uniform vec2 px;
      void main(){ vec3 c=vec3(0.); 
        c+=min(texture2D(t,vUv+px*vec2(-1.,-1.)).rgb,vec3(12.)); c+=min(texture2D(t,vUv+px*vec2(1.,-1.)).rgb,vec3(12.));
        c+=min(texture2D(t,vUv+px*vec2(-1.,1.)).rgb,vec3(12.)); c+=min(texture2D(t,vUv+px*vec2(1.,1.)).rgb,vec3(12.)); c*=.25;
        float l=max(c.r,max(c.g,c.b)); gl_FragColor=vec4(c*smoothstep(.85,2.2,l),1.); }`, { t: { value: null }, px: px() });
    this.mBlur = mat(`uniform sampler2D t; uniform vec2 px;
      void main(){ vec3 c=texture2D(t,vUv).rgb*4.;
        c+=texture2D(t,vUv+px*vec2(-1.,-1.)).rgb+texture2D(t,vUv+px*vec2(1.,-1.)).rgb+texture2D(t,vUv+px*vec2(-1.,1.)).rgb+texture2D(t,vUv+px*vec2(1.,1.)).rgb;
        c+=2.*(texture2D(t,vUv+px*vec2(-1.,0.)).rgb+texture2D(t,vUv+px*vec2(1.,0.)).rgb+texture2D(t,vUv+px*vec2(0.,1.)).rgb+texture2D(t,vUv+px*vec2(0.,-1.)).rgb);
        gl_FragColor=vec4(c/16.,1.); }`, { t: { value: null }, px: px() });
    this.mUp = mat(`uniform sampler2D t; uniform sampler2D b; uniform vec2 px;
      void main(){ vec3 c=vec3(0.);
        c+=texture2D(t,vUv+px*vec2(-1.,-1.)).rgb+texture2D(t,vUv+px*vec2(1.,-1.)).rgb+texture2D(t,vUv+px*vec2(-1.,1.)).rgb+texture2D(t,vUv+px*vec2(1.,1.)).rgb;
        c+=2.*(texture2D(t,vUv+px*vec2(-1.,0.)).rgb+texture2D(t,vUv+px*vec2(1.,0.)).rgb+texture2D(t,vUv+px*vec2(0.,1.)).rgb+texture2D(t,vUv+px*vec2(0.,-1.)).rgb)+4.*texture2D(t,vUv).rgb;
        gl_FragColor=vec4(texture2D(b,vUv).rgb+c/16.*.85,1.); }`, { t: { value: null }, b: { value: null }, px: px() });
    // Rozostrenie pozadia: disk vzoriek, svetlé body tvoria mäkké krúžky.
    this.mDof = mat(`${DEPTH} uniform sampler2D t; uniform vec2 px; uniform float focus;
      float coc(float z){ return clamp((z-focus-10.)/56.,0.,.85); }
      void main(){ float z=-vp(vUv).z; float c0=coc(z); vec3 s=texture2D(t,vUv).rgb; float w=1.; float a=0.;
        for(int i=0;i<16;i++){ a+=2.39996; float k=sqrt((float(i)+.5)/16.);
          vec2 u=vUv+vec2(cos(a),sin(a))*k*c0*7.*px; float cz=coc(-vp(u).z); float ww=step(c0*.45,cz)+.02;
          vec3 q=min(textureLod(t,u,0.).rgb,vec3(6.)); ww*=1.+dot(q,vec3(.33))*.6; s+=q*ww; w+=ww; }
        gl_FragColor=vec4(s/w,c0); }`, { t: { value: null }, tDepth: { value: null }, pInv: { value: new THREE.Matrix4() }, px: px(), focus: { value: 9 } });
    this.mFinal = mat(`uniform sampler2D t; uniform sampler2D tb; uniform sampler2D tAO; uniform sampler2D tS; uniform vec2 px; uniform float useAO; uniform float time; uniform float flash; uniform float useDof;
      vec3 aces(vec3 v){ 
        const mat3 A=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777);
        const mat3 B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);
        v=A*v; vec3 a=v*(v+.0245786)-.000090537; vec3 b=v*(.983729*v+.4329510)+.238081; return clamp(B*(a/b),0.,1.); }
      void main(){
        vec3 c=texture2D(t,vUv).rgb; vec2 hp=px*1.6; vec4 s=(texture2D(tS,vUv+hp)+texture2D(tS,vUv-hp)+texture2D(tS,vUv+vec2(hp.x,-hp.y))+texture2D(tS,vUv+vec2(-hp.x,hp.y)))*.25;
        c=mix(c,s.rgb,smoothstep(.04,.3,s.a)*useDof);
        float ao=1.;
        if(useAO>.5){ ao=0.; for(int x=0;x<3;x++) for(int y=0;y<3;y++) ao+=texture2D(tAO,vUv+(vec2(float(x),float(y))-1.)*px*2.6).r; ao/=9.; }
        c*=mix(vec3(.30,.20,.24),vec3(1.),ao);
        c+=texture2D(tb,vUv).rgb*.11;
        vec2 q=vUv-.5; c*=1.-dot(q,q)*.75;
        c=aces(c*1.32);
        float l=dot(c,vec3(.2126,.7152,.0722));
        c=mix(vec3(l),c,1.14);
        c=mix(c*vec3(.97,.98,1.06),c*vec3(1.03,1.,.95),smoothstep(.1,.7,l));
        c=pow(max(c,0.),vec3(1./2.2));
        c+=flash*vec3(.9,.3,.2)*dot(q,q)*1.6;
        c+=(fract(sin(dot(gl_FragCoord.xy+time,vec2(12.9898,78.233)))*43758.5453)-.5)*.018;
        gl_FragColor=vec4(c,1.); }`, { t: { value: null }, tb: { value: null }, tAO: { value: null }, tS: { value: null }, px: px(), useAO: { value: 1 }, time: { value: 0 }, flash: { value: 0 }, useDof: { value: 1 } });
  }
  async warm() { // efekty obrazu tiež skompilovať bez zaseknutia
    for (const m of [this.mAO, this.mBright, this.mBlur, this.mUp, this.mDof]) { this.quad.material = m; this.r.setRenderTarget(this.soft); await this.r.compileAsync(this.scene, this.cam); }
    this.quad.material = this.mFinal; this.r.setRenderTarget(null); await this.r.compileAsync(this.scene, this.cam);
  }
  setSize(w, h) {
    this.w = w; this.h = h;
    this.main.setSize(w, h);
    const hw = w >> 1, hh = h >> 1;
    this.aoRT.setSize(hw, hh); this.soft.setSize(hw, hh); this.soft2.setSize(hw, hh);
    let a = hw >> 1, b = hh >> 1;
    for (let i = 0; i < this.levels; i++) { this.down[i].setSize(Math.max(a, 2), Math.max(b, 2)); this.up[i].setSize(Math.max(a, 2), Math.max(b, 2)); a >>= 1; b >>= 1; }
  }
  pass(m, target) { this.quad.material = m; this.r.setRenderTarget(target); this.r.render(this.scene, this.cam); }
  render(scene, camera, focus, time, flash) {
    const r = this.r, U = (m) => m.uniforms, D = this.down, L = this.levels;
    r.setRenderTarget(this.main); r.clear(); r.render(scene, camera);
    const auto = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false;
    if (this.ao) {
      const u = U(this.mAO); u.tDepth.value = this.main.depthTexture; u.pInv.value.copy(camera.projectionMatrixInverse);
      u.px.value.set(1 / this.aoRT.width, 1 / this.aoRT.height); u.scale.value = camera.projectionMatrix.elements[5] * 0.5;
      this.pass(this.mAO, this.aoRT);
    }
    this.mFinal.uniforms.useDof.value = this.lite ? 0 : 1; let u = U(this.mBlur); u.t.value = this.main.texture; u.px.value.set(0.5 / this.w, 0.5 / this.h); this.pass(this.mBlur, this.soft2);
    if (!this.lite) { u = U(this.mDof); u.t.value = this.soft2.texture; u.tDepth.value = this.main.depthTexture; u.pInv.value.copy(camera.projectionMatrixInverse); u.px.value.set(1 / this.soft.width, 1 / this.soft.height).multiplyScalar(this.h / 720); u.focus.value = focus;
    this.pass(this.mDof, this.soft); }
    u = U(this.mBright); u.t.value = this.soft2.texture; u.px.value.set(1 / this.soft.width, 1 / this.soft.height); this.pass(this.mBright, D[0]);
    for (let i = 1; i < L; i++) { u = U(this.mBlur); u.t.value = D[i - 1].texture; u.px.value.set(1 / D[i - 1].width, 1 / D[i - 1].height); this.pass(this.mBlur, D[i]); }
    let src = D[L - 1];
    for (let i = L - 2; i >= 0; i--) { u = U(this.mUp); u.t.value = src.texture; u.b.value = D[i].texture; u.px.value.set(1 / src.width, 1 / src.height); this.pass(this.mUp, this.up[i]); src = this.up[i]; }
    u = U(this.mFinal); u.t.value = this.main.texture; u.tb.value = src.texture; u.tAO.value = this.aoRT.texture; u.tS.value = this.soft.texture;
    u.px.value.set(1 / this.w, 1 / this.h); u.useAO.value = this.ao ? 1 : 0; u.time.value = time % 10; u.flash.value = flash;
    this.pass(this.mFinal, null);
    r.shadowMap.autoUpdate = auto;
  }
}
