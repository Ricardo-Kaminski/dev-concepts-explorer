# 🧠 AI Glossary

Glossário interativo de IA para **leigos e devs** — 43 termos curados em PT-BR, busca, filtro por categoria e explicações geradas por LLM em tempo real via streaming.

> Projeto autoral baseado no exemplo `webai01` do curso de Engenharia de IA (UNIPDS).
> O exemplo original dependia da Chrome LanguageModel API (experimental e restrita); esta versão usa **Groq + Llama 3.3 70B** e funciona para qualquer desenvolvedor.

## Funcionalidades

- **43 termos de IA** curados em PT-BR, organizados em 7 categorias
- **Dois modos de leitura**: Para leigos (analogias do cotidiano) e Para devs (técnico + código)
- **Busca em tempo real** por nome, categoria, tags e conteúdo
- **IA via Groq**: botão "Explicar com IA" gera nova explicação com Llama 3.3 70B em streaming
- **Cache local**: respostas salvas no `localStorage` — reutilizadas nas próximas visitas sem gastar tokens
- **Mais buscados**: rastreia os termos mais consultados e exibe no topo da home
- **Termos relacionados**: navegação entre conceitos conexos

## Setup

### 1. Clone e instale

```bash
git clone https://github.com/Ricardo-Kaminski/ai-glossary.git
cd ai-glossary
npm install
```

### 2. Configure a API key

```bash
cp .env.example .env
```

Edite o `.env` e adicione sua chave Groq (gratuita, sem cartão de crédito):

```
GROQ_API_KEY=gsk_...
```

Obtenha em: **[console.groq.com](https://console.groq.com)** → API Keys → Create API Key

### 3. Rode

```bash
npm start
```

Acesse: **http://localhost:3000**

## Estrutura

```
ai-glossary/
├── server.js          ← Express + proxy Groq com SSE streaming
├── package.json
├── .env.example       ← template de configuração
├── data/
│   └── terms.json     ← 43 termos curados
└── public/
    ├── index.html     ← shell da SPA
    ├── style.css      ← design system dark
    └── app.js         ← SPA: roteamento, cache, streaming
```

## Tecnologias

| Camada | Tecnologia |
|---|---|
| Backend | Node.js 18+ + Express |
| LLM | [Groq API](https://groq.com) + Llama 3.3 70B (gratuito) |
| Streaming | Server-Sent Events (SSE) |
| Frontend | Vanilla JS — sem framework, sem build step |
| Cache | localStorage |

## Adicionando termos

Edite `data/terms.json` seguindo o schema:

```json
{
  "id": "meu-termo",
  "term": "Meu Termo",
  "fullName": "Nome Completo do Conceito",
  "category": "LLMs",
  "tags": ["tag1", "tag2"],
  "leigos": "Explicação com analogia do cotidiano...",
  "devs": "Explicação técnica com detalhes de implementação...",
  "example": "Exemplo prático de uso.",
  "related": ["id-de-termo-relacionado"]
}
```

Categorias disponíveis: `LLMs`, `Embeddings`, `Deep Learning`, `Machine Learning`, `MLOps`, `Agentes`, `Ferramentas`

## Créditos

- Exemplo base: [UNIPDS — Engenharia de IA](https://github.com/unipds)
- Adaptação e desenvolvimento: **Ricardo Kaminski**
- LLM: [Groq](https://groq.com) (API gratuita)
