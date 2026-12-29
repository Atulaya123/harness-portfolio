import { writeFileSync } from 'node:fs';
import { answer } from '../src/lib/harness.mjs';

const questions = ['Has he used Kafka?', 'Does he know AWS?', 'Tell me about evals.'];
const runs = questions.map(question => ({ question, ...answer(question) }));
writeFileSync(new URL('../src/data/replays.json', import.meta.url), `${JSON.stringify(runs, null, 2)}\n`);
