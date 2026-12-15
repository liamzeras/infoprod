// Cria o espaço da agência a partir de modelo/.
// Uso: node instalar.mjs <pasta-destino> "<Nome da casa ou agência>" [--perfil=dono|agencia] [--exemplo]
// Nunca sobrescreve: se a pasta já tiver CLAUDE.md ou dados/frentes.json, para sem mexer.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const MODELO = path.join(AQUI, 'modelo');
const [destinoArg, nome, ...flags] = process.argv.slice(2);
const perfil = ((flags.find((f) => f.startsWith("--perfil=")) || "--perfil=dono").split("=")[1]);
if (!["dono", "agencia"].includes(perfil)) { console.error("Perfil deve ser dono ou agencia."); process.exit(2); }

if (!destinoArg || !nome) {
  console.error('Uso: node instalar.mjs <pasta-destino> "<Nome da casa ou agência>" [--perfil=dono|agencia] [--exemplo]');
  process.exit(2);
}
const destino = path.resolve(destinoArg);
for (const marca of ['CLAUDE.md', path.join('dados', 'frentes.json')]) {
  if (fs.existsSync(path.join(destino, marca))) {
    console.error(`PAROU: ${path.join(destino, marca)} já existe. Nada foi alterado.`);
    process.exit(1);
  }
}

const hoje = new Date();
const data = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}-${String(hoje.getDate()).padStart(2, '0')}`;
const TEXTO = new Set(['.md', '.json', '.csv', '.txt', '.sh', '.js', '.html', '']);
const trocar = (s) => s
  .replaceAll('{{AGENCIA}}', nome)
  .replaceAll('{{DATA}}', data)
  .replaceAll('{{PERFIL}}', perfil)
  .replaceAll('{{CONFIGURACAO}}', '_Ainda não preenchida: rode a entrevista do `/agencia-central:iniciar`._');

let copiados = 0;
function copiar(de, para) {
  fs.mkdirSync(para, { recursive: true });
  for (const it of fs.readdirSync(de, { withFileTypes: true })) {
    if (it.name.startsWith('exemplo') && de === MODELO) continue;
    const a = path.join(de, it.name), b = path.join(para, it.name);
    if (it.isDirectory()) { copiar(a, b); continue; }
    const ext = path.extname(it.name);
    if (TEXTO.has(ext) || it.name === '.gitignore' || it.name === '.gitkeep') {
      fs.writeFileSync(b, trocar(fs.readFileSync(a, 'utf8')));
    } else fs.copyFileSync(a, b);
    copiados++;
  }
}
copiar(MODELO, destino);

// Dados de exemplo (agência e clientes fictícios), só com --exemplo.
const pastaExemplo = path.join(MODELO, perfil === 'dono' ? 'exemplo-dono' : 'exemplo');
if (flags.includes('--exemplo') && fs.existsSync(pastaExemplo)) copiar(pastaExemplo, destino);

console.log(`Espaço criado em ${destino} (${copiados} arquivos, perfil ${perfil}).`);
console.log('Próximo: git init nessa pasta, abrir uma conversa nova nela (a Central) e seguir a entrevista.');
