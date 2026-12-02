import { readFile } from 'node:fs/promises';
import { $, argv } from 'zx';
import { consola } from 'consola';
import { rawCommitsToMarkdown } from './shared/commits.mjs';
import { addToChangelog } from './shared/changelog.mjs';

$.verbose = false;

const isDryRun = argv['dry-run'] ?? false;

const now = new Date();
const calver = now.toLocaleDateString('en-CA', { timeZone: 'Asia/Shanghai' }).split('-').map(Number).join('.');
const { version: currentVersion } = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
const { stdout: tags } = await $`git tag --list v${calver}*`;
const versions = [currentVersion, ...tags.trim().split('\n').map(tag => tag.slice(1))];
let lastRevision = 0;
for (const value of versions) {
  if (value === calver) {
    lastRevision = Math.max(lastRevision, 1);
  } else if (value.startsWith(calver + '-r.')) {
    const revision = value.slice((calver + '-r.').length);
    if (/^[1-9]\d*$/.test(revision)) lastRevision = Math.max(lastRevision, Number(revision));
  }
}
const version = lastRevision ? `${calver}-r.${lastRevision + 1}` : calver;

const { stdout: rawCommits } = await $`git log --pretty=oneline $(git describe --tags --abbrev=0)..HEAD`;

const markdown = rawCommitsToMarkdown({ rawCommits });

consola.info(`Changelog: \n\n${markdown}\n\n`);

if (isDryRun) {
  consola.info(`[dry-run] Proposed version: ${version}. No changes written.`);
  consola.info('Aborting');
  process.exit(0);
}

const shouldContinue = await consola.prompt(
  'This script will create a new version and tag, and update the changelog. Continue?',
  {
    type: 'confirm',
  },
);

if (!shouldContinue) {
  consola.info('Aborting');
  process.exit(0);
}

consola.info('Updating changelog');
await addToChangelog({ changelog: markdown, version });
consola.success('Changelog updated');

try {
  consola.info('Committing changelog changes');
  await $`git add CHANGELOG.md`;
  await $`git commit -m "docs(changelog): update changelog for ${version}"`;
  consola.success('Changelog changes committed');

  consola.info('Creating version and tag');
  await $`npm version ${version} -m "chore(version): release ${version}"`;
  consola.info('Npm version released with tag');
} catch (error) {
  consola.error(error);
  consola.info('Aborting');
  process.exit(1);
}
