'use client';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

const labels = ['Provenance', 'Reproducibility', 'Explanation', 'Confidence', 'Verification'];
export default function QualityChart({ values }: { values: readonly (number | null)[] }) {
  const data = labels.map((component, i) => ({ component, score: values[i] === null ? null : (values[i] ?? 0) * 100 }));
  return <figure className="quality-chart"><figcaption>Illustrative quality components</figcaption>
    <div aria-hidden="true"><ResponsiveContainer width="100%" height={170}><BarChart data={data} layout="vertical" margin={{ right: 14 }}><CartesianGrid horizontal={false} stroke="var(--border)" strokeDasharray="3 4"/><XAxis type="number" domain={[0, 100]} hide/><YAxis type="category" dataKey="component" width={105} tick={{ fill: 'var(--muted)', fontSize: 11 }} axisLine={false} tickLine={false}/><Tooltip contentStyle={{ background: 'var(--panel)', border: '1px solid var(--border)' }}/><Bar dataKey="score" fill="var(--blue)" radius={[0, 4, 4, 0]} maxBarSize={14}/></BarChart></ResponsiveContainer></div>
    <ul className="sr-only">{data.map(item => <li key={item.component}>{item.component} {item.score ?? 'unknown'}{item.score === null ? '' : ' out of 100'}</li>)}</ul>
  </figure>;
}
