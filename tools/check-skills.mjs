// Checks that every skill in skills/ can be installed on its own: a SKILL.md with valid frontmatter, its own LICENSE,
// a plugin entry in the marketplace, and shared files that are still identical. Run from the repo root (npm run lint).
import fs from 'node:fs';

// files that live in more than one skill, so that each skill works alone: every copy must stay identical
const SHARED = [['skills/explainer-studio/scripts/voiceover.py', 'skills/voiceover/scripts/voiceover.py']];

const read = (p) => fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const errors = [];
const skills = fs.readdirSync('skills', {withFileTypes: true}).filter((d) => d.isDirectory()).map((d) => d.name);
const market = JSON.parse(read('.claude-plugin/marketplace.json'));
const license = read('LICENSE');

for (const name of skills) {
  const dir = `skills/${name}`;
  if (!fs.existsSync(`${dir}/SKILL.md`)) {
    errors.push(`${dir}: no SKILL.md`);
    continue;
  }
  const fm = read(`${dir}/SKILL.md`).match(/^---\n([\s\S]*?)\n---\n/);
  if (!fm) {
    errors.push(`${dir}/SKILL.md: no frontmatter`);
    continue;
  }
  const field = (k) => (fm[1].match(new RegExp(`^${k}:[ \\t]*(.*)$`, 'm')) || [])[1]?.trim() ?? '';
  if (!/^[a-z0-9-]{1,64}$/.test(name)) errors.push(`${dir}: a skill name is lowercase letters, digits and hyphens, at most 64`);
  if (field('name') !== name) errors.push(`${dir}/SKILL.md: name is "${field('name')}", should be "${name}"`);
  if (!field('description')) errors.push(`${dir}/SKILL.md: no description`);
  if (field('description').length > 1024) errors.push(`${dir}/SKILL.md: the description has ${field('description').length} characters; the limit is 1024`);
  if (field('license') !== 'MIT') errors.push(`${dir}/SKILL.md: license should be MIT`);
  if (!fs.existsSync(`${dir}/LICENSE`) || read(`${dir}/LICENSE`) !== license) errors.push(`${dir}/LICENSE: missing, or different from the repo's LICENSE`);
  const entry = market.plugins.find((p) => p.name === name);
  if (!entry) errors.push(`.claude-plugin/marketplace.json: no plugin entry for ${name}`);
  else if (entry.source !== `./${dir}`) errors.push(`.claude-plugin/marketplace.json: ${name}'s source should be ./${dir}`);
}
for (const p of market.plugins) if (!skills.includes(p.name)) errors.push(`.claude-plugin/marketplace.json: ${p.name} has no folder in skills/`);
for (const [first, ...copies] of SHARED) for (const copy of copies) if (read(copy) !== read(first)) errors.push(`${copy} differs from ${first}: change both copies together`);

if (errors.length) {
  console.error(errors.map((e) => `check-skills: ${e}`).join('\n'));
  process.exit(1);
}
console.log(`check-skills: ${skills.length} skills OK (${skills.join(', ')})`);
