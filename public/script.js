const chatMessages = document.getElementById('chatMessages')
const userInput = document.getElementById('userInput')
const sendBtn = document.getElementById('sendBtn')
const clearBtn = document.getElementById('clearBtn')

let isSending = false
const STORAGE_KEY = 'chatbot_history'

function saveHistory() {
  const messages = []
  chatMessages.querySelectorAll('.message').forEach((el) => {
    messages.push({
      text: el.textContent,
      sender: el.classList.contains('user') ? 'user' : 'bot'
    })
  })
  localStorage.setItem(STORAGE_KEY, JSON.stringify(messages))
}

function loadHistory() {
  const saved = localStorage.getItem(STORAGE_KEY)
  if (!saved) return
  try {
    const messages = JSON.parse(saved)
    messages.forEach((m) => addMessage(m.text, m.sender, false))
  } catch (err) {
    console.error('Could not load chat history', err)
  }
}

function addMessage(text, sender, shouldSave = true) {
  const div = document.createElement('div')
  div.className = `message ${sender}`
  div.textContent = text
  chatMessages.appendChild(div)
  chatMessages.scrollTop = chatMessages.scrollHeight
  if (shouldSave) saveHistory()
}

async function sendMessage() {
  if (isSending) return

  const message = userInput.value.trim()
  if (!message) return

  if (message.length > 2000) {
    addMessage('Your message is too long. Please shorten it.', 'bot')
    return
  }

  isSending = true
  sendBtn.disabled = true

  addMessage(message, 'user')
  userInput.value = ''

  addMessage('Typing...', 'bot', false)
  const typingIndicator = chatMessages.lastChild

  try {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message })
    })

    const data = await res.json()
    chatMessages.removeChild(typingIndicator)

    if (!res.ok) {
      addMessage(data.error || 'Something went wrong.', 'bot')
    } else {
      addMessage(data.reply, 'bot')
    }
  } catch (err) {
    chatMessages.removeChild(typingIndicator)
    addMessage('Network error. Please check your connection and try again.', 'bot')
  } finally {
    isSending = false
    sendBtn.disabled = false
  }
}

function clearChat() {
  chatMessages.innerHTML = ''
  localStorage.removeItem(STORAGE_KEY)
}

sendBtn.addEventListener('click', sendMessage)
userInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') sendMessage()
})
clearBtn.addEventListener('click', clearChat)

document.addEventListener('DOMContentLoaded', loadHistory)