import Link from 'next/link';
import { ArrowUpRight, BookOpen, Braces, Boxes, FileText, FlaskConical, Gauge, Mail } from 'lucide-react';
import { availableBookAsset } from '@/lib/book-assets';
import { scholarlyArticle } from '@/lib/site-metadata';
import { manuscriptAbstract } from '@/lib/manuscript';
import { hasManuscript } from '@/lib/manuscript-file';
import { collaboration, collaborationLink, ecosystem, httpsUrl, platforms, previousBook, publicationPlatformLink, researcher, researcherCitation } from '@/lib/publication-profile';
import { ManuscriptPanel, ResearchStatus } from './research-documentation';
import { CopyCitation } from './copy-citation';

export function AcademicLinks() {
  return <section className="academic-section" id="research-platforms" aria-labelledby="platforms-title">
    <h2 id="platforms-title">Research platforms</h2>
    <div className="academic-platforms">{platforms.map(platform => {
      const href = publicationPlatformLink(platform);
      return <article className="panel academic-platform" key={platform.id}>
        <span aria-hidden="true" className="academic-brand-mark" style={{ maskImage: 'url(' + platform.icon + ')' }}/>
        <h3>{platform.name}</h3><p>{platform.description}</p>
        {href ? <a className="text-link" href={href} target="_blank" rel="noopener noreferrer">Open {platform.name} <ArrowUpRight size={15}/></a> : <span className="academic-pending">Link Coming Soon</span>}
      </article>;
    })}</div>
  </section>;
}
const icons = [FileText, Boxes, FlaskConical, Braces, Gauge, BookOpen];

export function OpenResearchEcosystem() {
  return <section className="academic-section" aria-labelledby="ecosystem-title"><h2 id="ecosystem-title">Open research ecosystem</h2>
    <div className="academic-ecosystem">{ecosystem.map((item, index) => {
      const Icon = icons[index];
      return <Link className="panel academic-project" href={item.route} key={item.name}>
        <Icon size={22} aria-hidden="true"/><span className="academic-status">{item.status}</span><h3>{item.name}</h3><p>{item.description}</p><ArrowUpRight className="academic-project-arrow" size={17} aria-hidden="true"/>
      </Link>;
    })}</div>
  </section>;
}

export function PublicationsPage() {
  const planned = [
    { title: 'Future Mathematical Research', topic: 'The Mathematical Foundations of Accountable Forensic Autonomy', text: 'A planned study of decision rules, uncertainty and reliability measures for operations carried out under mandatory governance constraints.' },
    { title: 'Future Experimental Research', topic: 'Experimental Evaluation of Autonomous Forensic Partnership Intelligence', text: 'A planned study comparing human-led, AI-assisted, and AFPI workflows under a documented experimental protocol.' },
  ];
  return <>
    <div className="academic-publication-heading"><span className="eyebrow">Publication 01</span></div>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(scholarlyArticle(manuscriptAbstract, hasManuscript())).replace(/</g, "\\u003c") }}/><ManuscriptPanel showAbstract/>
    <ResearchStatus/>
    <section className="academic-section" aria-labelledby="research-pipeline"><h2 id="research-pipeline">Planned research</h2>
      <div className="academic-duo">{planned.map((item, index) => <article className="panel academic-planned" key={item.title}><span className="eyebrow">Publication 0{index + 2} · {item.title}</span><span className="academic-status">Planned Research</span><h3>{item.topic}</h3><p>{item.text}</p></article>)}</div>
    </section>
    <AcademicLinks/><OpenResearchEcosystem/>
  </>;
}

export function Collaboration() {
  return <section className="academic-section" id="collaboration" aria-labelledby="collaboration-title">
    <h2 id="collaboration-title">Research collaboration</h2>
    <p>Choose a topic to open an email draft addressed to {researcher.email}. Add your research question, relevant background, and how you’d like to contribute.</p>
    <div className="academic-collaboration">{collaboration.map(topic => <a key={topic} className="panel academic-contact" href={collaborationLink(topic)}><Mail size={18} aria-hidden="true"/> {topic} <ArrowUpRight size={15} aria-hidden="true"/></a>)}</div>
  </section>;
}

export function AboutPage() {
  const cover = availableBookAsset(previousBook.cover, 'cover');
  const links = previousBook.links.flatMap(item => {
    const href = item.verified ? httpsUrl(item.url) : null;
    return href ? [{ name: item.name, href: href.href }] : [];
  });
  return <>
    <section className="academic-profile" aria-label="Researcher biography">
      <div className="academic-bio">
        <p>Parth Jitendra Angare is an undergraduate student in Artificial Intelligence and Machine Learning at Thakur College of Engineering and Technology, Mumbai. His AFPI research examines what makes computational participation defensible in digital forensics. He is interested in how an autonomous system can contribute to an investigation while preserving the trail an examiner needs to check its methods and findings.</p>
        <p>His interests span mathematical reasoning and explainable AI, with an emphasis on uncertainty, reproducibility, and scientific accountability. In AFPI, human–AI collaboration means placing explicit limits on what an automated system may do and preserving the examiner’s authority to challenge its output.</p>
        <h2>Research keywords</h2><ul className="academic-keywords">{researcher.keywords.map(keyword => <li key={keyword}>{keyword}</li>)}</ul>
      </div>
      <aside className="panel academic-affiliation">
        <div className="academic-monogram" aria-hidden="true">PA</div>
        <h2>{researcher.name}</h2><p>{researcher.title}</p>
        <dl><div><dt>Department</dt><dd>{researcher.department}</dd></div><div><dt>Institution</dt><dd>{researcher.institution}</dd></div><div><dt>Location</dt><dd>{researcher.location}</dd></div></dl>
        <a className="text-link" href={'mailto:' + researcher.email}>{researcher.email} <ArrowUpRight size={15}/></a>
        <CopyCitation value={researcherCitation}/>
      </aside>
    </section>
    <section className="academic-section" aria-labelledby="previous-book-title"><h2 id="previous-book-title">Previous publication</h2>
      <article className="panel academic-previous">
        {cover && <img src={cover} alt={'Cover of ' + previousBook.title} width="240" height="350" loading="lazy"/>}
        <div><h3>{previousBook.title}</h3>{previousBook.description && <p>{previousBook.description}</p>}
          {links.length ? <div className="button-row">{links.map(link => <a className="button secondary" key={link.href} href={link.href} target="_blank" rel="noopener noreferrer">{link.name} <ArrowUpRight size={15}/></a>)}</div> : <span className="academic-pending">Link Coming Soon</span>}
        </div>
      </article>
    </section>
    <AcademicLinks/><Collaboration/>
    <section className="academic-section" id="research-ethics"><h2>Research ethics</h2><p>Use authorized evidence within the examination’s scope, minimize irrelevant personal information, document limitations, and preserve the examiner’s authority to challenge or approve findings. AFPI is an independent research project. The academic affiliation identifies the researcher.</p></section>
    <section className="academic-section" id="privacy"><h2>Privacy policy</h2><p>The site stores your reading theme locally. The lab processes synthetic entries and stores its research sessions in your browser. The site does not include analytics or an account system. The hosting provider may maintain access logs. Your mail provider handles any email you choose to send.</p></section>
  </>;
}

