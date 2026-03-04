import express from 'express'
import { readFileSync } from 'fs'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'
import 'dotenv/config'

const __dirname = dirname(fileURLToPath(import.meta.url))
const app = express()
const PORT = process.env.PORT || 3000

app.use(express.json())
app.use(express.static(join(__dirname, 'public')))

const terms = JSON.parse(readFileSync(join(__dirname, 'data/terms.json'), 'utf-8'))

app.get('/api/terms', (_req, res) => {
  res.json(terms)
})

app.post('/api/explain', async (req, res) => {
  const { term, mode = 'leigos' } = req.body

  if (!process.env.GROQ_API_KEY) {
    return res.status(500).json({ error: 'GROQ_API_KEY não encontrada. Configure o arquivo .env conforme o .env.example.' })
  }

  const systemPrompts = {
    leigos: `Você é um professor que explica IA para pessoas sem background técnico.
Use analogias do cotidiano, linguagem simples e acessível.
Nunca use jargão sem antes explicá-lo. Seja acolhedor e encorajador.
Responda sempre em português do Brasil.`,
    devs: `Você é um engenheiro sênior de IA explicando conceitos para outros desenvolvedores.
Seja técnico e preciso. Use terminologia correta. Inclua exemplos de código quando relevante.
Mencione trade-offs, casos de uso reais e armadilhas comuns.
Responda sempre em português do Brasil.`
  }

  const userPrompts = {
    leigos: `Explique o conceito "${term}" para alguém que nunca programou.
Use uma analogia do mundo real como ponto de partida.
Estrutura: 1 parágrafo de analogia + 1 parágrafo de como isso se aplica a IA.
Máximo 120 palavras.`,
    devs: `Explique "${term}" tecnicamente.
Estrutura:
- Definição precisa (1-2 frases)
- Como funciona internamente (2-3 frases)
- Quando e como usar na prática (com exemplo de código se aplicável)
- Uma armadilha ou limitação importante
Máximo 220 palavras.`
  }

  try {
    const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.GROQ_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [
          { role: 'system', content: systemPrompts[mode] || systemPrompts.leigos },
          { role: 'user', content: userPrompts[mode] || userPrompts.leigos }
        ],
        stream: true,
        max_tokens: 500,
        temperature: 0.7
      })
    })

    if (!groqRes.ok) {
      const err = await groqRes.json()
      return res.status(groqRes.status).json({ error: err.error?.message || 'Erro na API Groq' })
    }

    res.setHeader('Content-Type', 'text/event-stream')
    res.setHeader('Cache-Control', 'no-cache')
    res.setHeader('Connection', 'keep-alive')

    const reader = groqRes.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''

    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop()

      for (const line of lines) {
        if (!line.startsWith('data: ')) continue
        const data = line.slice(6).trim()
        if (data === '[DONE]') {
          res.write('data: [DONE]\n\n')
          continue
        }
        try {
          const parsed = JSON.parse(data)
          const content = parsed.choices?.[0]?.delta?.content
          if (content) res.write(`data: ${JSON.stringify({ content })}\n\n`)
        } catch { /* skip malformed chunks */ }
      }
    }

    res.end()
  } catch (err) {
    if (!res.headersSent) {
      res.status(500).json({ error: err.message })
    }
  }
})

app.listen(PORT, () => {
  console.log(`\n🧠 AI Glossary rodando em http://localhost:${PORT}`)
  console.log(`   API key: ${process.env.GROQ_API_KEY ? '✅ configurada' : '❌ não encontrada — configure o .env'}\n`)
})
