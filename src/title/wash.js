import * as T from 'three';
export function watercolor(gl, flat) {
  const {
    x: w,
    y: h
  } = gl.getDrawingBufferSize(new T.Vector2());
  const src = new T.FramebufferTexture(w, h);
  src.minFilter = src.magFilter = T.LinearFilter;
  const mat = new T.ShaderMaterial({
    uniforms: {
      isFlat: {
        value: flat
      },
      src: {
        value: src
      },
      px: {
        value: new T.Vector2(1 / w, 1 / h)
      }
    },
    depthTest: false,
    depthWrite: false,
    vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `
 varying vec2 v;
 uniform bool isFlat;uniform sampler2D src;uniform vec2 px;
 float hash(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 float noise(vec2 p){vec2 f=fract(p),i=floor(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 void main(){
 vec2 p=v*vec2(1600,900);
 vec2 uv=v+vec2(.000625,.001111)*(vec2(noise(p*.22),noise(p*.22+51.))-.5)*(isFlat?1.42:.45);
 vec4 c=texture2D(src,uv);
 vec2 s=vec2(.0008,.00142);
 vec4 nearC=(texture2D(src,uv+s.xy)+texture2D(src,uv-s.xy)+texture2D(src,uv+vec2(s.x,-s.y))+texture2D(src,uv+vec2(-s.x,s.y)))*.25;
 vec4 farC=(texture2D(src,uv+vec2(s.x,0.)*2.)+texture2D(src,uv-vec2(s.x,0.)*2.)+texture2D(src,uv+vec2(0.,s.y)*2.)+texture2D(src,uv-vec2(0.,s.y)*2.))*.25;
 float l=dot(c.rgb,vec3(.28,.58,.14));
 float edge=clamp(dot(farC.rgb-c.rgb,vec3(.45)),0.,.65);
 vec3 rgb=mix(c.rgb,nearC.rgb,.14);
 float wash=(noise(p*.036)-.5)*.066+(noise(p*.094)-.5)*.044+(noise(p*.32)-.5)*.027;
 rgb=rgb*vec3(.966,.91,.87)+vec3(.036,.03,.041)*c.a;
 rgb+=c.a*(wash+vec3(.03,.017,.0)*smoothstep(.45,.95,l));
 rgb-=edge*vec3(.19,.22,.19);
 rgb=mix(rgb,vec3(.28,.16,.13)*c.a,.18*(1.-smoothstep(.15,.48,l)));
 if(isFlat){float ink=smoothstep(.045,.38,length(nearC.rgb-c.rgb));rgb=mix(rgb,vec3(.31,.174,.10)*c.a,ink*.34);rgb+=wash*.26*c.a;}else{rgb=1.085*(rgb-.5*c.a)+.5*c.a;rgb+=vec3(.086,.058,.02)*smoothstep(.65,.96,l)*c.a-wash*.6*c.a;}gl_FragColor=vec4(rgb,c.a);
 }`
  });
  const sc = new T.Scene(),
    cam = new T.Camera();
  sc.add(new T.Mesh(new T.PlaneGeometry(2, 2), mat));
  return Object.assign(() => {
    gl.copyFramebufferToTexture(src);
    gl.render(sc, cam);
  }, {
    dispose() {
      src.dispose();
      mat.dispose();
      sc.children[0].geometry.dispose();
    }
  });
}
