import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Sparkles, Plus, Send } from 'lucide-react'
import './Agent.css'

const suggestedPrompts = [
  'What is AI literacy?',
  'How do I cite AI tools?',
  'Help me write a course AI policy',
  'How can I spot AI hallucinations?',
]

function getDemoResponse(text, previousResponses = []) {
  const lower = text.toLowerCase()
  const responseGroups = [
    { keywords: ['quiz', 'test', 'practice'], responses: [
      'Let’s practice! What is one important difference between an AI system generating an answer and a person verifying that answer?',
      'Here is a quick challenge: name one limitation of generative AI and explain why it matters.',
      'If an AI produces an answer that sounds convincing, what would you do before relying on it?',
      'Try this: explain one way a person can use AI responsibly in a learning environment.',
    ]},
    { keywords: ['summarize', 'summary'], responses: [
      'AI systems learn patterns from data and use those patterns to make predictions or generate content. Generative AI can create text, images, and other media, but its outputs still need to be evaluated.',
      'Generative AI creates new content based on patterns learned from data. It can be useful for brainstorming or drafting, although it can also produce misleading or incorrect information.',
      'Generative AI can produce new content such as text, images, and audio. Its outputs are not automatically accurate, so checking the information and using your own judgment remain important.',
    ]},
    { keywords: ['cite', 'citation', 'reference'], responses: [
      'When documenting AI assistance, check your school or institution’s rules. A useful disclosure can identify the tool, the date you used it, and how you used its output. Verify any sources the AI suggests before citing them.',
      'AI citation practices depend on your institution. Make sure you distinguish between AI-generated content and sources you have personally reviewed, and follow your course’s disclosure requirements.',
      'If you use AI for an assignment, check whether you need to disclose the tool and describe how you used it. Always verify the sources and information it provides.',
    ]},
    { keywords: ['polic', 'syllabus'], responses: [
      'A clear course AI policy should explain what uses are allowed, when students need to disclose AI assistance, how they should verify generated information, and what work must remain their own. Align the policy with your institution’s academic-integrity guidance.',
      'Consider including permitted uses, disclosure expectations, verification responsibilities, and assignments where AI use is restricted. A policy works best when expectations are specific and understandable.',
      'A course AI policy can establish expectations for transparency, responsible use, independent work, and checking AI-generated information. It should also reflect your institution’s guidelines.',
    ]},
    { keywords: ['literacy'], responses: [
      'AI literacy is understanding how AI systems work, using them thoughtfully, evaluating their outputs, and considering their effects on people and society. It includes knowing when to use AI, when to question it, and when not to use it.',
      'Being AI literate means more than knowing how to use a tool. It also means recognizing its limitations, questioning its outputs, and making informed decisions about when its use is appropriate.',
      'AI literacy combines practical skills with critical thinking. You need to understand how AI works at a basic level, evaluate what it produces, and consider the broader consequences of using it.',
    ]},
    { keywords: ['hallucin', 'accurate', 'verify', 'fact-check'], responses: [
      'AI can produce information that sounds convincing but is incorrect. Check names, dates, quotations, statistics, and references against reliable sources. Treat generated citations as leads to verify, not proof that a source exists.',
      'One way to evaluate AI output is to verify its claims independently. Pay particular attention to citations, dates, statistics, and claims that sound unusually confident.',
      'Treat AI output as something to evaluate, not automatically trust. Cross-check important information with credible sources before relying on it.',
    ]},
    { keywords: ['another example', 'example'], responses: [
      'Imagine asking AI to draft a friendly email. It can suggest wording, but you decide whether the details are accurate, the tone is appropriate, and the message is ready to send.',
      'For example, you could ask AI to organize your notes into a study outline. You would still review it to ensure it includes the right information and reflects what you learned.',
      'Think about using AI to brainstorm ideas for a presentation. It might suggest several topics, but you choose which ones are relevant, check the information, and develop your own argument.',
      'Imagine using AI to create a meal plan. It can suggest recipes based on your preferences, but you still need to review the ingredients, quantities, and whether the suggestions meet your needs.',
    ]},
    { keywords: ['prompt'], responses: [
      'A useful prompt usually includes three things: what you want the AI to do, the context it needs, and the format you want back. You can also describe the audience or ask it to explain its assumptions.',
      'Try giving the AI a clear task, relevant context, and an expected format. For instance, specify whether you want a short explanation, a list of ideas, or a step-by-step breakdown.',
      'Think about what information the AI is missing. Add the task, context, audience, and desired result to make your prompt more specific.',
    ]},
    { keywords: ['simple', 'explain', 'concept'], responses: [
      'Think of generative AI as a tool that learns patterns from examples and uses those patterns to create new content. For instance, it can draft an email or suggest an image description. You still need to review what it creates.',
      'Imagine autocomplete on your phone, but much more advanced. Generative AI uses patterns it learned from data to generate responses, images, and other content. It can be helpful, but it does not guarantee accuracy.',
      'Generative AI creates content based on patterns learned during training. It can help with writing, brainstorming, or creating images, but you should still use your own judgment to evaluate what it produces.',
    ]},
  ]
  const group = responseGroups.find(g => g.keywords.some(k => lower.includes(k)))
  const pool = group ? group.responses : [
    'That’s a useful question to explore! Try breaking the topic into smaller parts, asking for an example, or checking your understanding with a practice question.',
    'Consider approaching this from a different perspective. What assumptions might be influencing how you think about it?',
    'We can break this into smaller parts. Start by identifying what you already know and what you still need to figure out.',
    'Consider the context in which you would use this. What would you need to evaluate before relying on an AI-generated answer?',
    'There are a few ways to approach this. You could explore the concept, examine a real example, or think about its limitations.',
  ]
  const unused = pool.filter(response => !previousResponses.includes(response))
  const choices = unused.length ? unused : pool
  return choices[Math.floor(Math.random() * choices.length)]
}

export default function Agent({ assistantRequest }) {
  const location = useLocation()
  const navigate = useNavigate()
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const chatBodyRef = useRef(null)
  const processedRequestRef = useRef(null)
  const nextIdRef = useRef(1)
  const shouldScrollRef = useRef(false)

  const routePrompt = assistantRequest?.prompt || location.state?.prompt
  const requestKey = assistantRequest?.id || (routePrompt ? `${location.key}:${routePrompt}` : null)

  // Explicitly clear any legacy saved ALIGN chat data when this page mounts.
  useEffect(() => {
    try {
      localStorage.removeItem('align.chats')
    } catch {
      // Storage is not required for this demo.
    }
    setMessages([])
  }, [])

  useEffect(() => {
    const chatBody = chatBodyRef.current
    if (!chatBody) return
    chatBody.scrollTop = shouldScrollRef.current ? chatBody.scrollHeight : 0
    shouldScrollRef.current = false
  }, [messages])

  useEffect(() => {
    if (!routePrompt || !requestKey || processedRequestRef.current === requestKey) return
    processedRequestRef.current = requestKey
    const userMessage = { id: `route-user-${nextIdRef.current++}`, role: 'user', content: routePrompt }
    const assistantMessage = { id: `route-assistant-${nextIdRef.current++}`, role: 'assistant', content: getDemoResponse(routePrompt) }
    shouldScrollRef.current = true
    setMessages([userMessage, assistantMessage])
    if (location.state?.prompt) navigate(location.pathname, { replace: true, state: null })
  }, [routePrompt, requestKey, location.pathname, location.state, navigate])

  function handleSend(messageText = input) {
    const text = messageText.trim()
    if (!text) return
    const messageId = `message-${Date.now()}-${nextIdRef.current++}`
    const userMessage = { id: `${messageId}-user`, role: 'user', content: text }
    const assistantMessage = {
      id: `${messageId}-assistant`,
      role: 'assistant',
      content: getDemoResponse(text, messages.filter(m => m.role === 'assistant').map(m => m.content)),
    }
    shouldScrollRef.current = true
    setMessages(previous => [...previous, userMessage, assistantMessage])
    setInput('')
  }

  function handleNewConversation() {
    shouldScrollRef.current = false
    setMessages([])
    setInput('')
    processedRequestRef.current = null
  }

  function handleKeyDown(event) {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault()
      handleSend()
    }
  }

  return (
    <div className="ai-page">
      <div className="ai-page__intro">
        <p className="ai-page__eyebrow">YOUR LEARNING COMPANION</p>
        <h1>AI Assistant</h1>
        <p>A little clarity, a useful example, or a chance to practice. I’m here to help.</p>
      </div>

      <div className="ai-page__layout">
        <section className="ai-page__chat" aria-label="AI Assistant chat">
          <div className="ai-page__chat-header">
            <div className="ai-page__chat-identity">
              <div className="ai-page__chat-icon" aria-hidden="true"><Sparkles size={23} /></div>
              <div>
                <h2>AI Assistant</h2>
                <div className="ai-page__online"><span className="ai-page__online-dot" />Demo assistant</div>
              </div>
            </div>
            <button type="button" className="ai-page__new-button" onClick={handleNewConversation}>
              <Plus size={16} /> New conversation
            </button>
          </div>

          <div className="ai-page__chat-body" ref={chatBodyRef} role="log" aria-live="polite" aria-relevant="additions text">
            {messages.length > 0 && (
              <div className="ai-page__lesson-context">Learning together · Understanding AI Fundamentals</div>
            )}
            {messages.length === 0 && (
              <div className="ai-page__empty">
                <Sparkles size={34} aria-hidden="true" />
                <h3>What would you like to explore?</h3>
                <p>Ask a question, request an example, or practice what you’ve learned.</p>
                <div className="ai-page__suggestions">
                  {suggestedPrompts.map(prompt => (
                    <button key={prompt} type="button" onClick={() => handleSend(prompt)}>{prompt}</button>
                  ))}
                </div>
              </div>
            )}
            {messages.map(message => (
              <div key={message.id} className="ai-page__message">
                {message.role === 'user' ? (
                  <div className="ai-page__user-row"><div className="ai-page__user-bubble">{message.content}</div></div>
                ) : (
                  <div className="ai-page__assistant-message">
                    <div className="ai-page__assistant-label"><Sparkles size={19} /><span>AI Assistant</span></div>
                    <p className="ai-page__response-text">{message.content}</p>
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="ai-page__composer-area">
            <form className="ai-page__composer" onSubmit={event => { event.preventDefault(); handleSend() }}>
              <label className="sr-only" htmlFor="ai-message">Message AI Assistant</label>
              <textarea
                id="ai-message"
                rows={2}
                value={input}
                onChange={event => setInput(event.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask anything about your learning..."
              />
              <div className="ai-page__composer-bottom">
                <span>Enter to send · Shift + Enter for a new line</span>
                <button type="submit" aria-label="Send message" disabled={!input.trim()}><Send size={19} /></button>
              </div>
            </form>
            <p className="ai-page__disclaimer">
              AI can make mistakes. Check important information and keep personal details private. This assistant currently uses demonstration responses.
            </p>
          </div>
        </section>

        <aside className="ai-page__right">
          <section className="ai-page__help-card">
            <div className="ai-page__help-icon"><Sparkles size={18} /></div>
            <h3>Here to help you think</h3>
            <p>Ask for a hint, explore an example, or practice what you’ve learned. There’s no wrong question.</p>
          </section>
        </aside>
      </div>
    </div>
  )
}
