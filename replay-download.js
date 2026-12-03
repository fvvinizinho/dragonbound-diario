// Exporta os dados estruturados publicados na página de replay.
// Não gera vídeo: o DragonBound publica uma sequência de turnos, não um MP4.
function extrairJsonBalanceado(texto, inicio, abertura, fechamento) {
  const start = texto.indexOf(abertura, inicio);
  if (start < 0) return null;
  let nivel = 0, string = false, escape = false;
  for (let i = start; i < texto.length; i++) {
    const c = texto[i];
    if (string) {
      if (escape) escape = false;
      else if (c === '\\') escape = true;
      else if (c === '"') string = false;
      continue;
    }
    if (c === '"') string = true;
    else if (c === abertura) nivel++;
    else if (c === fechamento && --nivel === 0) return texto.slice(start, i + 1);
  }
  return null;
}

function nomeSeguro(valor) {
  return String(valor || 'dragonbound-replay')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '-').replace(/^-+|-+$/g, '')
    .slice(0, 60) || 'dragonbound-replay';
}

export async function baixarDadosReplay(url, titulo = '') {
  let resposta;
  try {
    resposta = await fetch(url, { method: 'GET', mode: 'cors', credentials: 'omit' });
  } catch (erro) {
    const e = new Error('O navegador bloqueou a leitura direta do replay (CORS). Não foi possível baixar os dados por este caminho.');
    e.cause = erro;
    throw e;
  }
  if (!resposta.ok) throw new Error('DragonBound respondeu com HTTP ' + resposta.status + '.');
  const html = await resposta.text();
  const marcador = html.indexOf('"create_date"');
  if (marcador < 0) throw new Error('A página abriu, mas os dados estruturados do replay não foram encontrados.');
  const inicioMeta = html.lastIndexOf('{', marcador);
  const metaTexto = extrairJsonBalanceado(html, inicioMeta, '{', '}');
  if (!metaTexto) throw new Error('Não foi possível interpretar os metadados do replay.');
  const inicioDados = html.indexOf('[[', inicioMeta + metaTexto.length);
  const dadosTexto = inicioDados >= 0 ? extrairJsonBalanceado(html, inicioDados, '[', ']') : null;
  if (!dadosTexto) throw new Error('Os dados dos turnos não foram encontrados na página.');
  let metadata, replay;
  try { metadata = JSON.parse(metaTexto); replay = JSON.parse(dadosTexto); }
  catch { throw new Error('O formato de dados deste replay não pôde ser interpretado.'); }
  const arquivo = {
    formato: 'dragonbound-replay-data',
    versao: 1,
    origem: url,
    titulo: titulo || '',
    baixadoEm: new Date().toISOString(),
    metadata,
    replay
  };
  const blob = new Blob([JSON.stringify(arquivo, null, 2)], { type: 'application/json;charset=utf-8' });
  const objectUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = objectUrl;
  a.download = nomeSeguro(titulo || 'dragonbound-' + url.split('/').pop()) + '.json';
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(objectUrl), 30000);
  return arquivo;
}
