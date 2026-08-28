# 🛡️ Linter & Validador de XML Fiscal — Prevenção de Rejeições SEFAZ

<div align="left">
  <img src="https://img.shields.io/badge/React-19-blue?style=for-the-badge&logo=react" />
  <img src="https://img.shields.io/badge/TypeScript-5.7-3178c6?style=for-the-badge&logo=typescript" />
  <img src="https://img.shields.io/badge/SEFAZ-Auditoria%20Fiscal-amber?style=for-the-badge" />
  <img src="https://img.shields.io/badge/Privacy-100%25%20Client--Side-emerald?style=for-the-badge&logo=shield" />
</div>

<br />

**Linter & Validador de XML Fiscal** é uma ferramenta web para auditoria prévia, validação estrutural e detecção de causas frequentes de rejeições da SEFAZ em arquivos XML de **NF-e (55)**, **NFC-e (65)** e **CT-e (57)** antes da transmissão ou importação no ERP.

Processamento **100% Client-Side no navegador**, sem trafegar arquivos fiscais para servidores externos.

---

## ✨ Regras Auditadas

- 📐 **Sintaxe & Estrutura XML:** Detecção de tags não fechadas ou mal formatadas.
- 💰 **Coerência de Totalizadores (Rejeição 531 / 532):** Valida se a soma dos produtos (`vProd`) e ICMS (`vICMS`) bate rigorosamente com o total do cabeçalho.
- 🏢 **Validação de CNPJ/CPF de Emitente e Destinatário:** Algoritmo de dígitos verificadores matemáticos.
- 📦 **NCM e CFOP:** Verifica tamanho de 8 dígitos para NCM e 4 dígitos para CFOP.
- 🚫 **Caracteres Proibidos:** Identifica símbolos não permitidos (`<`, `>`, caracteres de controle) na Razão Social e descrição.
- 🔑 **Chave de Acesso vs Tags Internas:** Confirma se a chave de 44 dígitos corresponde aos dados do documento.
- 🧹 **Sanitizador Integrado:** Exporta uma versão do XML com limpeza de espaços duplicados e caracteres invisíveis.

---

## 🚀 Como Rodar Localmente

```bash
git clone https://github.com/marcelotpbezerra/nfe-xml-linter.git
cd nfe-xml-linter
npm install
npm run dev
```

---

## 👨‍💻 Autor & Conexões

Desenvolvido por **Marcelo Bezerra**  
- 🌐 Website: [marcelotpbezerra.com.br](https://marcelotpbezerra.com.br/)
- 📱 Linktree: [linktr.ee/marcelotpbezerra](https://linktr.ee/marcelotpbezerra)
- 🛠️ Git Soberano: [git.marcelotpbezerra.com.br](https://git.marcelotpbezerra.com.br/marcelo)

---

## 📄 Licença
MIT.
