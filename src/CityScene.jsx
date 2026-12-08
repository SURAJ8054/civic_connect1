import { Canvas } from '@react-three/fiber'
import { ContactShadows, Float, OrbitControls } from '@react-three/drei'
import * as THREE from 'three'

const colors = { navy: '#0a2a59', blue: '#1976d2', cyan: '#28c4dc', mint: '#8be0c8', grass: '#bdebd9', road: '#e7eff5', darkRoad: '#cbd9e6', yellow: '#ffc958' }

function Building({ position, size, color = colors.blue, top = true }) {
  const [x, y, z] = size
  return <group position={position}>
    <mesh castShadow receiveShadow position={[0, y / 2, 0]}>
      <boxGeometry args={[x, y, z]} />
      <meshStandardMaterial color={color} roughness={0.35} metalness={0.05} />
    </mesh>
    {top && <mesh castShadow position={[0, y + 0.06, 0]}>
      <boxGeometry args={[x + 0.09, 0.14, z + 0.09]} />
      <meshStandardMaterial color={colors.navy} roughness={0.4} />
    </mesh>}
    {Array.from({ length: Math.max(1, Math.floor(y / .55)) }, (_, i) => (
      <mesh key={i} position={[x / 2 + .012, .37 + i * .5, 0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[z * .62, .13]} />
        <meshStandardMaterial color="#dcf8ff" emissive="#a3e9ff" emissiveIntensity={.24} />
      </mesh>
    ))}
  </group>
}

function Tree({ position, scale = 1 }) {
  return <group position={position} scale={scale}>
    <mesh castShadow position={[0, .23, 0]}><cylinderGeometry args={[.065, .09, .46, 8]} /><meshStandardMaterial color="#805c3c" /></mesh>
    <mesh castShadow position={[0, .64, 0]}><sphereGeometry args={[.3, 12, 12]} /><meshStandardMaterial color="#58b989" roughness={.8} /></mesh>
    <mesh castShadow position={[.12, .8, -.05]}><sphereGeometry args={[.2, 12, 12]} /><meshStandardMaterial color="#75cf9e" roughness={.8} /></mesh>
  </group>
}

function Car({ position, color = colors.yellow, rotation = 0 }) {
  return <group position={position} rotation={[0, rotation, 0]}>
    <mesh castShadow position={[0, .12, 0]}><boxGeometry args={[.42, .16, .22]} /><meshStandardMaterial color={color} /></mesh>
    <mesh castShadow position={[.02, .25, 0]}><boxGeometry args={[.22, .13, .2]} /><meshStandardMaterial color="#dff6fb" /></mesh>
  </group>
}

function Streetlight({ position }) {
  return <group position={position}>
    <mesh castShadow position={[0, .38, 0]}><cylinderGeometry args={[.025, .035, .76, 8]} /><meshStandardMaterial color="#405f7b" /></mesh>
    <mesh position={[.07, .78, 0]}><sphereGeometry args={[.08, 10, 10]} /><meshStandardMaterial color="#fff1b4" emissive="#ffc958" emissiveIntensity={1.5} /></mesh>
  </group>
}

function City() {
  return <Float speed={1.25} rotationIntensity={.05} floatIntensity={.45}>
    <group rotation={[0, -Math.PI / 4, 0]}>
      <mesh receiveShadow position={[0, -.09, 0]}><boxGeometry args={[6.9, .18, 6.9]} /><meshStandardMaterial color="#d7f0e8" /></mesh>
      <mesh receiveShadow position={[0, .015, 0]}><boxGeometry args={[6.7, .035, 1.0]} /><meshStandardMaterial color={colors.road} /></mesh>
      <mesh receiveShadow position={[0, .025, 0]} rotation={[0, Math.PI / 2, 0]}><boxGeometry args={[6.7, .04, .92]} /><meshStandardMaterial color={colors.road} /></mesh>
      {[-2.1, -1.05, 0, 1.05, 2.1].map((p) => <mesh key={`line-a${p}`} position={[p, .06, 0]}><boxGeometry args={[.55, .015, .035]} /><meshBasicMaterial color="#fff" /></mesh>)}
      {[-2.1, -1.05, 0, 1.05, 2.1].map((p) => <mesh key={`line-b${p}`} position={[0, .07, p]}><boxGeometry args={[.035, .015, .55]} /><meshBasicMaterial color="#fff" /></mesh>)}
      <Building position={[-2.05, .02, -1.9]} size={[.9, 2.5, .9]} color={colors.navy} />
      <Building position={[-.65, .02, -2.0]} size={[1.0, 1.55, .85]} color={colors.cyan} />
      <Building position={[1.3, .02, -1.92]} size={[1.15, 2.05, 1.0]} color={colors.blue} />
      <Building position={[2.35, .02, -1.2]} size={[.62, 1.15, .72]} color="#59b7d7" />
      <Building position={[-2.15, .02, .95]} size={[1.05, 1.5, 1.0]} color="#3b91c8" />
      <Building position={[-.75, .02, 1.5]} size={[.8, 2.1, .8]} color={colors.navy} />
      <Building position={[.85, .02, 1.5]} size={[1.18, 1.25, 1.0]} color="#22a6c7" />
      <Building position={[2.22, .02, 1.62]} size={[.7, 1.7, .7]} color="#387dbc" />
      <mesh position={[1.95, .08, -.05]} receiveShadow><cylinderGeometry args={[.65, .65, .06, 32]} /><meshStandardMaterial color="#98ddc1" /></mesh>
      {[[1.6,-.36],[2.2,.28],[1.68,.42],[2.32,-.43],[-1.38,.62],[-1.65,.9],[-2.6,.22],[.48,2.3],[1.2,2.38]].map(([x,z], i) => <Tree key={i} position={[x,.06,z]} scale={i % 3 === 0 ? 1.15 : .85} />)}
      <Car position={[-.5,.07,-.33]} color="#ff7c65" rotation={Math.PI / 2} />
      <Car position={[.8,.07,.42]} color={colors.yellow} rotation={Math.PI / 2} />
      <Car position={[.28,.07,-2.4]} color={colors.cyan} rotation={0} />
      <Car position={[-2.35,.07,.25]} color="#3476bd" rotation={0} />
      {[[-.62,-.68],[.62,-.68],[-.62,.68],[.62,.68],[-3.0,-.65],[3.0,.65]].map(([x,z], i) => <Streetlight key={i} position={[x,.05,z]} />)}
    </group>
  </Float>
}

export default function CityScene({ dark = false }) {
  return <Canvas className="city-canvas" shadows dpr={[1, 1.5]} camera={{ position: [7, 7, 9], fov: 35 }}>
    <color attach="background" args={[dark ? '#081529' : '#f8fcff']} />
    <ambientLight intensity={dark ? 1.35 : 2.1} />
    <directionalLight castShadow position={[6, 10, 6]} intensity={dark ? 1.8 : 2.3} shadow-mapSize={[1024, 1024]} />
    <directionalLight position={[-4, 3, -4]} intensity={dark ? .9 : .7} color={dark ? '#38bdf8' : '#77ddff'} />
    <City />
    <ContactShadows position={[0, -.12, 0]} opacity={dark ? .45 : .28} scale={9} blur={2.8} far={4} />
    <OrbitControls enablePan={false} enableZoom={false} minPolarAngle={Math.PI / 3.1} maxPolarAngle={Math.PI / 2.1} autoRotate autoRotateSpeed={.65} />
  </Canvas>
}
