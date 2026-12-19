import { httpsUrl } from './https-url.ts';
export { httpsUrl };
export { launchDate, launchNumbers } from './launch-time.ts';

export type Platform = { id: string; name: string; icon: string; url: string; description: string; availability: 'available' | 'coming-soon'; hosts: readonly string[] };

export const researcher = {
  name: 'Parth Jitendra Angare',
  title: 'Undergraduate Student and AFPI Researcher',
  department: 'Artificial Intelligence and Machine Learning',
  institution: 'Thakur College of Engineering and Technology',
  location: 'Mumbai, India',
  email: 'arceus6667@gmail.com',
  keywords: ['Artificial Intelligence', 'Digital Forensics', 'Autonomous Computational Systems', 'Mathematical Reasoning', 'Explainable AI', 'Scientific Accountability', 'Human–AI Collaboration'],
};

export const site = {
  brand: 'AFPI',
  name: 'Autonomous Forensic Partnership Intelligence',
  tagline: 'Beyond Assistance. Towards Accountable Intelligence.',
  description: 'AFPI Research explores accountable AI, independent verification, and synthetic experiments for digital forensic automation.',
  domain: '',
  keywords: ['Autonomous Forensic Partnership Intelligence', 'AFPI Research', 'Parth Jitendra Angare', 'Forensic Artificial Intelligence', 'Digital Forensic Automation', 'Accountable AI', 'Verifiable Forensic Intelligence'],
};

export const manuscript = {
  title: 'Beyond Assistance: Autonomous Forensic Partnership Intelligence (AFPI) — A Mathematical and Governance-Centric Framework for Verifiable Digital Forensic Investigations',
  status: 'Research Manuscript',
  pdfPath: '/research/AFPI_Research_Paper_Parth_Angare.pdf',
};

export const previousBook = {
  title: 'From Turing to Terminality', description: '', cover: '',
  links: [] as { name: string; url: string; verified: boolean }[],
};

export const platforms: readonly Platform[] = [
  { id: 'github', name: 'GitHub', icon: '/brands/github.svg', url: 'https://github.com/arceus6667-art/Autonomous-Forensic-Partnership-Intelligence', description: 'AFPI project repository and research documentation.', availability: 'available', hosts: ['github.com'] },
  { id: 'zenodo', name: 'Zenodo', icon: '/brands/zenodo.svg', url: '', description: 'Archived research records and persistent identifiers.', availability: 'coming-soon', hosts: ['zenodo.org', 'doi.org'] },
  { id: 'arxiv', name: 'arXiv', icon: '/brands/arxiv.svg', url: '', description: 'Preprint records, when available.', availability: 'coming-soon', hosts: ['arxiv.org'] },
  { id: 'orcid', name: 'ORCID', icon: '/brands/orcid.svg', url: '', description: 'Persistent researcher identifier.', availability: 'coming-soon', hosts: ['orcid.org'] },
  { id: 'researchgate', name: 'ResearchGate', icon: '/brands/researchgate.svg', url: '', description: 'Research profile and publication activity.', availability: 'coming-soon', hosts: ['researchgate.net'] },
  { id: 'googlescholar', name: 'Google Scholar', icon: '/brands/googlescholar.svg', url: '', description: 'Author profile and indexed academic work.', availability: 'coming-soon', hosts: ['scholar.google.com', 'scholar.google.co.in'] },
  { id: 'linkedin', name: 'LinkedIn', icon: '/brands/linkedin.svg', url: '', description: 'Professional profile and research announcements.', availability: 'coming-soon', hosts: ['linkedin.com'] },
];

export type BookResource = { url: string; kind: 'pdf' | 'external'; verified: boolean };
export const book = {
  title: 'Beyond Assistance',
  subtitle: 'The Mathematics of Trust and the Rise of Autonomous Forensic Intelligence',
  author: researcher.name,
  releaseAt: '2027-01-01T00:00:00+05:30',
  timeZone: 'Asia/Kolkata',
  description: 'How can a forensic examiner trust an operation carried out by a computational partner? This book develops the mathematical and procedural ideas behind AFPI, from evidence integrity and provenance to uncertainty, independent verification, and the points at which human judgment must take over.',
  cover: { front: '', back: '' },
  preview: { url: '', kind: 'pdf', verified: false } as BookResource,
  release: { url: '', kind: 'pdf', verified: false } as BookResource,
  chapters: [
    'The Evolution of Artificial Intelligence',
    'The Scientific Foundations of Digital Forensics',
    'From Computational Assistance to AI Partnership',
    'The Architecture of AFPI',
    'The Mathematics of Evidence Integrity',
    'Cryptographic Provenance and Accountability',
    'Probability and Uncertainty in Forensic Intelligence',
    'Independent Computational Verification',
    'Adaptive Autonomy and Human Oversight',
    'Building an Experimental AFPI Prototype',
    'Potential Applications in Digital Evidence Management',
    'Scientific Validation and Reproducibility',
    'Legal and Ethical Boundaries',
    'Limitations and Future Directions',
  ],
};

export function publicationPlatformLink(platform: Platform) {
  if (platform.availability !== 'available') return null;
  const url = httpsUrl(platform.url);
  if (!url || !platform.hosts.includes(url.hostname.replace(/^www\./, ''))) return null;
  if (platform.id === 'googlescholar' && (url.pathname !== '/citations' || !url.searchParams.get('user'))) return null;
  if (url.pathname === '/') return null;
  if (platform.id === 'zenodo' && url.hostname === 'doi.org' && !/^\/10\.5281\/zenodo\.\d+$/.test(url.pathname)) return null;
  return url.href;
}

export function bookAsset(path: string, type: 'cover' | 'pdf') {
  if (!/^\/books\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.[a-zA-Z0-9]+$/.test(path)) return null;
  return (type === 'pdf' ? /\.pdf$/i : /\.(?:webp|png|jpe?g|avif)$/i).test(path) ? path : null;
}

export const collaboration = ['Academic collaboration', 'Mathematical review', 'Prototype testing', 'Forensic science consultation', 'Research reproducibility', 'Book-related inquiries'] as const;

export function collaborationLink(topic: typeof collaboration[number]) {
  const subject = 'AFPI — ' + topic;
  const body = 'Hello Parth,\n\nI would like to discuss ' + topic.toLowerCase() + ' in connection with AFPI.\n\nMy interest and relevant background:\n\nBest,\n';
  return 'mailto:' + researcher.email + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
}

export const researcherCitation = 'Angare, P. J. (n.d.). AFPI researcher profile. Autonomous Forensic Partnership Intelligence Research Initiative.';

export const ecosystem = [
  { name: 'AFPI Research', status: 'Research Manuscript', route: '/research', description: 'The proposed framework, research questions, and governance assumptions.' },
  { name: 'AFPI Core', status: 'Experimental Implementation', route: '/architecture', description: 'The computational architecture for integrity, provenance, verification, and autonomy decisions.' },
  { name: 'AFPI Lab', status: 'Experimental Prototype', route: '/lab', description: 'An interactive laboratory that runs synthetic cases and records workflow decisions.' },
  { name: 'AFPI Math', status: 'Interactive Documentation', route: '/mathematics', description: 'Mathematical definitions and calculators for integrity, uncertainty, and reliability.' },
  { name: 'AFPI Bench', status: 'Synthetic Benchmark', route: '/lab#experiments', description: 'Seeded comparison and ablation experiments with raw measurements and repeat instructions.' },
  { name: 'AFPI Book', status: 'Forthcoming Book', route: '/book', description: 'A book in development on the mathematics and governance of autonomous forensic intelligence.' },
] as const;

