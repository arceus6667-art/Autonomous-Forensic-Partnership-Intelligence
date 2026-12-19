'use client';

import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Edges, Line, OrbitControls } from '@react-three/drei';
import { useEffect, useMemo, useRef } from 'react';
import type { ComponentRef } from 'react';
import { Group, MathUtils, Mesh, Vector3 } from 'three';
import { modules } from '@/lib/architecture';

type ModelProps = { selected: number; onSelect: (index: number) => void; expanded: boolean; focus: number; reset: number; reduced: boolean; idle: boolean; compact: boolean };
const palette = ['#74a7ff', '#53aaff', '#578aff', '#32d6a0', '#e5b95d', '#7ebcff'];
function offset(index: number, expanded: boolean) { return (2.5 - index) * (expanded ? .94 : .52); }

function Module({ index, expanded, active, reduced, onSelect }: { index: number; expanded: boolean; active: boolean; reduced: boolean; onSelect: () => void }) {
  const group = useRef<Group>(null);
  const color = palette[index];
  useFrame((_, delta) => {
    if (!group.current) return;
    const position = offset(index, expanded);
    group.current.position.y = reduced ? position : MathUtils.damp(group.current.position.y, position, 7, delta);
  });
  return <group ref={group} position={[0, offset(index, false), 0]}>
    <mesh onClick={event => { event.stopPropagation(); onSelect(); }}>
      <boxGeometry args={[3.5, .36, 2.25]}/>
      <meshStandardMaterial color={active ? color : '#15233b'} emissive={color} emissiveIntensity={active ? .46 : .12} metalness={.25} roughness={.42}/>
      <Edges color={color}/>
    </mesh>
    <mesh position={[1.29, .015, 1.14]}><boxGeometry args={[.42, .065, .025]}/><meshBasicMaterial color={color}/></mesh>
    <mesh position={[-1.28, .18, -.7]}><boxGeometry args={[.18, .028, .18]}/><meshBasicMaterial color={color}/></mesh>
  </group>;
}

function System({ selected, onSelect, expanded, focus, reset, reduced }: ModelProps) {
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
  const marker = useRef<Mesh>(null);
  const maxHeight = offset(0, expanded) + .15;
  const camera = useThree(state => state.camera);
  const initialPosition = useMemo(() => new Vector3(6.8, 4.2, 8.2), []);
  const lastFocus = useRef(focus);
  useEffect(() => {
    controls.current?.target.set(0, 0, 0);
    camera.position.copy(initialPosition);
    controls.current?.update();
  }, [camera, initialPosition, reset]);
  useEffect(() => {
    if (focus === lastFocus.current) return;
    lastFocus.current = focus;
    const y = offset(selected, expanded);
    controls.current?.target.set(0, y, 0);
    camera.position.set(3.9, y + 1.95, 4.65);
    controls.current?.update();
  }, [camera, expanded, focus, selected]);

  useFrame(({ clock }) => {
    if (!marker.current) return;
    marker.current.position.y = reduced ? maxHeight : maxHeight * (1 - 2 * ((clock.getElapsedTime() * .32) % 1));
  });
  return <>
    <ambientLight intensity={1.35}/><directionalLight position={[4, 6, 5]} intensity={2.15}/>
    <OrbitControls ref={controls} makeDefault minDistance={3.6} maxDistance={17} enableDamping={!reduced} enableZoom/>
    {modules.map((module, index) => <Module key={module.title} index={index} expanded={expanded} active={index === selected} reduced={reduced} onSelect={() => onSelect(index)}/>)}
    <Line points={[[1.98, maxHeight, 1.16], [1.98, -maxHeight, 1.16]]} color="#79baff" dashed dashSize={.1} gapSize={.09}/>
    <mesh ref={marker} position={[1.98, maxHeight, 1.16]}><sphereGeometry args={[.09, 12, 12]}/><meshBasicMaterial color="#9df6e0"/></mesh>
  </>;
}

export default function ArchitectureModel(props: ModelProps) {
  return <Canvas dpr={props.compact ? 1 : [1, 1.4]} frameloop={props.idle || props.reduced ? "demand" : "always"} camera={{ position: [6.8, 4.2, 8.2], fov: 40 }} gl={{ antialias: !props.compact, powerPreference: "low-power" }}>
    <System {...props}/>
  </Canvas>;
}
