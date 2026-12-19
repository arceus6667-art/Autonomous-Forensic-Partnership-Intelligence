export const layers = [
  { title: 'Authorized scope', tag: 'SCOPE', text: 'Define which evidence and operations the examiner has authorized. An unknown or failed prerequisite puts the operation on hold.' },
  { title: 'Evidence preservation', tag: 'PRESERVE', text: 'Record a reference digest, acquisition context, and custody history. Give derived objects their own digests and links to their sources.' },
  { title: 'AI examination', tag: 'EXAMINE', text: 'Work from authorized copies or derived representations. Candidate claims identify the observation, source evidence, and method.' },
  { title: 'Independent verification', tag: 'VERIFY', text: 'Reproduce observations with a separate method or qualified examiner. Retain discrepancies and unresolved findings.' },
  { title: 'Policy and human oversight', tag: 'REFER', text: 'Apply mandatory controls before considering risk and uncertainty. Refer consequential or uncertain decisions to a human examiner.' },
  { title: 'Evidence-linked reporting', tag: 'REPORT', text: 'Trace each material claim to its source and verification result. Document limitations and obtain examiner approval.' },
];
export const foundations = [
  { title: 'Evidence integrity', text: 'Compare evidence bytes with a protected reference digest.' },
  { title: 'Cryptographic provenance', text: 'Link custody and examination events for later scrutiny.' },
  { title: 'Bayesian reasoning', text: 'Compare explicitly defined hypotheses using evidence and justified assumptions.' },
  { title: 'Uncertainty quantification', text: 'Measure dispersion and evaluate calibration on held-out data.' },
  { title: 'Independent verification', text: 'Reproduce observations through a genuinely independent method.' },
  { title: 'Adaptive human oversight', text: 'Adjust delegation as verification, uncertainty, and risk change.' },
];
export const story = [
  { title: 'A bounded intelligence core', text: 'An examiner defines the authorized scope before an operation can begin.' },
  { title: 'Three coordinated functions', text: 'Preservation, AI examination, and independent verification each have a distinct responsibility.' },
  { title: 'Evidence with a traceable history', text: 'Reference digests and linked records connect observations to the evidence that supports them.' },
  { title: 'Explicit decision rules', text: 'Mandatory gates, risk, and calibrated uncertainty determine which actions are permitted.' },
  { title: 'Human oversight activates', text: 'High risk or unknown uncertainty routes the finding to an examiner for review.' },
  { title: 'An evidence-linked report', text: 'Verified observations, unresolved limitations, and examiner decisions converge in the report.' },
];

export const nav = [
  ['Home', '/'], ['Research', '/research'], ['Architecture', '/architecture'], ['Mathematics', '/mathematics'],
  ['AFPI Lab', '/lab'], ['Applications', '/applications'], ['Publications', '/publications'], ['Book', '/book'], ['About', '/about'],
];
