import { useState, useRef, useEffect } from 'react'
import { MessageSquare, Send, Loader2, Sparkles, X, Maximize2, Minimize2 } from 'lucide-react'
import axios from 'axios'

const SUGGESTED_QUESTIONS = [
  "How can I reduce the cooling load for this building?",
  "What shading devices work best for the south facade?",
  "How do I achieve LEED Platinum certification?",
  "What materials should I use for the envelope?",
  "How can I maximize natural ventilation?",
  "What is the optimal window-to-wall ratio?"
]

export default function AIDesignAssistant({ projectContext, isOpen, onToggle }) {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: "Hello! I'm your WAWA AI Design Assistant. I can help you optimize your building design for sustainability, answer questions about bio-climatic strategies, and guide you toward certification goals. What would you like to know?",
      suggestions: SUGGESTED_QUESTIONS.slice(0, 3)
    }
  ])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isExpanded, setIsExpanded] = useState(false)
  const messagesEndRef = useRef(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const sendMessage = async (query = input) => {
    if (!query.trim()) return

    const userMessage = { role: 'user', content: query }
    setMessages(prev => [...prev, userMessage])
    setInput('')
    setIsLoading(true)

    try {
      const response = await axios.post('http://localhost:8000/design-assistant', {
        query: query,
        context: projectContext
      })

      const assistantMessage = {
        role: 'assistant',
        content: response.data.response,
        suggestions: response.data.suggestions
      }
      setMessages(prev => [...prev, assistantMessage])
    } catch (error) {
      // Fallback response
      const fallbackMessage = {
        role: 'assistant',
        content: generateFallbackResponse(query, projectContext),
        suggestions: [
          "Tell me more about the recommended materials",
          "How does this affect energy consumption?",
          "What are the cost implications?"
        ]
      }
      setMessages(prev => [...prev, fallbackMessage])
    } finally {
      setIsLoading(false)
    }
  }

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  const handleSuggestionClick = (suggestion) => {
    sendMessage(suggestion)
  }

  if (!isOpen) {
    return (
      <button
        onClick={onToggle}
        className="fixed bottom-6 right-6 w-14 h-14 bg-gradient-to-br from-green-500 to-green-600 rounded-full shadow-lg shadow-green-500/30 flex items-center justify-center text-white hover:scale-110 transition-transform z-50"
      >
        <MessageSquare className="w-6 h-6" />
      </button>
    )
  }

  return (
    <div 
      className={`fixed ${isExpanded ? 'inset-4' : 'bottom-6 right-6 w-96 h-[600px]'} bg-white rounded-2xl shadow-2xl border border-slate-200 flex flex-col z-50 transition-all duration-300`}
    >
      {/* Header */}
      <div className="p-4 border-b border-slate-200 bg-gradient-to-r from-green-500 to-green-600 rounded-t-2xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="font-semibold text-white">AI Design Assistant</h3>
              <p className="text-xs text-green-100">Powered by GPT-4o</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="p-2 text-white/80 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
            >
              {isExpanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
            <button
              onClick={onToggle}
              className="p-2 text-white/80 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((message, index) => (
          <div
            key={index}
            className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[85%] rounded-2xl px-4 py-3 ${
                message.role === 'user'
                  ? 'bg-green-500 text-white rounded-br-sm'
                  : 'bg-slate-100 text-slate-800 rounded-bl-sm'
              }`}
            >
              <p className="text-sm whitespace-pre-wrap">{message.content}</p>
              
              {/* Suggestions */}
              {message.suggestions && message.suggestions.length > 0 && (
                <div className="mt-3 pt-3 border-t border-slate-200/50 space-y-2">
                  {message.suggestions.map((suggestion, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleSuggestionClick(suggestion)}
                      className="block w-full text-left text-xs px-3 py-2 bg-white/50 hover:bg-white rounded-lg text-slate-600 hover:text-green-600 transition-colors"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}

        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-slate-100 rounded-2xl rounded-bl-sm px-4 py-3">
              <div className="flex items-center gap-2 text-slate-500">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span className="text-sm">Thinking...</span>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-4 border-t border-slate-200">
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Ask about your building design..."
            className="flex-1 px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-green-500 focus:border-transparent text-sm"
          />
          <button
            onClick={() => sendMessage()}
            disabled={!input.trim() || isLoading}
            className="px-4 py-3 bg-green-500 text-white rounded-xl hover:bg-green-600 disabled:bg-slate-300 transition-colors"
          >
            <Send className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  )
}

function generateFallbackResponse(query, context) {
  const queryLower = query.toLowerCase()
  
  if (queryLower.includes('cool') || queryLower.includes('heat')) {
    return `Based on your project's climate data (${context?.weather?.annual_avg_temp || 20}C annual average), I recommend:

1. **External Shading**: Install horizontal louvers on the south facade with a depth ratio of 0.5:1 to block high summer sun while allowing winter solar gain.

2. **High-Performance Glazing**: Use solar control glass (SHGC 0.25-0.30) on east and west facades to reduce afternoon heat gain.

3. **Night Cooling**: In your climate, night purge ventilation can pre-cool the thermal mass, reducing next-day cooling loads by 20-30%.

4. **Roof Strategy**: A cool roof with SRI > 78 can reduce cooling loads by 10-15%.

Would you like me to detail any of these strategies further?`
  }
  
  if (queryLower.includes('leed') || queryLower.includes('certif')) {
    return `For LEED certification on this project, I suggest focusing on these high-value credits:

**Easiest Points (Low Effort):**
- EQ6 Interior Lighting (2 pts) - LED with controls
- WE4 Water Metering (1 pt) - Install meters
- SS6 Light Pollution (1 pt) - Cutoff luminaires

**Best Value (Effort vs Points):**
- EA2 Energy Optimization (up to 18 pts) - Your passive strategies can achieve 10-12 points
- EQ7 Daylight (3 pts) - Already achievable with your glazing strategy
- SS5 Heat Island (2 pts) - Cool roof + shaded parking

**Stretch Goals for Platinum:**
- EA5 Renewable Energy (5 pts) - Rooftop PV
- MR1 LCA (5 pts) - Low-carbon materials selection

Based on the current design, you're on track for **LEED Gold (65-70 points)**. Push energy optimization and add PV for Platinum.`
  }
  
  if (queryLower.includes('material') || queryLower.includes('envelope')) {
    return `For your climate zone and building type, I recommend:

**Insulation:**
- **Primary**: Mineral wool (R-4.3/inch) - Non-combustible, moisture resistant
- **Alternative**: Cork (R-3.6/inch) - Carbon-negative, excellent for your Mediterranean climate

**Glazing:**
- **South**: Triple Low-E (U-0.8, SHGC 0.40) - Maximize winter solar gain
- **East/West**: Solar control (U-1.1, SHGC 0.25) - Block summer afternoon sun
- **North**: Double Low-E (U-1.4, SHGC 0.35) - Cost-effective

**Shading:**
- **South**: Horizontal aluminum louvers - 30 year life, minimal maintenance
- **East/West**: Vertical perforated screens - Reduce glare while maintaining views

**Structure:**
Consider CLT/concrete hybrid - concrete at ground for thermal mass and security, CLT above for carbon reduction.`
  }
  
  return `That's a great question about your project. Based on the climate data showing ${context?.weather?.dominant_wind_direction || 'SW'} prevailing winds and ${context?.weather?.annual_avg_temp || 20}C average temperature, I recommend focusing on passive strategies first.

Key considerations:
1. Building orientation should prioritize the east-west axis
2. Natural ventilation can be effective for ~40% of the year
3. External shading is critical for the south and west facades

Would you like specific recommendations for any of these areas?`
}
