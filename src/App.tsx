import React, { useState, useRef } from 'react';
import {
  lintXmlDocument,
  sanitizeXml,
  LintReport,
} from './utils/xmlLinterEngine';
import {
  ShieldAlert,
  ArrowLeft,
  Github,
  Upload,
  FileCode,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Info,
  Download,
  Copy,
  Check,
  RefreshCw,
  Sparkles,
  Search,
} from 'lucide-react';

const SAMPLE_XML = `<?xml version="1.0" encoding="UTF-8"?>
<nfeProc xmlns="http://www.portalfiscal.inf.br/nfe" versao="4.00">
  <NFe>
    <infNFe Id="NFe25260843648971003170550010005444771070325206" versao="4.00">
      <ide>
        <cUF>25</cUF>
        <cNF>07032520</cNF>
        <natOp>VENDA DE MERCADORIA</natOp>
        <mod>55</mod>
        <serie>1</serie>
        <nNF>544477</nNF>
        <dhEmi>2026-08-12T00:00:00-03:00</dhEmi>
        <tpEmis>1</tpEmis>
      </ide>
      <emit>
        <CNPJ>43648971003170</CNPJ>
        <xNome>WURTH DO BRASIL PECAS DE FIXACAO LTDA</xNome>
        <IE>161585078</IE>
      </emit>
      <dest>
        <CNPJ>11372084000100</CNPJ>
        <xNome>POSTO ALTERNATIVA DE COMBUSTIVEL LTDA</xNome>
      </dest>
      <det nItem="1">
        <prod>
          <cProd>0893550810</cProd>
          <xProd>FLUIDO DE RADIADOR ORG ROSA 1L</xProd>
          <NCM>38200000</NCM>
          <CFOP>5102</CFOP>
          <uCom>UN</uCom>
          <qCom>240.0000</qCom>
          <vUnCom>11.0000</vUnCom>
          <vProd>2640.00</vProd>
        </prod>
        <imposto>
          <ICMS><ICMS00><vICMS>475.20</vICMS></ICMS00></ICMS>
        </imposto>
      </det>
      <total>
        <ICMSTot>
          <vProd>2640.00</vProd>
          <vICMS>475.20</vICMS>
          <vNF>2640.00</vNF>
        </ICMSTot>
      </total>
    </infNFe>
  </NFe>
</nfeProc>`;

export const App: React.FC = () => {
  const [rawXml, setRawXml] = useState('');
  const [report, setReport] = useState<LintReport | null>(null);
  const [activeTab, setActiveTab] = useState<'upload' | 'text'>('upload');
  const [filter, setFilter] = useState<'all' | 'error' | 'warning'>('all');
  const [copied, setCopied] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleAudit = (content: string) => {
    setRawXml(content);
    if (!content.trim()) {
      setReport(null);
      return;
    }
    const result = lintXmlDocument(content);
    setReport(result);
  };

  const handleFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      if (content) {
        handleAudit(content);
      }
    };
    reader.readAsText(file);
  };

  const handleLoadSample = () => {
    handleAudit(SAMPLE_XML);
    setActiveTab('text');
  };

  const handleDownloadSanitized = () => {
    if (!rawXml) return;
    const sanitized = sanitizeXml(rawXml);
    const blob = new Blob([sanitized], { type: 'application/xml;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `XML_Sanitizado_${report?.docNumber || 'doc'}.xml`;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  };

  const filteredIssues = report
    ? report.issues.filter((i) => (filter === 'all' ? true : i.severity === filter))
    : [];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      {/* Header */}
      <header className="bg-slate-900 border-b border-slate-800 py-3.5 px-6 sticky top-0 z-30 shadow-md">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <a
              href="/tools/"
              className="flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 px-3 py-2 rounded-xl border border-slate-700 transition-all group"
              title="Voltar ao Hub de Ferramentas"
            >
              <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform" />
              <span className="hidden sm:inline">Hub de Ferramentas</span>
              <span className="sm:hidden">Hub</span>
            </a>

            <div className="h-5 w-px bg-slate-800 hidden sm:block"></div>

            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-amber-600/20 border border-amber-500/30 text-amber-400 rounded-xl">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-base font-bold text-white tracking-tight">
                    Linter & Validador de XML Fiscal
                  </h1>
                  <span className="px-2 py-0.5 text-[9px] font-semibold bg-amber-500/20 text-amber-400 border border-amber-500/30 rounded-full">
                    Regras SEFAZ
                  </span>
                </div>
                <p className="text-[11px] text-slate-400">
                  Auditoria de Rejeições, Totais, NCM, CFOP e Tags Obrigatórias
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <a
              href="https://github.com/marcelotpbezerra/nfe-xml-linter"
              target="_blank"
              rel="noopener noreferrer"
              className="p-2 text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-xl border border-slate-700 transition-colors"
              title="Ver no GitHub"
            >
              <Github className="w-4 h-4" />
            </a>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl mx-auto w-full p-4 sm:p-6 space-y-6">
        
        {/* Input Card */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('upload')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  activeTab === 'upload'
                    ? 'bg-amber-600 text-white'
                    : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Upload de Arquivo</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('text')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  activeTab === 'text'
                    ? 'bg-amber-600 text-white'
                    : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                <FileCode className="w-3.5 h-3.5" />
                <span>Colar Código XML</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleLoadSample}
              className="inline-flex items-center gap-1.5 text-xs text-amber-400 hover:text-amber-300 font-semibold"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Carregar Exemplo de Teste</span>
            </button>
          </div>

          {activeTab === 'upload' ? (
            <div
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-slate-700 hover:border-amber-500/50 bg-slate-950/60 hover:bg-slate-950/90 rounded-2xl p-10 text-center cursor-pointer transition-all"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".xml"
                className="hidden"
                onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
              />
              <Upload className="w-8 h-8 text-amber-400 mx-auto mb-3" />
              <p className="text-sm font-bold text-slate-200">Arraste o arquivo XML da NF-e ou clique para selecionar</p>
              <p className="text-xs text-slate-500 mt-1">Auditoria instantânea no navegador sem envio para servidores.</p>
            </div>
          ) : (
            <div className="space-y-3">
              <textarea
                value={rawXml}
                onChange={(e) => handleAudit(e.target.value)}
                placeholder="Cole o código XML aqui (<nfeProc> ou <infNFe>)..."
                rows={8}
                className="w-full bg-slate-950 border border-slate-700 rounded-2xl p-4 font-mono text-xs text-slate-200 outline-none focus:border-amber-500 leading-relaxed shadow-inner"
              />
            </div>
          )}
        </div>

        {/* Audit Report */}
        {report && (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-3 duration-300">
            
            {/* Status Summary Banner */}
            <div
              className={`border rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 shadow-2xl ${
                report.status === 'passed'
                  ? 'bg-gradient-to-br from-emerald-950/40 via-slate-900 to-slate-900 border-emerald-500/30'
                  : report.status === 'warning'
                  ? 'bg-gradient-to-br from-yellow-950/40 via-slate-900 to-slate-900 border-yellow-500/30'
                  : 'bg-gradient-to-br from-red-950/40 via-slate-900 to-slate-900 border-red-500/30'
              }`}
            >
              <div className="flex items-center gap-4">
                <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800">
                  {report.status === 'passed' ? (
                    <CheckCircle2 className="w-8 h-8 text-emerald-400" />
                  ) : report.status === 'warning' ? (
                    <AlertTriangle className="w-8 h-8 text-yellow-400" />
                  ) : (
                    <AlertCircle className="w-8 h-8 text-red-400" />
                  )}
                </div>
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Resultado da Auditoria</span>
                  <h3 className="text-2xl font-black text-white mt-0.5">
                    {report.status === 'passed'
                      ? 'XML 100% Válido para a SEFAZ'
                      : report.status === 'warning'
                      ? 'Avisos e Inconsistências Detectadas'
                      : 'Falhas Críticas que Causarão Rejeição'}
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">
                    {report.emitName ? `Emitente: ${report.emitName}` : 'Documento Fiscal'} • Nº {report.docNumber || '-'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleDownloadSanitized}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-bold transition-all"
                  title="Baixar XML limpo"
                >
                  <Download className="w-4 h-4" />
                  <span>Baixar Sanitizado</span>
                </button>
              </div>
            </div>

            {/* Counters */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4 text-center">
                <span className="text-[10px] uppercase font-bold text-slate-500">Erros Fatais</span>
                <p className="text-2xl font-black text-red-400 mt-1">{report.totalErrors}</p>
              </div>
              <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4 text-center">
                <span className="text-[10px] uppercase font-bold text-slate-500">Alertas</span>
                <p className="text-2xl font-black text-yellow-400 mt-1">{report.totalWarnings}</p>
              </div>
              <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4 text-center">
                <span className="text-[10px] uppercase font-bold text-slate-500">Itens Auditados</span>
                <p className="text-2xl font-black text-blue-400 mt-1">{report.totalItems}</p>
              </div>
              <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4 text-center">
                <span className="text-[10px] uppercase font-bold text-slate-500">Modelo Fiscal</span>
                <p className="text-2xl font-black text-emerald-400 mt-1 uppercase">{report.docType}</p>
              </div>
            </div>

            {/* Issues Section */}
            <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
                <h4 className="text-sm font-bold uppercase tracking-wider text-slate-200">
                  Detalhamento de Regras ({filteredIssues.length})
                </h4>

                <div className="flex gap-2">
                  <button
                    onClick={() => setFilter('all')}
                    className={`px-3 py-1 rounded-xl text-xs font-bold transition-all ${
                      filter === 'all' ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Todos ({report.issues.length})
                  </button>
                  <button
                    onClick={() => setFilter('error')}
                    className={`px-3 py-1 rounded-xl text-xs font-bold transition-all ${
                      filter === 'error' ? 'bg-red-600 text-white' : 'text-red-400 hover:text-red-300'
                    }`}
                  >
                    Erros ({report.totalErrors})
                  </button>
                  <button
                    onClick={() => setFilter('warning')}
                    className={`px-3 py-1 rounded-xl text-xs font-bold transition-all ${
                      filter === 'warning' ? 'bg-yellow-600 text-white' : 'text-yellow-400 hover:text-yellow-300'
                    }`}
                  >
                    Alertas ({report.totalWarnings})
                  </button>
                </div>
              </div>

              {filteredIssues.length === 0 ? (
                <div className="py-8 text-center space-y-2">
                  <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
                  <p className="text-sm font-bold text-white">Nenhum problema encontrado nesta categoria!</p>
                  <p className="text-xs text-slate-400">O XML atende a todas as validações estruturais e fiscais verificadas.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredIssues.map((issue) => (
                    <div
                      key={issue.id}
                      className={`p-4 rounded-2xl border flex flex-col gap-2 ${
                        issue.severity === 'error'
                          ? 'bg-red-950/20 border-red-800/60 text-red-200'
                          : 'bg-yellow-950/20 border-yellow-800/60 text-yellow-200'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                              issue.severity === 'error' ? 'bg-red-600 text-white' : 'bg-yellow-600 text-black'
                            }`}
                          >
                            {issue.severity === 'error' ? 'Erro Fatal' : 'Alerta'}
                          </span>
                          <span className="font-mono text-xs font-bold">{issue.code}</span>
                          <span className="text-xs text-slate-400 font-semibold">• {issue.category}</span>
                        </div>
                        <span className="font-mono text-[11px] text-slate-400 bg-slate-900 px-2 py-0.5 rounded">
                          {issue.location}
                        </span>
                      </div>

                      <p className="text-xs font-bold text-slate-100">{issue.message}</p>

                      <div className="bg-slate-950/70 p-2.5 rounded-xl border border-slate-800 text-[11px] text-slate-300">
                        <strong className="text-amber-400">Como Corrigir no ERP: </strong>
                        {issue.solution}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>
        )}

      </main>

      {/* Footer */}
      <footer className="bg-slate-900 border-t border-slate-800 py-6 text-center text-xs text-slate-500 mt-auto">
        <p>Desenvolvido por <strong>Marcelo Bezerra</strong> • Auditoria Fiscal de Alta Performance.</p>
      </footer>
    </div>
  );
};

export default App;
