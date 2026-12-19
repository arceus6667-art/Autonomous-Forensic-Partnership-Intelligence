import type { ReactNode } from 'react';
import { Equation, TextLink } from './reading';
import { BayesianCalculator, DecisionCalculator, EntropyCalculator, IntegrityCalculator, ProvenanceCalculator, ReliabilityCalculator } from './science-controls';

const entries = [
  { id: 'integrity', title: 'Evidence integrity', formula: String.raw`H_0=\operatorname{SHA256}(E_0),\qquad I(E)=\mathbf 1\{\operatorname{SHA256}(E)=H_0\}`,
    variables: 'E₀ is the reference byte sequence, E the current sequence, H₀ the recorded SHA-256 digest, and I the binary consistency result.',
    purpose: 'Check whether the received bytes match a preserved reference.',
    assumptions: 'Use the same algorithm and byte encoding. Keep the original digest protected and independently retrievable.',
    example: 'Identical synthetic inputs produce identical digests and I(E) = 1. Edit a single character to test I(E) = 0.',
    limitations: 'A match establishes byte-level consistency against the reference. Authenticity, evidential truth, provenance, and admissibility need separate support.',
    calculator: <IntegrityCalculator/> },
  { id: 'provenance', title: 'Cryptographic provenance', formula: String.raw`C_i=H(\operatorname{enc}(C_{i-1},M_i,h_i)),\qquad \sigma_i=\operatorname{Sign}_{sk}(C_i)`,
    variables: 'Cᵢ is the current link, Cᵢ₋₁ the previous link, Mᵢ the metadata, hᵢ the evidence digest, and σᵢ an optional signature in the manuscript model.',
    purpose: 'Make modifications visible when records are checked against a trusted baseline.',
    assumptions: 'Use canonical, unambiguous encoding. The demonstration uses a fixed-order JSON tuple encoded as UTF-8 and an all-zero starting digest. Production verification depends on protected checkpoints and key management.',
    example: 'Changing record 2 alters its digest and propagates into record 3 because record 3 includes record 2’s digest.',
    limitations: 'The demonstration compares against a synthetic baseline. A party that controls the entire chain can recompute every link, so independent checkpoints and source verification remain necessary.',
    calculator: <ProvenanceCalculator/> },
  { id: 'bayesian', title: 'Bayesian reasoning', formula: String.raw`P(H\mid E)=\frac{P(E\mid H)P(H)}{P(E)},\quad P(E)=P(E\mid H)P(H)+P(E\mid\neg H)P(\neg H)`,
    variables: 'H is one possible source hypothesis, E an observed signal, P(H) the prior, and P(E|H) the likelihood under that hypothesis.',
    purpose: 'Update the probability of an explicitly defined synthetic hypothesis after observing a signal.',
    assumptions: 'The two hypotheses are mutually exclusive and exhaustive. P(E) must be positive and probability inputs require justification.',
    example: 'A prior of 0.50 and signal likelihoods of 0.80 and 0.20 yield a posterior of 0.80 for the first source.',
    limitations: 'The result depends on the assigned prior, conditional models, and scope. This exercise uses synthetic sources and makes no judgment about individuals.',
    calculator: <BayesianCalculator/> },
  { id: 'uncertainty', title: 'Predictive uncertainty', formula: String.raw`U(P)=-\frac{\sum_{i=1}^{m}p_i\ln p_i}{\ln m},\qquad BS=\frac{1}{N}\sum_{k=1}^{N}(q_k-y_k)^2`,
    variables: 'pᵢ are normalized class probabilities and m is the number of classes. For the related Brier score, qₖ is a predicted probability, yₖ the known binary label, and N the number of predictions.',
    purpose: 'Entropy measures dispersion in a predictive distribution. The Brier score evaluates probability predictions against known outcomes.',
    assumptions: 'The probabilities sum to one, m > 1, and 0 ln 0 is treated as zero. Calibration should be assessed on separate labeled data.',
    example: 'Three equal probabilities yield entropy 1. A probability of 1 on a single class yields entropy 0. For one binary prediction q = 0.8 with outcome y = 1, the Brier score is 0.04.',
    limitations: 'Predictive confidence and correctness are different properties. Entropy alone cannot assess calibration, and a low-dispersion prediction can be wrong.',
    calculator: <EntropyCalculator/> },
  { id: 'fri', title: 'Forensic Reliability Index', formula: String.raw`S=\sum_{i=1}^{5}w_i z_i,\quad w_i\geq 0,\quad \sum_i w_i=1,\qquad G=I A M,\quad \mathrm{FRI}=100\,G\,S`,
    variables: 'zᵢ are quality component scores from zero to one and wᵢ are their normalized weights. I, A, and M denote the mandatory integrity, authorization, and procedural gates.',
    purpose: 'Summarize hypothetical operational quality while making mandatory controls explicit.',
    assumptions: 'All components use disclosed scoring rules. The default equal weights are illustrative and experimentally unvalidated.',
    example: 'With the five initial scores and all gates cleared, the calculation is 100 × (0.95 + 0.85 + 0.80 + 0.75 + 0.90) / 5 = 85. An unchecked mandatory gate sets FRI to zero whenever the quality score is defined.',
    limitations: 'An index can conceal a weak component. The demonstrations expose each contribution and failed gate. FRI does not quantify guilt, admissibility, or factual truth.',
    calculator: <ReliabilityCalculator/> },
  { id: 'decision', title: 'Adaptive autonomy function', formula: String.raw`a^*(s)=\underset{a\in\mathcal A_{\mathrm{allowed}}(s)}{\arg\min}\;\mathbb E[L(a,s)]`,
    variables: 's is the synthetic operation state, a a candidate action, the allowed set is defined by mandatory prerequisites, and L represents expected loss.',
    purpose: 'Choose among Execute, Verify, Escalate, and Stop after applying the control and review constraints.',
    assumptions: 'This illustration defines separate risk and uncertainty thresholds of 0.45 and 0.35 and uses hypothetical loss values. These settings are experimentally unvalidated. Execute applies only to an already approved routine operation.',
    example: 'An authorization failure forces Stop regardless of the expected loss. With mandatory gates satisfied, above-threshold risk makes escalation eligible and removes Execute from the set.',
    limitations: 'The model requires externally justified loss assumptions and calibrated estimates. Actual exception handling and final report approval remain the examiner’s responsibility.',
    calculator: <DecisionCalculator/> },
];

export function MathematicsExplorer() {
  return <div className="research-layout maths-layout">
    <aside className="research-sidebar"><nav aria-label="Mathematics modules"><strong>Modules</strong><ol>{entries.map((entry, index) => <li key={entry.id}><a href={'#' + entry.id}>{String.fromCharCode(65 + index)}. {entry.title}</a></li>)}</ol></nav></aside>
    <div className="reading research-sections"><p className="notice">All calculator inputs, weights, thresholds, and charts are illustrative. No experimental findings are presented.</p>
      {entries.map((entry, index) => <MathSection key={entry.id} id={entry.id} label={String.fromCharCode(65 + index)} title={entry.title} formula={entry.formula} variables={entry.variables} purpose={entry.purpose} assumptions={entry.assumptions} example={entry.example} limitations={entry.limitations}>{entry.calculator}</MathSection>)}
      <TextLink href="/lab">Open the original AFPI Lab</TextLink>
    </div>
  </div>;
}

function MathSection({ id, label, title, formula, variables, purpose, assumptions, example, limitations, children }: {
  id: string; label: string; title: string; formula: string; variables: string; purpose: string; assumptions: string; example: string; limitations: string; children: ReactNode;
}) {
  return <section className="doc-block math-module" id={id}><div className="eyebrow">MODULE {label}</div><h2>{title}</h2>
    <Equation expression={formula}/>
    <dl className="module-details">
      {[['Variables', variables], ['Scientific purpose', purpose], ['Assumptions', assumptions], ['Worked example', example], ['Limitations', limitations]].map(([term, text]) => <div key={term}><dt>{term}</dt><dd>{text}</dd></div>)}
    </dl>{children}
  </section>;
}
