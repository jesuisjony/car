function printUsage(): void {
  console.log('Use one of the explicit dev commands:');
  console.log('');
  console.log('  bun dev:app');
  console.log('  bun dev:api');
  console.log('  bun dev:web');
  console.log('  bun dev:all');
}

if (process.argv.length <= 2 || process.argv.includes('--help') || process.argv.includes('-h')) {
  printUsage();
  process.exit(1);
}

console.error('Use bun dev:app, bun dev:api, bun dev:web, or bun dev:all.');
process.exit(1);
