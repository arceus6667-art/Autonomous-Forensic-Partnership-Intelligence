import { hasManuscript } from '@/lib/manuscript-file';
import { FileText, Download } from 'lucide-react';
import { ManuscriptActions } from './manuscript-actions';
import { PaperReader } from './pdf-reader';
import { ReadingMode, ReferenceLibrary } from './research-tools';
import { TextLink } from './reading';
import { AutonomyScale } from './autonomy-scale';
import { department, institution, name } from '@/lib/research';
import { bibtex, citation, manuscriptAbstract, manuscriptStatus, manuscriptTitle, paperFilename, paperPath, references } from '@/lib/manuscript';

const sections = [
  ['abstract', 'Abstract', 'AFPI is a human-governed framework for authorized digital forensic tasks. It combines integrity checks, linked custody records, calibrated uncertainty, independent verification, and evidence-linked reporting. The manuscript proposes two distinct instruments: a quality index and a constrained decision policy. Its comparative study is prospective.'],
  ['introduction', 'Introduction', 'An examiner needs to explain where digital evidence originated, how it was preserved, and how an observation was derived. Automation can reduce repetitive processing. Traceable procedures and reproducible checks are required before an automated observation can support a finding.'],
  ['research-background', 'Research Background', 'Electronic evidence is increasing in scale and complexity. Standardized representations and modular forensic tooling support repeatable processing. The manuscript limits its scope to digital material already acquired under appropriate authorization.'],
  ['literature-review', 'Literature Review', 'Prior work covers forensic automation definitions, evidence mining, interpretable models, integrated investigation agents, and benchmarks. The manuscript also discusses a jurisdiction-aware multi-agent investigation system. This is a narrative selection of relevant work.'],
  ['research-gap', 'Research Gap', 'AFPI asks whether explicit authorization gates, independent verification, and calibrated referral reduce unsupported claims or examiner workload at comparable analytical coverage. Governance and multi-agent orchestration already appear in earlier research.'],
  ['research-objectives', 'Research Objectives', 'Specify a conceptual architecture, formalize the conditions under which a task may proceed, and design a reproducible comparison. Preserve originals, authorization limits, and examiner accountability throughout the workflow.'],
  ['research-questions', 'Research Questions', 'What distinguishes accountable autonomy from ordinary automation? How can a verifiable decision policy express mandatory controls and escalation? How should it be evaluated against conventional and AI-assisted workflows?'],
  ['hypotheses', 'Hypotheses', 'The hypotheses below are prospective. Each needs an appropriate comparison and pre-specified evaluation.'],
  ['proposed-paradigm', 'Proposed Paradigm', 'In the proposed partnership, computational initiative can advance an approved workflow. The examiner retains responsibility for scope, exceptions, and the final report. Higher levels delegate additional operational steps within the authorized boundary.'],
  ['mathematical-foundations', 'Mathematical Foundations', 'The manuscript specifies digest comparison, linked provenance, Bayesian reasoning across defined hypotheses, normalized entropy, calibration, FRI, and constrained expected loss. Mandatory conditions determine permitted actions before optimization.'],
  ['system-architecture', 'System Architecture', 'Evidence, reasoning, and governance are separate responsibilities. Analytical agents work from authorized copies or derived data. A verifier challenges candidate observations, and a policy controller determines whether the operation may progress or requires examiner review.'],
  ['experimental-methodology', 'Experimental Methodology', 'Compare conventional human-led, AI-assisted, and AFPI workflows across authorized documented datasets and synthetic cases. Use independently prepared ground truth, source-level split, frozen thresholds, and shared tools where feasible. Report recall, unsupported claims, active examiner time, repeatability, calibration, and missed controls.'],
  ['legal-and-ethical-considerations', 'Legal and Ethical Considerations', 'The manuscript discusses electronic evidence and certification in the Indian context. Qualified professionals determine the requirements for their case and jurisdiction. Limit collection and processing to the approved scope, protect irrelevant personal information, and retain meaningful human review.'],
  ['limitations', 'Limitations', 'The manuscript reports no empirical performance, human study, or courtroom validation. Tools with common assumptions can undermine verification independence. Calibration may degrade on unfamiliar data. A protected record can still describe an incorrect observation.'],
  ['future-research', 'Future Research', 'Conduct pilot studies, test sensitivity to FRI weights, compare weighted and unweighted measures, and evaluate the contribution of independent verification and adaptive referral with ablation studies. Report failures, referrals, and coverage together with accuracy.'],
  ['references', 'References', 'The library follows the manuscript’s numbering and links to verified metadata or official sources. Verification notes flag details still needing confirmation.'],
] as const;

const hypotheses = [
  'Reduce active examiner time while meeting a justified recall margin.',
  'Reduce unsupported claims through independent verification.',
  'Improve detection of controlled record modifications through protected provenance.',
  'Reduce accepted erroneous findings through risk- and uncertainty-based referral.',
];

export function ResearchStatus() {
  const status = [['Theoretical framework', 'Drafted'], ['Mathematical formulation', 'Proposed'], ['Prototype', 'In development'], ['Experimental validation', 'Pending'], ['Peer review', 'Pending'], ['Publication', 'Pending']];
  return <section className="research-status panel" aria-label="Research progress"><h2>Research progress</h2><dl>{status.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl></section>;
}

export function ManuscriptPanel({ showAbstract = false }: { showAbstract?: boolean }) {
  const available = hasManuscript();
  return <section className="manuscript-panel panel" aria-label="Research manuscript">
    <div className="eyebrow"><FileText size={16}/> {manuscriptStatus}</div>
    <h2>{manuscriptTitle}</h2>
    <p><strong>{name}</strong><br/>{department}<br/>{institution}<br/>Mumbai, India</p>
    <div className="button-row">
      <a className="button secondary" href="#paper-reader">Jump to reader</a>
      {available && <a className="button secondary" href={paperPath} download={paperFilename}><Download size={16}/> Download PDF</a>}
      <ReadingMode/>
    </div>
    {showAbstract && <section className="academic-abstract"><h3>Abstract</h3><p>{manuscriptAbstract}</p></section>}
    <ManuscriptActions bibtex={bibtex} citation={citation} manuscriptTitle={manuscriptTitle}/>
    <PaperReader available={available} paperPath={paperPath} paperFilename={paperFilename}/>
  </section>;
}

export function ResearchDocumentation() {
  return <div className="research-documentation">
    <ManuscriptPanel/>
    <div className="research-layout">
      <aside className="research-sidebar"><nav aria-label="Research table of contents"><strong>On this page</strong><ol>{sections.map(([id, title]) => <li key={id}><a href={'#' + id}>{title}</a></li>)}</ol></nav></aside>
      <div className="reading research-sections"><ResearchStatus/>{sections.map(([id, title, content]) => <section className="doc-block" key={id} id={id}>
        <h2>{title}</h2><p>{content}</p>
        {id === 'hypotheses' && <ol className="doc-list">{hypotheses.map((text, i) => <li key={text}><strong>H{i + 1}.</strong> {text}</li>)}</ol>}
        {id === 'proposed-paradigm' && <AutonomyScale/>}
        {id === 'mathematical-foundations' && <TextLink href="/mathematics">Open Mathematics Explorer</TextLink>}
        {id === 'system-architecture' && <TextLink href="/architecture">Inspect the interactive architecture</TextLink>}
        {id === 'legal-and-ethical-considerations' && <TextLink href="/about#research-ethics">Read the project’s research ethics policy</TextLink>}
        {id === 'references' && <ReferenceLibrary references={references}/>}
      </section>)}</div>
    </div>
  </div>;
}
