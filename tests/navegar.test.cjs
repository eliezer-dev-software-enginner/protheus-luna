const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync, existsSync } = require('node:fs');
const vm = require('node:vm');
const raiz = `${__dirname}/..`;
const ler = nome => readFileSync(`${raiz}/${nome}`, 'utf8');

const contexto = vm.createContext({ window: { addEventListener() {} }, document: {} });
vm.runInContext(ler('navegar.js'), contexto);
const { buscar } = contexto.__lunaNavegar;
const itens = [
  { titulo: 'Cond. Pagto', nome: 'cCondicao', local: 'Duplicatas' },
  { titulo: 'Vlr.Unitario', nome: '', local: '' },
  { titulo: 'Aliq ICMS So', nome: '', local: '' },
  { titulo: 'Aliq. ICMS', nome: '', local: '' },
  { titulo: 'Emissão', nome: 'aNFEletr[03]', local: 'Nota Fiscal Eletrônica' },
  { titulo: 'Codigo', nome: 'A1_COD', local: 'Cadastrais' }
];
const titulos = consulta => [...buscar(itens, consulta)].map(item => item.titulo);

test('acha titulos abreviados e ignora ligacoes', () => {
  assert.deepEqual(titulos('condição de pagamento'), ['Cond. Pagto']);
  assert.deepEqual(titulos('valor unitário'), ['Vlr.Unitario']);
});
test('titulo exato vem primeiro', () => assert.equal(titulos('aliquota icms')[0], 'Aliq. ICMS'));
test('ignora acentos e aceita nome tecnico e aba', () => {
  assert.deepEqual(titulos('emissao'), ['Emissão']);
  assert.deepEqual(titulos('a1_cod'), ['Codigo']);
  assert.deepEqual(titulos('emissao eletronica'), ['Emissão']);
});
test('todos os termos precisam bater; vazio lista tudo na ordem', () => {
  assert.deepEqual(titulos('icms banana'), []);
  assert.deepEqual(titulos(''), itens.map(item => item.titulo));
});

async function clicar(sendMessage) {
  const injetados = [];
  let clique, fechou = false;
  const botao = { addEventListener: (_, acao) => { clique = acao; } };
  const status = {};
  vm.runInNewContext(ler('ir-para-campo.js'), {
    document: { querySelector: seletor => seletor === '#btnIrParaCampo' ? botao : status },
    window: { close() { fechou = true; } },
    chrome: { tabs: { query: async () => [{ id: 7 }], sendMessage: async () => sendMessage(injetados) },
      scripting: { executeScript: async opcoes => { injetados.push(...opcoes.files); } } }
  });
  await clique();
  return { injetados, fechou, status };
}
test('botao usa o script carregado ou o injeta quando falta', async () => {
  assert.deepEqual((await clicar(() => {})).injetados, []);
  const novo = await clicar(injetados => { if (!injetados.length) throw Error('sem receptor'); });
  assert.deepEqual([novo.injetados, novo.fechou], [['navegar.js'], true]);
  const falha = await clicar(() => { throw Error('sem receptor'); });
  assert.equal(falha.fechou, false);
  assert.match(falha.status.textContent, /Não foi possível/);
});
test('manifest aponta para arquivos existentes e nao amplia o preenchimento', () => {
  const { content_scripts: scripts } = JSON.parse(ler('manifest.json'));
  for (const script of scripts) script.js.forEach(arquivo => assert.ok(existsSync(`${raiz}/${arquivo}`)));
  assert.equal(scripts.find(script => script.js.includes('content.js')).matches.length, 1);
});
