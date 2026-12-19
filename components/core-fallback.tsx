import { useId } from 'react';
const points = Array.from({ length: 75 }, (_, index) => {
  const y = 1 - 2 * (index + .5) / 75;
  const r = Math.sqrt(1 - y * y);
  const angle = index * Math.PI * (3 - Math.sqrt(5));
  return { x: r * Math.cos(angle), y, z: r * Math.sin(angle) };
});
const edges = points.flatMap((a, i) => points.slice(i + 1).flatMap(b =>
  Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < .57 ? [[a, b] as const] : []));
const nodes = [[116, 119], [502, 119], [516, 346], [115, 377], [323, 65], [361, 440]];
export function CoreFallback() {
  const glow = useId();
  return <svg className="core-fallback" viewBox="0 0 620 500" aria-hidden="true">
    <defs><radialGradient id={glow}><stop stopColor="#438bff" stopOpacity=".3"/><stop offset="1" stopColor="#438bff" stopOpacity="0"/></radialGradient></defs>
    <circle cx="310" cy="250" r="200" fill={'url(#' + glow + ')'}/>
    {[145, 179, 198].map(r => <circle key={r} cx="310" cy="250" r={r} fill="none" stroke="#5c91d1" strokeOpacity=".24" strokeDasharray={r === 198 ? '2 9' : undefined}/>)}
    <ellipse cx="310" cy="250" rx="232" ry="105" transform="rotate(-26 310 250)" fill="none" stroke="#508ad6" strokeOpacity=".38"/>
    <ellipse cx="310" cy="250" rx="205" ry="94" transform="rotate(36 310 250)" fill="none" stroke="#508ad6" strokeOpacity=".32"/>
    {nodes.map(([x, y], i) => <g key={x}><path d={'M310 250 L' + x + ' ' + y} stroke={i === 2 ? '#32d6a0' : '#568ee7'} opacity=".55" strokeDasharray="4 6"/><circle cx={x} cy={y} r="8" fill="#0a1528" stroke={i === 2 ? '#32d6a0' : '#639aff'}/><circle cx={x} cy={y} r="2.5" fill={i === 2 ? '#32d6a0' : '#8ac7ff'}/></g>)}
    {edges.map(([a, b], index) => <line key={index} x1={310 + a.x * 130} y1={250 + a.y * 130} x2={310 + b.x * 130} y2={250 + b.y * 130} stroke="#6bafff" opacity={(a.z + b.z + 2) * .2 + .13}/>)}
    {points.map((a,i) => <circle key={i} cx={310 + a.x * 130} cy={250 + a.y * 130} r={a.z > .4 ? 2.1 : 1.2} fill="#9dd4ff" opacity={(a.z + 1) * .4 + .18}/>)}
    <circle cx="310" cy="250" r="9" fill="#c4e6ff"/><circle cx="310" cy="250" r="22" fill="none" stroke="#70baff" opacity=".7"/>
  </svg>;
}
