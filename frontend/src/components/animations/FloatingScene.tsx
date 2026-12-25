import { Canvas, useFrame } from '@react-three/fiber';
import { Float, MeshTransmissionMaterial, Environment, Lightformer } from '@react-three/drei';
import { useRef } from 'react';
import type { Mesh } from 'three';

function Shape({ position, color, scale, geometry, speed = 1 }: { position: [number, number, number]; color: string; scale: number; geometry: 'torus' | 'sphere' | 'knot' | 'capsule'; speed?: number }) {
  const ref = useRef<Mesh>(null);
  useFrame((state, dt) => {
    if (!ref.current) return;
    ref.current.rotation.x += dt * 0.15 * speed;
    ref.current.rotation.y += dt * 0.22 * speed;
    // gentle parallax toward the pointer
    ref.current.position.x += (position[0] + state.pointer.x * 0.35 - ref.current.position.x) * 0.04;
    ref.current.position.y += (position[1] + state.pointer.y * 0.25 - ref.current.position.y) * 0.04;
  });
  return (
    <Float speed={1.4 * speed} rotationIntensity={0.5} floatIntensity={1.2}>
      <mesh ref={ref} position={position} scale={scale}>
        {geometry === 'torus' && <torusGeometry args={[1, 0.36, 48, 96]} />}
        {geometry === 'sphere' && <sphereGeometry args={[1, 48, 48]} />}
        {geometry === 'knot' && <torusKnotGeometry args={[0.8, 0.26, 160, 24]} />}
        {geometry === 'capsule' && <capsuleGeometry args={[0.5, 1.2, 12, 24]} />}
        {color === 'glass' ? (
          <MeshTransmissionMaterial thickness={0.6} roughness={0.08} transmission={1} ior={1.3} chromaticAberration={0.02} backside color="#F4F1ED" />
        ) : (
          <meshStandardMaterial color={color} roughness={0.25} metalness={0.55} />
        )}
      </mesh>
    </Float>
  );
}

/** Lightweight decorative 3D layer (lazy-loaded; skipped for reduced-motion users and small screens). */
export default function FloatingScene({ variant = 'login' }: { variant?: 'login' | 'hero' }) {
  return (
    <Canvas dpr={[1, 1.6]} camera={{ position: [0, 0, 7], fov: 40 }} gl={{ antialias: true, alpha: true, powerPreference: 'low-power' }} style={{ pointerEvents: 'none' }}>
      <ambientLight intensity={0.6} />
      <directionalLight position={[4, 6, 5]} intensity={1.8} color="#F4F1ED" />
      <pointLight position={[-4, -2, 3]} intensity={30} color="#C9313B" />
      {/* Built locally from light panels: no remote HDR download, CSP-safe. */}
      <Environment resolution={64}>
        <Lightformer intensity={2.2} color="#F4F1ED" position={[0, 4, -6]} scale={[10, 2, 1]} />
        <Lightformer intensity={3} color="#C9313B" position={[-5, -1, -3]} scale={[3, 6, 1]} />
        <Lightformer intensity={1.2} color="#FFFFFF" position={[5, 1, 2]} scale={[2, 5, 1]} />
      </Environment>
      {variant === 'login' ? (
        <>
          <Shape position={[-2.4, 1.6, -1]} color="#C9313B" scale={0.55} geometry="torus" />
          <Shape position={[2.5, -1.2, -0.5]} color="glass" scale={0.75} geometry="sphere" speed={0.7} />
          <Shape position={[1.9, 2.2, -2]} color="#242628" scale={0.5} geometry="knot" speed={1.2} />
        </>
      ) : (
        <>
          <Shape position={[-2.2, 0.8, -1]} color="#C9313B" scale={0.6} geometry="knot" />
          <Shape position={[2.3, -0.6, -1]} color="glass" scale={0.8} geometry="sphere" speed={0.6} />
          <Shape position={[0.2, 2, -2.5]} color="#F4F1ED" scale={0.35} geometry="capsule" />
        </>
      )}
    </Canvas>
  );
}
