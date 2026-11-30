import { useNavigate } from 'react-router-dom'
import {
  Sparkles,
  ArrowUpRight,
  BookOpen,
  Brain,
  Lightbulb,
} from 'lucide-react'
import './AIAssistant.css'

const suggestions = [
  {
    label: 'Explain a concept',
    prompt: 'Can you explain generative AI in simple terms?',
    icon: Lightbulb,
  },
  {
    label: 'Summarize a lesson',
    prompt: 'Can you summarize the lesson on Understanding AI Fundamentals?',
    icon: BookOpen,
  },
  {
    label: 'Quiz me',
    prompt: "Quiz me on what I've learned about generative AI.",
    icon: Brain,
  },
]

export default function AIAssistant({ onOpenAssistant }) {
  const navigate = useNavigate()

  function openAssistant(prompt) {
    if (onOpenAssistant) {
      onOpenAssistant(prompt)
      return
    }
    navigate('/ai-agent', { state: prompt ? { prompt } : null })
  }

  return (
    <section className="ai-assistant" aria-labelledby="ai-assistant-title">
      <div className="ai-assistant__header">
        <div className="ai-assistant__header-left">
          <div className="ai-assistant__logo" aria-hidden="true">
            <Sparkles size={21} />
          </div>
          <div className="ai-assistant__header-info">
            <h2 id="ai-assistant-title">Need a little help?</h2>
            <p>Your AI learning companion</p>
          </div>
        </div>
      </div>

      <div className="ai-assistant__body">
        <p className="ai-assistant__description">
          Stuck on something? Explore a concept, review a lesson, or test your knowledge.
        </p>

        <div className="ai-assistant__suggestions">
          {suggestions.map(({ label, prompt, icon: Icon }) => (
            <button
              key={label}
              type="button"
              className="ai-assistant__suggestion"
              onClick={() => openAssistant(prompt)}
            >
              <Icon size={16} aria-hidden="true" />
              <span>{label}</span>
              <ArrowUpRight size={15} className="ai-assistant__suggestion-arrow" aria-hidden="true" />
            </button>
          ))}
        </div>

        <button
          type="button"
          className="ai-assistant__open"
          onClick={() => openAssistant()}
        >
          <Sparkles size={17} aria-hidden="true" />
          Open AI Assistant
          <ArrowUpRight size={17} aria-hidden="true" />
        </button>
      </div>
    </section>
  )
}
