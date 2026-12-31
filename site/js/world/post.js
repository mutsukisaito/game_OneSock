// 描いた3Dの絵に、写真のような ぼけ・光のにじみ・色の調整をくわえる（「後処理」という）
import * as T from 'three';

// このファイルの ` ` で囲まれた部分は、絵を描く部品（GPU）への命令で、GLSL という別のことば
// むずかしいので、色味を変えたいとき以外はさわらなくて大丈夫
//
// 画面いっぱいの1枚の板に、絵を貼る命令
const quadV = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
// post を作る。render を呼ぶと「3Dを描く → ぼかす → まぜる → 画面に出す」を行う
export function makePost(renderer) {
  const cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1),
    q = new T.Mesh(new T.PlaneGeometry(2, 2)),
    sc = new T.Scene();
  q.frustumCulled = false;
  sc.add(q);
  // 絵をいったん描いておく紙。full は元の大きさ、a・b は半分、c・d は 1/4
  const rt = (o = {}) => new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, ...o });
  const full = rt({ samples: 4 });
  full.depthTexture = new T.DepthTexture(4, 4);
  const a = rt(),
    b = rt(),
    c = rt(),
    d = rt();
  // 命令（GLSL）から、板にぬる材料を作る
  const sm = (fragmentShader, uniforms) =>
    new T.ShaderMaterial({
      vertexShader: quadV,
      fragmentShader,
      uniforms,
      depthTest: false,
      depthWrite: false,
    });
  // 横かたてに、絵をぼかす
  const blur = sm(
    `varying vec2 v;uniform sampler2D t;uniform vec2 s;uniform float th;vec3 f(vec2 o){vec3 c=min(texture2D(t,v+o*s).rgb,vec3(4.));return max(c-th,0.);}
    void main(){vec3 c=f(vec2(0.))*.204;c+=(f(vec2(1.4))+f(vec2(-1.4)))*.29;c+=(f(vec2(3.3))+f(vec2(-3.3)))*.094;c+=(f(vec2(5.2))+f(vec2(-5.2)))*.014;gl_FragColor=vec4(c,1.);}`,
    { t: { value: null }, s: { value: new T.Vector2() }, th: { value: 0 } },
  );
  // 元の絵と、ぼけた絵をまぜる。遠い所と画面の上下はぼかし、明るい所はにじませ、色味をととのえる
  const comp = sm(
    `varying vec2 v;uniform sampler2D t,bl,gl,z;uniform float n,f,focus,dof,flash;uniform vec2 px;
    float dist(vec2 u){float d=texture2D(z,u).x;return n*f/(f-d*(f-n));}
    void main(){float d=dist(v);float k=smoothstep(3.2,15.,abs(d-focus))+smoothstep(.3,.5,abs(v.y-.47))*.55;k=clamp(k,0.,1.)*dof;
    vec3 c=mix(texture2D(t,v).rgb,texture2D(bl,v).rgb,k);c+=texture2D(gl,v).rgb*.85;
    float l=dot(c,vec3(.2126,.7152,.0722));c=mix(c,c*mix(vec3(.93,.96,1.12),vec3(1.05,1.,.93),smoothstep(0.,.6,l)),.7);
    vec3 e=max(c-.72,0.);c=min(c,.72)+e/(1.+e*2.6);
    vec2 w=(v-.5)*vec2(1.,.9);c*=1.-dot(w,w)*.85;c+=flash;
    c=mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));gl_FragColor=vec4(c,1.);}`,
    {
      t: { value: full.texture },
      bl: { value: b.texture },
      gl: { value: d.texture },
      z: { value: full.depthTexture },
      n: { value: 0.5 },
      f: { value: 90 },
      focus: { value: 15 },
      dof: { value: 1 },
      flash: { value: 0 },
      px: { value: new T.Vector2() },
    },
  );
  let W = 1,
    H = 1;
  // pass … 板に m をぬって、紙 to に描く／bl … ぼかす
  const pass = (m, to) => {
    q.material = m;
    renderer.setRenderTarget(to);
    renderer.render(sc, cam);
  };
  const bl = (src, to, x, y, th = 0) => {
    blur.uniforms.t.value = src.texture;
    blur.uniforms.s.value.set(x, y);
    blur.uniforms.th.value = th;
    pass(blur, to);
  };
  // size … 画面の大きさに合わせて、紙の大きさを変える
  return {
    comp,
    full,
    size(w, h, low) {
      W = w;
      H = h;
      full.samples = low ? 0 : 4;
      full.setSize(w, h);
      a.setSize(w >> 1, h >> 1);
      b.setSize(w >> 1, h >> 1);
      c.setSize(w >> 2, h >> 2);
      d.setSize(w >> 2, h >> 2);
    },
    render(scene, camera) {
      renderer.setRenderTarget(full);
      renderer.render(scene, camera);
      const r = H / 700; // 画面の高さに合わせた、ぼけの半径
      bl(full, a, (1.3 * r) / W, 0);
      bl(a, b, 0, (1.3 * r) / H);
      bl(b, a, (1.9 * r) / W, 0);
      bl(a, b, 0, (1.9 * r) / H);
      bl(full, c, (2.5 * r) / W, 0, 0.8);
      bl(c, d, 0, (2.5 * r) / H);
      bl(d, c, (5 * r) / W, 0);
      bl(c, d, 0, (5 * r) / H);
      comp.uniforms.n.value = camera.near;
      comp.uniforms.f.value = camera.far;
      pass(comp, null);
    },
  };
}
