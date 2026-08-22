require('dotenv').config()
const express = require('express')
const cors = require('cors')
const { GoogleGenerativeAI } = require('@google/generative-ai')

const app = express()
app.use(cors())
app.use(express.json())
app.use(express.static('public'))

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY)

const SYSTEM_INSTRUCTION = 'You are a helpful assistant that only answers questions related to technology, programming, software development, and computer science. If the user asks about anything outside this scope (like cooking, sports, politics, personal advice, etc.), politely reply that you can only help with tech and programming related questions, and ask if they have a tech-related question instead. Do not answer non-tech questions even if asked repeatedly. Keep answers concise and clear.'

app.post('/api/chat', async (req, res) => {
  try {
    const { message } = req.body

    if (!message || typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({ error: 'Please enter a message.' })
    }

    if (message.length > 2000) {
      return res.status(400).json({ error: 'Message is too long. Please keep it under 2000 characters.' })
    }

    const model = genAI.getGenerativeModel({
      model: 'gemini-3.6-flash',
      systemInstruction: SYSTEM_INSTRUCTION
    })
    const result = await model.generateContent(message.trim())
    const reply = result.response.text()

    if (!reply || !reply.trim()) {
      return res.status(502).json({ error: 'The AI did not return a response. Please try again.' })
    }

    res.json({ reply })
  } catch (err) {
    console.error(err)

    if (err.status === 429) {
      return res.status(429).json({ error: 'Too many requests right now. Please wait a moment and try again.' })
    }

    if (err.status === 400 || err.status === 403) {
      return res.status(500).json({ error: 'Server configuration error. Please contact support.' })
    }

    res.status(500).json({ error: 'Something went wrong. Please try again.' })
  }
})

// Health check route — used to keep the free instance awake
app.get('/health', (req, res) => {
  res.status(200).send('OK')
})

const PORT = process.env.PORT || 3000
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`)
})