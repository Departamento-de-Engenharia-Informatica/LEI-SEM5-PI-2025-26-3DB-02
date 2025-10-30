const semver = require('semver');
const required = '20.18.0';
const current = process.versions.node;

if (!semver.satisfies(current, required)) {
  console.error(`❌ Node ${required} é obrigatório. Estás com ${current}.`);
  console.error('→ Corre: nvm install && nvm use (na pasta do projeto)');
  process.exit(1);
}
console.log(`✅ Node ${current} OK`);
