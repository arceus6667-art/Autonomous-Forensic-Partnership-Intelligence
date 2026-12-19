import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { initialConfig } from '../lib/afpi-lab/model.ts';
import { runStudy, studyCsv } from '../lib/afpi-lab/study.ts';

const [input, target = 'outputs'] = process.argv.slice(2);
const provided = input ? JSON.parse(await readFile(input, 'utf8')) : null;
const options = input ? provided.options ?? provided : {
  dataset: { ...initialConfig, count: 25 }, sizes: [25, 100, 250], repetitions: 3,
  method: 'all-rules', verification: 'all-supported',
};
const study = await runStudy(options);
const reproducibility = {
  ...study,
  executionRuntime: { node: process.version, platform: process.platform, architecture: process.arch },
  reproduce: 'Run node scripts/afpi-study.mjs AFPI_Phase_4_Reproducibility.json fresh-output-directory from the AFPI source folder. Compare dataset hashes and deterministic counts before interpreting timing.',
  limitations: [...study.limitations, 'This exported sample ran in Node.js. Its timing does not measure browser UI or browser storage performance.'],
};
const directory = resolve(target);
await mkdir(directory, { recursive: true });
await writeFile(resolve(directory, 'AFPI_Phase_4_Reproducibility.json'), JSON.stringify(reproducibility, null, 2), { flag: 'wx' });
await writeFile(resolve(directory, 'AFPI_Phase_4_Measurements.csv'), studyCsv(study), { flag: 'wx' });
console.log(study.measurements.length + ' timed synthetic runs, ' + study.datasets.length + ' dataset sizes, and ' + study.options.repetitions + ' repetitions per configuration and size.');

