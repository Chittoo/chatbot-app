require('dotenv').config()
const express = require('express')
const cors = require('cors')
const { GoogleGenerativeAI } = require('@google/generative-ai')

const app = express()
app.use(cors())
app.use(express.json())
app.use(express.static('public'))

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY)

app.post('/api/chat', async (req, res) => {
  try {
    const { message } = req.body

    // Empty or missing message
    if (!message || typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({ error: 'Please enter a message.' })
    }

    // Message too long
    if (message.length > 2000) {
      return res.status(400).json({ error: 'Message is too long. Please keep it under 2000 characters.' })
    }

    const model = genAI.getGenerativeModel({ model: 'gemini-3.6-flash' })
    const result = await model.generateContent(message.trim())
    const reply = result.response.text()

    // Empty response from model
    if (!reply || !reply.trim()) {
      return res.status(502).json({ error: 'The AI did not return a response. Please try again.' })
    }

    res.json({ reply })
  } catch (err) {
    console.error(err)

    // Rate limit / quota exceeded
    if (err.status === 429) {
      return res.status(429).json({ error: 'Too many requests right now. Please wait a moment and try again.' })
    }

    // Invalid API key / bad request
    if (err.status === 400 || err.status === 403) {
      return res.status(500).json({ error: 'Server configuration error. Please contact support.' })
    }

    // Generic fallback
    res.status(500).json({ error: 'Something went wrong. Please try again.' })
  }
})

const PORT = process.env.PORT || 3000
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`)
})