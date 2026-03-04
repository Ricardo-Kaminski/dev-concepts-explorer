# Dev Concepts Explorer

Ferramenta de estudo interativa que usa **IA rodando 100% no browser** para explicar conceitos de programação e tecnologia de forma didática.

> Baseado no exemplo `webai01` do curso de Engenharia de IA (UNIPDS), adaptado para um domínio de aprendizado técnico.

## O que faz

Digite qualquer conceito ou tecnologia (ex: _closures_, _Docker_, _RAG com LLMs_) e a IA local gera:

- **O que é** — explicação clara e objetiva
- **Exemplo prático** — código ou analogia do mundo real
- **Por que importa** — quando e por que usar
- **O que estudar a seguir** — próximos passos de aprendizado

## Tecnologia

Usa a [Chrome `LanguageModel` API](https://developer.chrome.com/docs/ai/built-in) (Prompt API) com **Gemini Nano** rodando localmente no browser — sem servidor, sem API key, sem custo por requisição.

## Como rodar

### Pré-requisitos

1. **Chrome 127+** (preferencialmente Chrome Canary ou Dev Channel)
2. Habilitar as flags:
   - `chrome://flags/#prompt-api-for-gemini-nano` → **Enabled**
   - `chrome://flags/#optimization-guide-on-device-model` → **Enabled BypassPerfRequirement**
3. Aguardar o download do modelo Gemini Nano (pode levar alguns minutos na primeira vez)

### Executando

Abra o `index.html` diretamente no Chrome:

```bash
# Com live-server (opcional)
npx live-server .

# Ou abra diretamente
start chrome index.html
```

## Estrutura

```
exemplo-03-webai01-dev-concepts/
└── index.html      # App completo (single file)
```

## Diferença em relação ao exemplo original

| Original (`webai01`) | Esta adaptação |
|---|---|
| Pergunta hardcoded no código | Input interativo do usuário |
| UI mínima (só `<output>`) | Interface completa com tema dark |
| Sem system prompt | System prompt estruturado com formato didático |
| Resposta genérica | Resposta formatada em 4 seções pedagógicas |
| Sem sugestões | Chips de sugestão para exploração rápida |

## Créditos

- Exemplo original: [UNIPDS — Engenharia de IA](https://github.com/unipds)
- Adaptação: Ricardo Kaminski
- API: [Chrome Built-in AI / Prompt API](https://developer.chrome.com/docs/ai/built-in)
