import Link from 'next/link';
import { Activity, ArrowDown, ArrowRight, ArrowUpRight, BookOpen, BrainCircuit, Fingerprint, GitBranch, ScanLine, ShieldCheck, Workflow } from 'lucide-react';
import { Architecture } from '@/components/architecture';
import { BookLaunchClock } from '@/components/book-launch-clock';
import { OpenResearchEcosystem } from '@/components/academic-pages';
import { book } from '@/lib/publication-profile';
import { Lab } from '@/components/lab';
import { PaperCard, TextLink, Title } from '@/components/reading';
import { Narrative, Visual } from '@/components/visual';
import { hasManuscript } from '@/lib/manuscript-file';
import { department, email, foundations, institution, name, paper } from '@/lib/research';

const foundationIcons = [Fingerprint, GitBranch, BrainCircuit, Activity, ScanLine, ShieldCheck];

export default function Home() {
  return <>
    <section className="hero"><div className="wrap hero-grid">
      <div className="hero-copy">
        <div className="status-badge"><i/> Theoretical Framework <b/> Experimental Prototype</div>
        <h1>Autonomous Forensic<br className="hero-break"/> Partnership Intelligence</h1>
        <p className="tagline">Beyond Assistance.<br/><em>Towards Accountable Intelligence.</em></p>
        <p className="hero-description">A proposed scientific framework exploring how artificial intelligence can independently execute authorized forensic operations while preserving evidence integrity, transparency, reproducibility and meaningful human oversight.</p>
        <div className="button-row"><Link className="button primary" href="/research">Explore the Research <ArrowRight size={16}/></Link>{hasManuscript() ? <a className="button secondary" href={paper} target="_blank" rel="noopener">Read Research Paper <ArrowUpRight size={15}/></a> : <Link className="button secondary" href="/research#paper-reader">Manuscript status <ArrowRight size={15}/></Link>}</div>
        <Link className="text-link prototype-link" href="/lab"><Workflow size={16}/> Launch Interactive Prototype <ArrowRight size={15}/></Link>
        <div className="attribution"><strong>Proposed by {name}</strong><span>{department}</span><span>{institution}</span></div>
      </div>
      <div className="hero-art"><Visual/></div>
    </div><div className="wrap hero-footer"><a href="#problem" className="eyebrow"><ArrowDown size={14}/> EXPLORE THE FRAMEWORK</a><span className="mono">AFPI / RESEARCH INITIATIVE</span></div></section>

    <section id="problem" className="section wrap split-intro"><Title label="THE RESEARCH PROBLEM" title="What makes a digital finding defensible?"/><div className="research-copy"><p>Digital investigations can involve more electronic material than an examiner can review manually. Automation can reduce repetitive work, but an AI-generated finding still needs a traceable source, a documented method, and a check that another examiner can reproduce.</p><TextLink href="/research">Read the research questions</TextLink></div></section>

    <section className="section band"><div className="wrap"><Title label="THE AFPI PHILOSOPHY" title="How an accountable forensic partner works" description="An AI assistant waits for individual instructions. In AFPI, a system can progress through a bounded workflow that an examiner has approved. Each candidate finding has to withstand independent checks."/><Narrative/></div></section>

    <section className="section wrap"><Title label="SCIENTIFIC FOUNDATIONS" title="Six foundations for verifiable reasoning"/>
      <div className="card-grid">{foundations.map((item, i) => { const Icon = foundationIcons[i]; return <article className="panel foundation" key={item.title}><Icon size={23}/><h3>{item.title}</h3><p>{item.text}</p></article>; })}</div><TextLink href="/mathematics">Explore the mathematical formulation</TextLink>
    </section>
    <section className="section band"><div className="wrap"><Title label="ARCHITECTURE" title="From authorized evidence to examiner review" description="Select a layer to see its role in the proposed workflow."/><Architecture/><TextLink href="/architecture">Read the architecture documentation</TextLink></div></section>
    <section className="section wrap"><Title label="INTERACTIVE LABORATORY" title="See what the policy does when conditions change"/><Lab preview/><TextLink href="/lab">Launch the full AFPI Lab</TextLink></section>
    <section className="section band"><div className="wrap"><Title label="RESEARCH PUBLICATIONS" title="The AFPI research manuscript"/><PaperCard/><TextLink href="/publications">View publications and planned research outputs</TextLink></div></section>
    <div className="wrap"><OpenResearchEcosystem/></div>
    <section className="section wrap book-teaser"><div><Title label="AFPI RESEARCH BOOK" title={book.title} description={book.subtitle}/><BookLaunchClock releaseAt={book.releaseAt} timeZone={book.timeZone} compact/></div><div className="book-art" aria-hidden="true"><BookOpen size={66} strokeWidth={1}/><span>AFPI</span></div></section>
    <section className="section band"><div className="wrap split-intro"><Title label="RESEARCHER PROFILE" title={name}/><div className="research-copy"><p>Undergraduate Student · Artificial Intelligence and Machine Learning<br/>{institution}, Mumbai, India</p><p>Research interests include digital forensics, evidence provenance, and accountable AI.</p><a className="text-link" href={'mailto:' + email}>{email}<ArrowUpRight size={15}/></a><br/><TextLink href="/about">About the researcher</TextLink></div></div></section>
  </>;
}
