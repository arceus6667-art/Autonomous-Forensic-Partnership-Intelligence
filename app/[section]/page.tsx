import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/site-metadata';
import { notFound } from 'next/navigation';
import { ApplicationsPage } from '@/components/application-page';
import { AboutPage, PublicationsPage } from '@/components/academic-pages';
import { BookPage } from '@/components/book-page';
import { book, researcher } from '@/lib/publication-profile';
import { ArchitectureExplorer } from '@/components/architecture-explorer';
import { ResearchDocumentation } from '@/components/research-documentation';
import { MathematicsExplorer } from '@/components/mathematics-explorer';
import { AutonomyScale } from '@/components/autonomy-scale';

import LaboratoryDashboard from '@/components/afpi-lab/dashboard';
import { PageIntro, TextLink } from '@/components/reading';


const pages = {
  research: ['Research', 'Accountable autonomy in digital forensics', 'The research asks how an AI system can carry out authorized steps while producing observations an examiner can independently verify.'],
  architecture: ['Architecture', 'How the AFPI system is organized', 'The proposed architecture coordinates evidence, reasoning, and governance across six layers.'],
  mathematics: ['Mathematics', 'The formal AFPI model', 'The manuscript formalizes evidence integrity, provenance, uncertainty, operational quality, and the decision to proceed.'],
  lab: ['AFPI Lab', 'AFPI LAB', 'An Experimental Environment for Accountable Forensic Intelligence'],
  applications: ['Applications', 'Where AFPI could be evaluated', 'These candidate applications use authorized, previously acquired digital evidence or documented research datasets.'],
  publications: ['Publications', 'AFPI publications and manuscripts', 'The primary manuscript describes the proposed framework, formal model, and evaluation protocol.'],
  book: [book.title, book.title, book.subtitle],
  about: ['About', researcher.name, researcher.title],
} as const;

type Section = keyof typeof pages;
export const dynamicParams = false;
export function generateStaticParams() { return Object.keys(pages).map(section => ({ section })); }
const isSection = (section: string): section is Section => Object.hasOwn(pages, section);
export async function generateMetadata({ params }: { params: Promise<{ section: string }> }): Promise<Metadata> {
  const { section } = await params;
  if (!isSection(section)) return {};
  return pageMetadata(pages[section][0], pages[section][2], "/" + section + "/");
}
function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="doc-block"><h2>{title}</h2>{children}</section>;
}

function Research() { return <ResearchDocumentation/>; }
function Mathematics() { return <MathematicsExplorer/>; }
function ArchitectureDoc() {
  return <><ArchitectureExplorer/><div className="reading architecture-reading">
    <Block title="Governance across the workflow"><p>Keep the system's scope independent of instructions found inside evidence. Record rejected findings and unresolved exceptions alongside accepted claims. Use protected reference digests and independently retained checkpoints to help reviewers identify changes in the record.</p><TextLink href="/lab">Test sample policy outcomes</TextLink></Block>
    <AutonomyScale/>
  </div></>;
}
function Laboratory() { return <LaboratoryDashboard/>; }
const sections = { research: Research, architecture: ArchitectureDoc, mathematics: Mathematics, lab: Laboratory, applications: ApplicationsPage, publications: PublicationsPage, book: BookPage, about: AboutPage };

export default async function SectionPage({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  if (!isSection(section)) notFound();
  if (section === 'book') return <BookPage/>;
  const [label, title, description] = pages[section];
  const Content = sections[section];
  return <><PageIntro label={label.toUpperCase()} title={title} description={description}/><div className="wrap page-content"><Content/></div></>;
}
