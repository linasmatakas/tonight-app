import { buildDbLineagePayload } from './dbLineageExtractor';

function main(): void {
  const payload = buildDbLineagePayload(process.cwd());
  process.stdout.write(JSON.stringify(payload));
}

main();
