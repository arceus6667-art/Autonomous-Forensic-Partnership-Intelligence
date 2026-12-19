'use client';
import { Canvas, useFrame } from '@react-three/fiber';
import { Line, Sparkles } from '@react-three/drei';
import { useRef } from 'react';
import type { RefObject } from 'react';
import { Group, MathUtils, Vector3 } from 'three';

const locations: [number, number, number][] = [[-3.3, 1.6, -.3], [2.85, 2.16, -.2], [3.18, -1.6, 0], [-3.14, -1.85, 0], [.15, 2.85, -1], [.7, -2.6, -.4]];
const offsets = [new Vector3(), new Vector3(-1.15, 0, 0), new Vector3(0, .8, 0), new Vector3(.1, -.3, 0), new Vector3(1, -.4, 0), new Vector3()];
const dots = locations.map(point => new Vector3(...point));

type SceneProps = { stage: number; compact: boolean; idle: boolean; progress?: RefObject<number> };

function System({ stage, compact, idle, progress }: SceneProps) {
  const body = useRef<Group>(null);
  const ring = useRef<Group>(null);
  const packets = useRef<Group>(null);
  useFrame(({ clock, camera }, delta) => {
    if (idle) return;
    const t = clock.elapsedTime;
    const target = offsets[stage];
    if (body.current) {
      body.current.rotation.y += delta * .15;
      body.current.rotation.x = Math.sin(t * .24) * .24;
      body.current.position.lerp(target, .045);
      const scale = stage === 1 || stage === 5 ? .68 : 1;
      body.current.scale.setScalar(MathUtils.lerp(body.current.scale.x, scale, .04));
    }
    if (ring.current) ring.current.rotation.z += delta * .085;
    if (packets.current) packets.current.children.forEach((packet, i) => {
      const progress = (t * (.12 + i * .008) + i / 6) % 1;
      packet.position.copy(dots[i]).multiplyScalar(stage === 5 ? 1 - progress : progress);
    });
    const position = progress?.current ?? 0;
    camera.position.x = MathUtils.lerp(camera.position.x, (stage - 2) * .13 + position * .28, .035);
    camera.position.y = MathUtils.lerp(camera.position.y, Math.sin(position * Math.PI) * .42, .035);
    camera.position.z = MathUtils.lerp(camera.position.z, stage === 2 ? 11 : 9.5, .035);
    camera.lookAt(0, 0, 0);
  });
  return <>
    <group ref={body}>
      <mesh><icosahedronGeometry args={[1.66, compact ? 1 : 2]}/><meshBasicMaterial wireframe color={stage === 5 ? '#43e2b0' : '#6eaaff'} transparent opacity={.74}/></mesh>
      <mesh rotation={[.2,.25,.5]}><icosahedronGeometry args={[1.59, 1]}/><meshBasicMaterial color="#2b61b9" transparent opacity={.14}/></mesh>
      <mesh rotation={[.4,.3,0]}><octahedronGeometry args={[1, 0]}/><meshBasicMaterial wireframe color="#8bc4ff" transparent opacity={.6}/></mesh>
      <mesh><sphereGeometry args={[.13, 12, 12]}/><meshBasicMaterial color="#b3ddff"/></mesh>
    </group>
    <group ref={ring}>{[0, 1, 2].slice(0, compact ? 2 : 3).map(i => <mesh key={i} rotation={[.35 + i * .6, .65 * i, .28 + i]}><torusGeometry args={[2.15 + i * .25, .008, 5, compact ? 44 : 72]}/><meshBasicMaterial color="#649cf1" transparent opacity={.52 - i * .09}/></mesh>)}</group>
    {locations.map((point, i) => {
      const color = i === 2 ? (stage === 4 ? '#f5b942' : '#32d6a0') : '#75aaff';
      return <group key={i}><Line points={[[0, 0, 0], point]} color={color} lineWidth={.85} transparent opacity={stage === 4 && i === 2 ? .9 : .34}/><mesh position={point} rotation={[.2,.4,.15]}><boxGeometry args={[.25, .25, .25]}/><meshBasicMaterial wireframe color={color}/></mesh><mesh position={point}><sphereGeometry args={[.045, 9, 9]}/><meshBasicMaterial color={color}/></mesh></group>;
    })}
    <group ref={packets}>{locations.map((point, i) => <mesh position={point} key={i}><sphereGeometry args={[.045, 8, 8]}/><meshBasicMaterial color={i === 2 ? '#32d6a0' : '#b3dbff'}/></mesh>)}</group>
    {!compact && <Sparkles count={34} scale={[8, 6, 3]} size={1.1} speed={idle ? 0 : .22} color="#82b4fc" opacity={.6}/>}
  </>;
}

export default function Scene({ stage, compact, idle, progress }: SceneProps) {
  return <Canvas dpr={compact ? 1 : [1, 1.45]} frameloop={idle ? 'demand' : 'always'} camera={{ position: [0,0,9.5], fov: 44 }} gl={{ alpha: true, antialias: !compact, powerPreference: 'low-power' }}><System stage={stage} compact={compact} idle={idle} progress={progress}/></Canvas>;
}
