'use client';

import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { CanvasTexture, DoubleSide, MathUtils, SRGBColorSpace } from 'three';
import type { Group } from 'three';
import type { BookArt } from './book-experience';

const width = 2.02;
const height = 2.90;
const depth = .27;
const leafCount = 7;

function paperTexture(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) draw(ctx);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function lines(ctx: CanvasRenderingContext2D, value: string, x: number, y: number, max: number, spacing: number) {
  let current = '';
  for (const word of value.split(/\s+/)) {
    const test = current ? current + ' ' + word : word;
    if (current && ctx.measureText(test).width > max) { ctx.fillText(current, x, y, max); y += spacing; current = word; }
    else current = test;
  }
  if (current) ctx.fillText(current, x, y, max);
  return y + spacing;
}

function jacket(ctx: CanvasRenderingContext2D, art: BookArt, back: boolean) {
  const wash = ctx.createLinearGradient(0, 0, 720, 1024);
  wash.addColorStop(0, '#1b3651'); wash.addColorStop(.52, '#0f1c2b'); wash.addColorStop(1, '#0c111a');
  ctx.fillStyle = wash; ctx.fillRect(0, 0, 720, 1024);
  for (let i = 0; i < 1250; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(180,206,228,.05)' : 'rgba(1,4,10,.11)';
    ctx.fillRect((i * 173) % 720, (i * 193) % 1024, 3 + i % 7, 1);
  }
  ctx.strokeStyle = '#8ca4b9'; ctx.lineWidth = 1.5; ctx.strokeRect(45, 45, 630, 934);
  ctx.fillStyle = '#c8d5e5'; ctx.font = '22px monospace'; ctx.fillText('AFPI RESEARCH', 77, 116);
  ctx.fillStyle = '#f1f4f7';
  if (back) {
    ctx.font = '52px Georgia'; lines(ctx, art.title, 77, 214, 555, 58);
    ctx.fillStyle = '#cbd5df'; ctx.font = '27px Arial'; lines(ctx, art.description, 77, 344, 555, 41);
    ctx.fillStyle = '#a4b9c7'; ctx.font = '23px monospace'; ctx.fillText('RESEARCH AND METHODOLOGY', 77, 880);
  } else {
    const font = art.title.length > 32 ? 77 : 104;
    ctx.font = String(font) + 'px Georgia';
    const next = lines(ctx, art.title, 72, 274, 570, font * 1.04);
    ctx.fillStyle = '#c7d5e4'; ctx.font = '35px Georgia'; lines(ctx, art.subtitle, 77, next + 29, 565, 48);
    ctx.save(); ctx.translate(431, 710); ctx.rotate(-.26);
    for (let i = 0; i < 9; i++) {
      ctx.strokeStyle = i % 3 === 0 ? 'rgba(205,227,245,.44)' : 'rgba(87,156,216,.37)';
      ctx.beginPath(); ctx.ellipse(0, 0, 95 + i * 17, 31 + i * 8, i * .08, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle = '#7597b5'; ctx.beginPath(); ctx.moveTo(77, 867); ctx.lineTo(642, 867); ctx.stroke();
    ctx.fillStyle = '#f1f4f7'; ctx.font = '32px Georgia'; ctx.fillText(art.author, 77, 925, 560);
  }
}

function useSurfaces(art: BookArt) {
  const surface = useMemo(() => ({
    front: paperTexture(720, 1024, ctx => jacket(ctx, art, false)),
    back: paperTexture(720, 1024, ctx => jacket(ctx, art, true)),
    spine: paperTexture(128, 1024, ctx => {
      ctx.fillStyle = '#172535'; ctx.fillRect(0, 0, 128, 1024);
      ctx.strokeStyle = '#7f9ab2'; ctx.strokeRect(12, 25, 104, 974);
      ctx.translate(76, 93); ctx.rotate(Math.PI / 2);
      ctx.font = '41px Georgia'; ctx.fillStyle = '#eef3f8'; ctx.fillText(art.title, 0, 0, 630);
      ctx.font = '20px monospace'; ctx.fillStyle = '#a4b9c7'; ctx.fillText('AFPI', 755, 0);
    }),
    edge: paperTexture(256, 256, ctx => {
      ctx.fillStyle = '#dcd9cc'; ctx.fillRect(0, 0, 256, 256);
      for (let i = 2; i < 256; i += 3) {
        ctx.fillStyle = i % 15 === 2 ? '#aaa89d' : '#c2bfb1'; ctx.fillRect(i, 0, 1, 256);
      }
    }),
    top: paperTexture(256, 256, ctx => {
      ctx.fillStyle = '#e5e2d7'; ctx.fillRect(0, 0, 256, 256);
      for (let i = 2; i < 256; i += 3) { ctx.fillStyle = '#c1beb1'; ctx.fillRect(0, i, 256, 1); }
    }),
    leaf: paperTexture(480, 680, ctx => {
      ctx.fillStyle = '#eae7dd'; ctx.fillRect(0, 0, 480, 680);
      ctx.fillStyle = '#33587c'; ctx.font = '15px monospace'; ctx.fillText('AFPI — RESEARCH EDITION', 48, 68);
      ctx.strokeStyle = '#7d8f9d'; ctx.beginPath(); ctx.moveTo(48, 83); ctx.lineTo(432, 83); ctx.stroke();
      ctx.fillStyle = '#172c3e'; ctx.font = '35px Georgia'; lines(ctx, art.title, 46, 181, 385, 43);
      ctx.fillStyle = '#485366'; ctx.font = '20px Georgia'; lines(ctx, art.subtitle, 48, 365, 382, 28);
    }),
  }), [art]);
  const invalidate = useThree(state => state.invalidate);
  useEffect(() => {
    const illustrated = [ [art.front, surface.front], [art.back, surface.back] ] as const;
    let active = true;
    const pictures = illustrated.flatMap(([path, imageTexture]) => {
      if (!path) return [];
      const image = new Image();
      image.onload = () => {
        if (!active) return;
        const canvas = imageTexture.image as HTMLCanvasElement;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const scale = Math.max(canvas.width / image.naturalWidth, canvas.height / image.naturalHeight);
        const w = image.naturalWidth * scale;
        const h = image.naturalHeight * scale;
        ctx.drawImage(image, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
        imageTexture.needsUpdate = true;
        invalidate();
      };
      image.src = path;
      return [image];
    });
    return () => {
      active = false;
      for (const image of pictures) image.onload = null;
      for (const texture of Object.values(surface)) texture.dispose();
    };
  }, [art, surface, invalidate]);
  return surface;
}

type SceneProps = { art: BookArt; yaw: number; opened: number; onUnavailable: () => void; compact: boolean };

function BookObject({ art, yaw, opened, onUnavailable }: SceneProps) {
  const group = useRef<Group>(null);
  const lid = useRef<Group>(null);
  const leaves = useRef<(Group | null)[]>([]);
  const surface = useSurfaces(art);
  const invalidate = useThree(state => state.invalidate);
  const anim = useRef(opened);
  const canvas = useThree(state => state.gl.domElement);
  useEffect(() => {
    canvas.addEventListener('webglcontextlost', onUnavailable);
    return () => canvas.removeEventListener('webglcontextlost', onUnavailable);
  }, [canvas, onUnavailable]);
  useFrame((_, delta) => {
    if (!group.current || !lid.current) return;
    const dt = Math.min(delta, .05);
    anim.current = MathUtils.damp(anim.current, opened, 9, dt);
    group.current.rotation.y = MathUtils.damp(group.current.rotation.y, yaw + .10 * anim.current, 11, dt);
    group.current.position.x = .70 * anim.current;
    lid.current.rotation.y = -2.48 * anim.current;
    leaves.current.forEach((leaf, index) => {
      if (!leaf) return;
      const progress = MathUtils.smoothstep(anim.current, .17 + index * .052, .62 + index * .052);
      leaf.rotation.y = -progress * (2.22 - index * .116);
      leaf.rotation.z = progress * (.008 + index * .003);
      leaf.visible = anim.current > .025;
    });
    if (Math.abs(opened - anim.current) > .0005 || Math.abs(group.current.rotation.y - (yaw + .10 * anim.current)) > .0005) invalidate();
  });
  return <group ref={group} rotation={[-.06, -.33, -.075]}>
    <mesh position={[0, 0, -depth / 2 - .035]}>
      <boxGeometry args={[width, height, .055]}/>
      <meshStandardMaterial attach="material-0" color="#111927"/><meshStandardMaterial attach="material-1" color="#111927"/>
      <meshStandardMaterial attach="material-2" color="#111927"/><meshStandardMaterial attach="material-3" color="#111927"/>
      <meshStandardMaterial attach="material-4" color="#294259"/><meshStandardMaterial attach="material-5" map={surface.back} roughness={.74}/>
    </mesh>
    <mesh position={[-.008, 0, 0]}>
      <boxGeometry args={[width - .105, height - .09, depth]}/>
      <meshStandardMaterial attach="material-0" map={surface.edge} roughness={.9}/><meshStandardMaterial attach="material-1" color="#c1bdae"/>
      <meshStandardMaterial attach="material-2" map={surface.top}/><meshStandardMaterial attach="material-3" map={surface.top}/>
      <meshStandardMaterial attach="material-4" map={surface.leaf}/><meshStandardMaterial attach="material-5" color="#d6d1c4"/>
    </mesh>
    <mesh position={[-width / 2 + .043, 0, 0]}>
      <boxGeometry args={[.085, height, depth + .10]}/>
      <meshStandardMaterial attach="material-0" color="#132033"/><meshStandardMaterial attach="material-1" map={surface.spine} roughness={.68}/>
      <meshStandardMaterial attach="material-2" color="#26394b"/><meshStandardMaterial attach="material-3" color="#26394b"/>
      <meshStandardMaterial attach="material-4" color="#18273a"/><meshStandardMaterial attach="material-5" color="#18273a"/>
    </mesh>
    {Array.from({ length: leafCount }, (_, index) => <group key={index} position={[-width / 2 + .065, 0, depth / 2 + .005 + index * .002]}>
      <group ref={leaf => { leaves.current[index] = leaf; }} visible={false}>
        <group position={[(width - .12) / 2, 0, 0]}>
          <mesh><planeGeometry args={[width - .12, height - .095]}/><meshStandardMaterial map={index === 0 ? surface.leaf : undefined} color={index === 0 ? '#fff' : '#e9e5d9'} side={DoubleSide} roughness={.9}/></mesh>
        </group>
      </group>
    </group>)}
    <group ref={lid} position={[-width / 2 + .045, 0, depth / 2 + .055]}>
      <mesh position={[width / 2 - .045, 0, 0]}>
        <boxGeometry args={[width, height, .060]}/>
        <meshStandardMaterial attach="material-0" color="#142236"/><meshStandardMaterial attach="material-1" color="#142236"/>
        <meshStandardMaterial attach="material-2" color="#192b40"/><meshStandardMaterial attach="material-3" color="#192b40"/>
        <meshStandardMaterial attach="material-4" map={surface.front} roughness={.72} metalness={.04}/><meshStandardMaterial attach="material-5" color="#263d52" roughness={.86}/>
      </mesh>
    </group>
  </group>;
}

export default function BookScene({ art, yaw, opened, onUnavailable, compact }: SceneProps) {
  return <Canvas frameloop="demand" dpr={compact ? 1 : [1, 1.4]} camera={{ position: [0, .23, 7.75], fov: 37 }} gl={{ antialias: !compact, alpha: true, powerPreference: "low-power" }}>
    <ambientLight intensity={1.65}/><directionalLight position={[2, 5, 5]} intensity={2.25} color="#e5efff"/><directionalLight position={[-3, -1, 4]} intensity={.65} color="#789fce"/>
    <BookObject art={art} yaw={yaw} opened={opened} onUnavailable={onUnavailable} compact={compact}/>
  </Canvas>;
}

