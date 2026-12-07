import React, { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { R, wind } from '../world.js'
import { T, VIEW, planetRef } from '../common.jsx'
import { HOME } from '../home/state.js'
import { horizonTangent, lightAnchor } from './outdoorLight.js'

import models from './cloudModels.json'

function cloudGeometry({vertices, faces}) {
  const positions = [], colors = []
  for (let i = 0; i < vertices.length; i += 6) {
    positions.push(vertices[i] * .00165, vertices[i + 1] * .00115, vertices[i + 2] * .0012)
    colors.push(vertices[i + 3], vertices[i + 4], vertices[i + 5])
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new THREE.Uint8BufferAttribute(colors, 3, true))
  geometry.setIndex(faces)
  return geometry
}

// Distribute twelve everyday cumulus, five windswept layers and one tall cumulus around the sky.
const mix = [0,1,0,0,1,0,0,2,0,1,0,0,1,0,0,1,0,0]
const amounts = [0,0,0]
const instanceSlots = mix.map(style => amounts[style]++)

const count=mix.length, goldenAngle=Math.PI*(3-Math.sqrt(5))
const neutral=new THREE.Color('#ffffff'), peach=new THREE.Color('#ffc8af'), slate=new THREE.Color('#687998'), night=new THREE.Color('#525f82')

export function Clouds() {
  const meshes=useRef([])
  const shapes=useMemo(()=>models.map(cloudGeometry),[])
  const mat=useMemo(()=>new THREE.MeshBasicMaterial({vertexColors:true, side:THREE.DoubleSide}),[])
  const scratch=useMemo(()=>({obj:new THREE.Object3D(),basis:new THREE.Matrix4(),right:new THREE.Vector3(),front:new THREE.Vector3(),up:new THREE.Vector3(),east:new THREE.Vector3(),north:new THREE.Vector3(),radial:new THREE.Vector3(), center:new THREE.Vector3(),eye:new THREE.Vector3()}),[])
  useFrame(({camera})=>{
    const planet=planetRef.current
    if(!planet) return
    const {obj,basis,right,front,up,east,north,radial,center,eye}=scratch
    const orbit=VIEW.mode==='orbit', cover=1-(T.sunShadowScale ?? 1), time=wind.time.value
    up.copy(lightAnchor).transformDirection(planet.matrixWorld)
    center.copy(lightAnchor).multiplyScalar(R).applyMatrix4(planet.matrixWorld)
    // Use the planet's tangent axes, independent of the player's heading and camera rotation.
    east.copy(horizonTangent).transformDirection(planet.matrixWorld)
    north.crossVectors(up,east).normalize()
    eye.copy(camera.position).normalize()
    mat.color.copy(neutral).lerp(peach,T.dusk*.60).lerp(slate,cover*.30).lerp(night,T.night*.94)
    for(let i=0;i<count;i++){
      const a=i*goldenAngle+time*(.006+.0015*(i%3)), size=.73+.17*(i%4)
      const mesh=meshes.current[mix[i]]
      mesh.visible=!HOME.inside && !HOME.alt
      if(orbit){
        const y=1-2*(i+.5)/count, r=Math.sqrt(1-y*y)
        radial.set(r*Math.cos(a),y,r*Math.sin(a)).transformDirection(planet.matrixWorld)
        obj.position.copy(radial).multiplyScalar(R+1.55+.35*(i%3))
        right.crossVectors(radial,eye)
        if (right.lengthSq()<1e-6) right.copy(east)
        right.normalize()
        front.crossVectors(right,radial).normalize()
        obj.quaternion.setFromRotationMatrix(basis.makeBasis(right,radial,front))
        // Keep the middle of the overview open and let banks cross the rim.
        const rim=1-THREE.MathUtils.smoothstep(radial.dot(eye),.38,.76)
        obj.scale.set(1.28*size*rim, 1.58*size*rim, size*rim)
      }else{
        radial.copy(east).multiplyScalar(Math.cos(a)).addScaledVector(north,Math.sin(a))
        const range=13+2*(i%3)
        obj.position.copy(center).addScaledVector(radial,range).addScaledVector(up,1.6+(i%4)*1.18)
        right.crossVectors(up,radial).normalize()
        obj.quaternion.setFromRotationMatrix(basis.makeBasis(right,up,radial))
        obj.scale.set((1.12+.35*cover)*size,size,size)
      }
      obj.updateMatrix()
      mesh.setMatrixAt(instanceSlots[i],obj.matrix)
    }
    for(const mesh of meshes.current) mesh.instanceMatrix.needsUpdate=true
  })
  return shapes.map((g,i)=><instancedMesh key={i} name="Outdoor cloud banks" ref={el=>{meshes.current[i]=el}} args={[g,mat,amounts[i]]} frustumCulled={false} raycast={()=>null}/>)
}
