import { manuscript, researcher } from './publication-profile';

export const paperPath = manuscript.pdfPath;
export const paperFilename = paperPath.split('/').at(-1)!;
export const manuscriptTitle = manuscript.title;
export const manuscriptStatus = manuscript.status;
const family = researcher.name.split(' ').at(-1)!;
const initial = researcher.name.split(' ').slice(0, -1).map(part => part[0] + '.').join(' ');
export const citation = family + ', ' + initial + ' (2026). ' + manuscriptTitle + '. Research manuscript.';
export const bibtex = [
  '@unpublished{angare_afpi,',
  '  author = {' + researcher.name + '},',
  '  title = {{' + manuscriptTitle + '}},',
  '  year = {2026},',
  '  note = {Research manuscript. Peer review unverified}',
  '}',
].join('\n');

export const manuscriptAbstract = "Digital forensic investigations face a growing tension between the volume of electronic evidence and the need to preserve its integrity, explain its significance and document the procedures through which findings are obtained. Artificial intelligence (AI) can reduce the effort associated with these tasks, but the ability to automate an examination does not establish that its results are trustworthy. This paper proposes Autonomous Forensic Partnership Intelligence (AFPI), a human-governed framework in which computational agents undertake authorized forensic operations while their findings remain subject to independent verification. The framework combines cryptographic preservation, provenance records, calibrated uncertainty, bounded autonomy and evidence-linked reporting. A proposed Forensic Reliability Index (FRI) summarizes operational quality indicators, while a separate constrained decision function determines whether an operation may proceed, requires verification or must be referred to a human examiner. A comparative evaluation protocol is specified for conventional, AI-assisted and AFPI-based workflows using documented digital forensic datasets. The paper distinguishes scientific reliability from legal admissibility and considers the Indian electronic evidence context. Its contribution is a testable synthesis of existing methods rather than a claim to have invented autonomous forensic agents. No prototype or empirical performance results are reported; the proposed constructs require independent validation before operational use.";

export const references = [
  { n: 1, title: 'Digital forensics research: The next 10 years', authors: 'Simson L. Garfinkel', year: '2010', venue: 'Digital Investigation', doi: '10.1016/j.diin.2010.05.009' },
  { n: 2, title: 'Automation for digital forensics: Towards a definition for the community', authors: 'Gaëtan Michelet, Frank Breitinger, Graeme Horsman', year: '2023', venue: 'Forensic Science International', doi: '10.1016/j.forsciint.2023.111769' },
  { n: 3, title: 'Exploring the potential of large language models for improving digital forensic investigation efficiency', authors: 'Akila Wickramasekara, Frank Breitinger, Mark Scanlon', year: '2025', venue: 'Forensic Science International: Digital Investigation', doi: '10.1016/j.fsidi.2024.301859' },
  { n: 4, title: 'Digital Forensics AI: Evaluating, Standardizing and Optimizing Digital Evidence Mining Techniques', authors: 'Abiodun A. Solanke, Maria Angela Biasiotti', year: '2022', venue: 'KI – Künstliche Intelligenz', doi: '10.1007/s13218-022-00763-9' },
  { n: 5, title: 'Explainable digital forensics AI: Towards mitigating distrust in AI-based digital forensics analysis using interpretable models', authors: 'Abiodun A. Solanke', year: '2022', venue: 'Forensic Science International: Digital Investigation', doi: '10.1016/j.fsidi.2022.301403' },
  { n: 6, title: 'A Framework for Integrated Digital Forensic Investigation Employing AutoGen AI Agents', authors: 'Akila Wickramasekara, Mark Scanlon', year: '2024', venue: '12th International Symposium on Digital Forensics and Security', doi: '10.1109/ISDFS60797.2024.10527235' },
  { n: 7, title: 'AutoDFBench 1.0: A benchmarking framework for digital forensic tool testing and generated code evaluation', authors: 'Akila Wickramasekara, Tharusha Mihiranga, Aruna Withanage, Buddhima Weerasinghe, Frank Breitinger, John Sheppard, Mark Scanlon', year: '2026', venue: 'Forensic Science International: Digital Investigation', doi: '10.1016/j.fsidi.2026.302055', note: 'Author list follows the publisher and corrects the manuscript bibliography.' },
  { n: 8, title: 'A Jurisdiction-Aware Multi-Agent System for Legally Compliant Digital Incident Investigation', authors: 'Owais Ahsan Ali, Niyat Habtom Seghid, Azka Wani, Farkhund Iqbal', year: '2026', venue: 'Frontiers in Communications and Networks', doi: '10.3389/frcmn.2026.1992661', note: 'Publisher abstract verified. Verify version-of-record details before citing.' },
  { n: 9, title: 'Digital Evidence Preservation: Considerations for Evidence Handlers', authors: 'Barbara Guttman, Douglas R. White, Tracy Walraven', year: '2022', venue: 'NIST IR 8387', doi: '10.6028/NIST.IR.8387' },
  { n: 10, title: 'On Calibration of Modern Neural Networks', authors: 'Chuan Guo, Geoff Pleiss, Yu Sun, Kilian Q. Weinberger', year: '2017', venue: 'Proceedings of the 34th International Conference on Machine Learning (PMLR)', url: 'https://proceedings.mlr.press/v70/guo17a.html' },
  { n: 11, title: 'Computer Forensic Reference Data Sets (CFReDS)', authors: 'National Institute of Standards and Technology', year: 'Undated portal', venue: 'NIST', url: 'https://cfreds.nist.gov/' },
  { n: 12, title: 'The Bharatiya Sakshya Adhiniyam, 2023', authors: 'Government of India', year: '2023', venue: 'India Code · Act No. 47 of 2023', url: 'https://www.indiacode.nic.in/handle/123456789/20063' },
] satisfies { n: number; title: string; authors: string; year: string; venue: string; doi?: string; url?: string; note?: string }[];

