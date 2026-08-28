export interface LintIssue {
  id: string;
  severity: 'error' | 'warning' | 'info';
  code: string;
  category: 'Sintaxe' | 'Totais' | 'Cadastral' | 'Itens' | 'Chave de Acesso' | 'Caracteres Proibidos';
  message: string;
  location: string;
  solution: string;
}

export interface LintReport {
  isValidXml: boolean;
  docType: 'nfe' | 'cte' | 'nfce' | 'desconhecido';
  accessKey: string;
  docNumber: string;
  emitName: string;
  destName: string;
  totalItems: number;
  totalErrors: number;
  totalWarnings: number;
  totalInfos: number;
  status: 'passed' | 'warning' | 'failed';
  issues: LintIssue[];
}

function getTag(parent: Element | Document | null | undefined, tag: string): string {
  if (!parent || typeof parent.getElementsByTagName !== 'function') return '';
  const el = parent.getElementsByTagName(tag)[0];
  return el ? (el.textContent || '').trim() : '';
}

function parseNum(value: string): number {
  return Number.parseFloat(value) || 0;
}

function validateCpfCnpj(val: string): boolean {
  const clean = val.replace(/\D/g, '');
  if (clean.length === 14) {
    if (/^(\d)\1+$/.test(clean)) return false;
    let tamanho = clean.length - 2;
    let numeros = clean.substring(0, tamanho);
    const digitos = clean.substring(tamanho);
    let soma = 0;
    let pos = tamanho - 7;
    for (let i = tamanho; i >= 1; i--) {
      soma += parseInt(numeros.charAt(tamanho - i), 10) * pos--;
      if (pos < 2) pos = 9;
    }
    let resultado = soma % 11 < 2 ? 0 : 11 - (soma % 11);
    if (resultado !== parseInt(digitos.charAt(0), 10)) return false;
    tamanho += 1;
    numeros = clean.substring(0, tamanho);
    soma = 0;
    pos = tamanho - 7;
    for (let i = tamanho; i >= 1; i--) {
      soma += parseInt(numeros.charAt(tamanho - i), 10) * pos--;
      if (pos < 2) pos = 9;
    }
    resultado = soma % 11 < 2 ? 0 : 11 - (soma % 11);
    return resultado === parseInt(digitos.charAt(1), 10);
  }
  if (clean.length === 11) {
    if (/^(\d)\1+$/.test(clean)) return false;
    let soma = 0;
    for (let i = 0; i < 9; i++) soma += parseInt(clean.charAt(i), 10) * (10 - i);
    let resto = 11 - (soma % 11);
    let dig1 = resto === 10 || resto === 11 ? 0 : resto;
    if (dig1 !== parseInt(clean.charAt(9), 10)) return false;
    soma = 0;
    for (let i = 0; i < 10; i++) soma += parseInt(clean.charAt(i), 10) * (11 - i);
    resto = 11 - (soma % 11);
    let dig2 = resto === 10 || resto === 11 ? 0 : resto;
    return dig2 === parseInt(clean.charAt(10), 10);
  }
  return false;
}

export function lintXmlDocument(xmlString: string): LintReport {
  const issues: LintIssue[] = [];

  // 1. Sintaxe XML
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlString, 'text/xml');
  const parserErrors = doc.getElementsByTagName('parsererror');

  if (parserErrors.length > 0) {
    issues.push({
      id: 'ERR-PARSE',
      severity: 'error',
      code: 'REJ-999',
      category: 'Sintaxe',
      message: 'O arquivo XML possui erros graves de sintaxe e não pôde ser lido.',
      location: 'Root',
      solution: 'Verifique se há tags não fechadas ou caracteres corrompidos no arquivo.',
    });

    return {
      isValidXml: false,
      docType: 'desconhecido',
      accessKey: '',
      docNumber: '',
      emitName: '',
      destName: '',
      totalItems: 0,
      totalErrors: 1,
      totalWarnings: 0,
      totalInfos: 0,
      status: 'failed',
      issues,
    };
  }

  // 2. Detecção do Tipo de Documento
  let docType: 'nfe' | 'cte' | 'nfce' | 'desconhecido' = 'desconhecido';
  const ide = doc.getElementsByTagName('ide')[0];
  const mod = getTag(ide, 'mod');

  if (mod === '55' || doc.getElementsByTagName('infNFe').length > 0) {
    docType = 'nfe';
  } else if (mod === '65') {
    docType = 'nfce';
  } else if (mod === '57' || doc.getElementsByTagName('infCte').length > 0) {
    docType = 'cte';
  }

  // 3. Chave de Acesso e Cabeçalho
  const infNFe = doc.getElementsByTagName('infNFe')[0] || doc.getElementsByTagName('infCte')[0];
  let accessKey = infNFe?.getAttribute('Id')?.replace(/^(NFe|CTe)/, '') || '';
  if (!accessKey) {
    accessKey = getTag(doc.getElementsByTagName('protNFe')[0] || doc.getElementsByTagName('protCTe')[0], 'chNFe') ||
      getTag(doc.getElementsByTagName('protCTe')[0], 'chCTe');
  }

  const docNumber = getTag(ide, 'nNF') || getTag(ide, 'nCT');
  const emit = doc.getElementsByTagName('emit')[0];
  const dest = doc.getElementsByTagName('dest')[0];
  const emitName = getTag(emit, 'xNome');
  const destName = getTag(dest, 'xNome');

  if (accessKey && accessKey.length !== 44) {
    issues.push({
      id: 'KEY-LEN',
      severity: 'error',
      code: 'REJ-253',
      category: 'Chave de Acesso',
      message: `Chave de acesso com tamanho inválido (${accessKey.length} dígitos em vez de 44).`,
      location: '<infNFe Id="...">',
      solution: 'Gere novamente a chave de acesso com os 44 dígitos padrão SEFAZ.',
    });
  }

  // 4. Validação de Caracteres Proibidos
  const forbiddenCharsRegex = /[<>]/;
  if (forbiddenCharsRegex.test(emitName) || forbiddenCharsRegex.test(destName)) {
    issues.push({
      id: 'CHAR-FORBIDDEN',
      severity: 'error',
      code: 'REJ-587',
      category: 'Caracteres Proibidos',
      message: 'Uso de caracteres especiais proibidos (< ou >) na Razão Social.',
      location: '<emit><xNome> ou <dest><xNome>',
      solution: 'Remova caracteres de controle e símbolos HTML/XML da descrição cadastral.',
    });
  }

  // 5. Validação de CNPJ do Emitente
  const emitCnpj = getTag(emit, 'CNPJ') || getTag(emit, 'CPF');
  if (!emitCnpj) {
    issues.push({
      id: 'EMIT-CNPJ-MISSING',
      severity: 'error',
      code: 'REJ-207',
      category: 'Cadastral',
      message: 'CNPJ/CPF do Emitente não informado.',
      location: '<emit>',
      solution: 'Informe a tag <CNPJ> ou <CPF> do emissor.',
    });
  } else if (!validateCpfCnpj(emitCnpj)) {
    issues.push({
      id: 'EMIT-CNPJ-INVALID',
      severity: 'error',
      code: 'REJ-208',
      category: 'Cadastral',
      message: `CNPJ/CPF do Emitente inválido (${emitCnpj}).`,
      location: '<emit><CNPJ>',
      solution: 'Corrija o CNPJ do emitente no cadastro do ERP.',
    });
  }

  // 6. Validação de CNPJ/CPF do Destinatário
  const destCnpj = getTag(dest, 'CNPJ') || getTag(dest, 'CPF') || getTag(dest, 'idEstrangeiro');
  if (!destCnpj && docType !== 'nfce') {
    issues.push({
      id: 'DEST-CNPJ-MISSING',
      severity: 'warning',
      code: 'REJ-237',
      category: 'Cadastral',
      message: 'Destinatário sem CNPJ/CPF/Identificação informado.',
      location: '<dest>',
      solution: 'Para NF-e Modelo 55, é obrigatório identificar o destinatário.',
    });
  } else if (destCnpj && !destCnpj.includes('idEstrangeiro') && !validateCpfCnpj(destCnpj)) {
    issues.push({
      id: 'DEST-CNPJ-INVALID',
      severity: 'error',
      code: 'REJ-208',
      category: 'Cadastral',
      message: `CNPJ/CPF do Destinatário inválido (${destCnpj}).`,
      location: '<dest><CNPJ>',
      solution: 'Corrija o documento fiscal do cliente/destinatário.',
    });
  }

  // 7. Validação de Itens (det)
  const detList = doc.getElementsByTagName('det');
  const totalItems = detList.length;
  let sumVProd = 0;
  let sumVIcms = 0;

  if (totalItems === 0 && (docType === 'nfe' || docType === 'nfce')) {
    issues.push({
      id: 'DET-EMPTY',
      severity: 'error',
      code: 'REJ-267',
      category: 'Itens',
      message: 'A nota fiscal não possui nenhum item (<det>) informado.',
      location: '<infNFe>',
      solution: 'Adicione ao menos um produto na nota.',
    });
  }

  for (let i = 0; i < detList.length; i++) {
    const itemNum = detList[i].getAttribute('nItem') || String(i + 1);
    const prod = detList[i].getElementsByTagName('prod')[0];
    const ncm = getTag(prod, 'NCM');
    const cfop = getTag(prod, 'CFOP');
    const qCom = parseNum(getTag(prod, 'qCom'));
    const vUnCom = parseNum(getTag(prod, 'vUnCom'));
    const vProd = parseNum(getTag(prod, 'vProd'));
    sumVProd += vProd;

    const imposto = detList[i].getElementsByTagName('imposto')[0];
    const icms = imposto?.getElementsByTagName('ICMS')[0]?.children[0];
    const vICMS = parseNum(getTag(icms, 'vICMS'));
    sumVIcms += vICMS;

    // NCM Check
    if (!ncm || ncm.length !== 8 || !/^\d+$/.test(ncm)) {
      issues.push({
        id: `ITEM-${itemNum}-NCM`,
        severity: 'error',
        code: 'REJ-778',
        category: 'Itens',
        message: `Item #${itemNum}: NCM inválido ("${ncm}"). Deve possuir exatamente 8 dígitos numéricos.`,
        location: `<det nItem="${itemNum}"><prod><NCM>`,
        solution: 'Atualize o NCM no cadastro do produto no ERP com a tabela da SEFAZ.',
      });
    }

    // CFOP Check
    if (!cfop || cfop.length !== 4 || !/^\d+$/.test(cfop)) {
      issues.push({
        id: `ITEM-${itemNum}-CFOP`,
        severity: 'error',
        code: 'REJ-725',
        category: 'Itens',
        message: `Item #${itemNum}: CFOP inválido ("${cfop}"). Deve conter 4 dígitos.`,
        location: `<det nItem="${itemNum}"><prod><CFOP>`,
        solution: 'Defina um CFOP válido (ex: 5102, 5405, 6102).',
      });
    }

    // Coerência Qtd * Unit = Total
    const calculatedTotal = qCom * vUnCom;
    if (Math.abs(calculatedTotal - vProd) > 0.05 && vProd > 0) {
      issues.push({
        id: `ITEM-${itemNum}-CALC`,
        severity: 'warning',
        code: 'REJ-629',
        category: 'Itens',
        message: `Item #${itemNum}: Divergência no total do item (Qtd ${qCom} × V.Unit ${vUnCom} = ${calculatedTotal.toFixed(2)} ≠ vProd ${vProd.toFixed(2)}).`,
        location: `<det nItem="${itemNum}"><prod><vProd>`,
        solution: 'Verifique arredondamentos de casas decimais no ERP.',
      });
    }
  }

  // 8. Coerência dos Totalizadores (Rejeição 531)
  const totalTot = doc.getElementsByTagName('ICMSTot')[0];
  if (totalTot) {
    const headerVProd = parseNum(getTag(totalTot, 'vProd'));
    const headerVNF = parseNum(getTag(totalTot, 'vNF'));

    if (Math.abs(sumVProd - headerVProd) > 0.05) {
      issues.push({
        id: 'TOT-VPROD-DIFF',
        severity: 'error',
        code: 'REJ-531',
        category: 'Totais',
        message: `Total da NF-e difere do somatório dos itens (Soma dos Itens: R$ ${sumVProd.toFixed(2)} ≠ Total Informado: R$ ${headerVProd.toFixed(2)}).`,
        location: '<total><ICMSTot><vProd>',
        solution: 'Recalcule o totalizador da nota antes de assinar e transmitir o XML.',
      });
    }
  }

  // 9. Status Final
  const totalErrors = issues.filter((i) => i.severity === 'error').length;
  const totalWarnings = issues.filter((i) => i.severity === 'warning').length;
  const totalInfos = issues.filter((i) => i.severity === 'info').length;

  const status = totalErrors > 0 ? 'failed' : totalWarnings > 0 ? 'warning' : 'passed';

  return {
    isValidXml: true,
    docType,
    accessKey,
    docNumber,
    emitName,
    destName,
    totalItems,
    totalErrors,
    totalWarnings,
    totalInfos,
    status,
    issues,
  };
}

export function sanitizeXml(xml: string): string {
  return xml
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/g, '') // remove caracteres não imprimíveis
    .replace(/\s{2,}/g, ' ') // normaliza múltiplos espaços
    .trim();
}
