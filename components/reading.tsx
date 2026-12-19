import katex from 'katex';
import { ArrowRight, ArrowUpRight, FileText } from 'lucide-react';
import Link from 'next/link';
import { name, paper } from '@/lib/research';
import { hasManuscript } from '@/lib/manuscript-file';

export function PageIntro({ label, title, description }: { label: string; title: string; description: string }) {
  return <header className="page-intro"><div className="wrap"><div className="eyebrow">{label}</div><h1>{title}</h1><p>{description}</p></div></header>;
}
export function Title({ label, title, description }: { label: string; title: string; description?: string }) {
  return <div className="section-title"><div className="eyebrow">{label}</div><h2>{title}</h2>{description && <p>{description}</p>}</div>;
}
export function TextLink({ href, children }: { href: string; children: React.ReactNode }) {
  return <Link className="text-link" href={href}>{children}<ArrowRight size={16}/></Link>;
}
export function Equation({ expression }: { expression: string }) {
  return <div className="equation" dangerouslySetInnerHTML={{ __html: katex.renderToString(expression, { displayMode: true, throwOnError: false, output: 'htmlAndMathml', trust: false }) }}/>;
}
export function PaperCard() {
  return <article className="paper-card panel"><div className="paper-icon"><FileText size={32}/></div><div><div className="eyebrow">RESEARCH MANUSCRIPT · PUBLICATION PENDING</div><h3>Beyond Assistance: Autonomous Forensic Partnership Intelligence</h3><p>{name} · A mathematical and governance-centric framework for verifiable digital forensic investigations.</p></div>{hasManuscript() ? <a href={paper} className="button secondary" target="_blank" rel="noopener">Read PDF <ArrowUpRight size={16}/></a> : <Link href="/research#paper-reader" className="button secondary">Manuscript status <ArrowRight size={16}/></Link>}</article>;
}
