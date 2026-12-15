import {MAT} from '../props/kit.js'

// Like the Peak slabs, keep a dry fringe around a deeper moss core. Sample
// local coordinates so the grain follows the stone through planet rotation.
function limestone(ring){
  const mat=MAT.clone()
  mat.customProgramCacheKey=()=>ring?'keeper-ring':'keeper-hall'
  mat.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 rockP; varying float upFace;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      rockP=position;
      upFace=max(0.,normal.y);
    `)
    shader.fragmentShader=`
      varying vec3 rockP;
      varying float upFace;
      float speck(vec2 p){
        vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973));
        a+=dot(a,a.yzx+33.33);
        return fract((a.x+a.y)*a.z);
      }
      float grain(vec2 p){
        vec2 i=floor(p),f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(speck(i),speck(i+vec2(1,0)),f.x),
                   mix(speck(i+vec2(0,1)),speck(i+vec2(1)),f.x),f.y);
      }
      float ledge(vec2 point,vec2 center,vec2 spread){
        return 1.-smoothstep(.24,1.,length((point-center)/spread));
      }
    `+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      // Only pale limestone in this batch. Leave timber, fittings and exhibits alone.
      if(vColor.g>.37 && vColor.b>.22 && vColor.r>vColor.b){
        vec3 p=rockP;
        vec2 uv=p.xy+vec2(.69,-.53)*p.z;
        vec2 weather=p.xy+.046*vec2(grain(uv*19.),grain(uv*24.))-.023;
        float broad=grain(uv*11.);
        float grit=grain(uv*85.);
        float fleck=grain(uv*212.);
        float bed=grain(uv*vec2(5.,46.)+broad*.6);
        diffuseColor.rgb*=.78+.14*broad+.12*bed+.12*grit+.08*fleck;
        diffuseColor.rgb*=1.-.24*smoothstep(.81,.96,fleck);
        float damp=${ring?`
          max(ledge(weather,vec2(-.29,1.18),vec2(.34,.168)),
              ledge(weather,vec2(.51,.89),vec2(.155,.095)));
          damp=max(damp,.86*ledge(weather,vec2(-.544,.326),vec2(.16,.072)));
          damp=max(damp,.73*ledge(weather,vec2(.573,.32),vec2(.106,.048)));
          damp=max(damp,.77*ledge(weather,vec2(-.466,1.048),vec2(.064,.149)));
          damp=max(damp,.8*ledge(weather,vec2(-.87,.548),vec2(.12,.085)));
          damp=max(damp,.76*ledge(weather,vec2(.79,.29),vec2(.165,.065)));
          damp=max(damp,.58*(1.-smoothstep(.0,.082,p.y)));
        `:`
          max(ledge(weather,vec2(-.385,1.048),vec2(.29,.113)),
              ledge(weather,vec2(-.573,.836),vec2(.15,.084)));
          damp=max(damp,.87*ledge(weather,vec2(.66,.67),vec2(.097,.11)));
          damp=max(damp,.86*ledge(weather,vec2(-.17,.746),vec2(.128,.065)));
          damp=max(damp,.76*ledge(abs(p.xy),vec2(.716,.297),vec2(.125,.05)));
          damp=max(damp,.66*(1.-smoothstep(-.14,.083,p.y))*smoothstep(.32,.6,abs(p.x)));
          if(p.z<-.44) damp=max(damp,.66*upFace);
        `}
        float growth=damp+.19*upFace+.58*(broad-.5)+.36*(grit-.5)+.23*(fleck-.5);
        vec3 moss=mix(vec3(.093,.15,.036),vec3(.32,.42,.094),.48*grit+.32*upFace+.2*fleck);
        vec3 fringe=mix(diffuseColor.rgb,vec3(.37,.36,.135),.77);
        diffuseColor.rgb=mix(diffuseColor.rgb,fringe,smoothstep(.52,.61,growth));
        diffuseColor.rgb=mix(diffuseColor.rgb,moss,smoothstep(.605,.685,growth));
      }
    `)
  }
  return mat
}
const rock=limestone(false),waterStone=limestone(true)
export function weatherStone(group,ring=false){
  for(const mesh of group.children)if(mesh.material===MAT)mesh.material=ring?waterStone:rock
  return group
}
