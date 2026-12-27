import React, { useState, useRef, useEffect } from 'react';
import { MessageSquare, Send, BookOpen, Key, AlertCircle, Play, Trash2 } from 'lucide-react';
import { searchKnowledgeBase, getLiveAiResponse } from '../services/ragService';
import { parseNaturalLanguageInput } from '../services/nlpParser';
import type { ParseResult } from '../services/nlpParser';
import { CHEMICAL_DATABASE } from '../services/chemicalDb';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  citations?: string[];
  suggestions?: string[];
  actionResult?: ParseResult;
}

interface AiAssistantProps {
  onExecuteCommand?: (command: ParseResult) => string | void;
}

export const AiAssistant: React.FC<AiAssistantProps> = ({ onExecuteCommand }) => {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content: 'Ask any Class 12 practical chemistry question, or type a command such as "test for lead", "brown ring test", or "heat the vessel".',
      suggestions: [
        'How do I test for Lead (Pb2+) ions?',
        'Test for nickel',
        'Why do we heat oxalic acid in KMnO4 titration?',
        'Brown ring test'
      ]
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const [apiKey, setApiKey] = useState(() => localStorage.getItem('chem_assistant_api_key') || '');
  const [apiProvider, setApiProvider] = useState<'openai' | 'gemini'>(() =>
    (localStorage.getItem('chem_assistant_api_provider') as 'openai' | 'gemini') || 'openai'
  );
  const [showConfig, setShowConfig] = useState(false);

  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const saveApiKey = (key: string, provider: 'openai' | 'gemini') => {
    const trimmed = key.trim();
    if (trimmed) {
      localStorage.setItem('chem_assistant_api_key', trimmed);
    } else {
      localStorage.removeItem('chem_assistant_api_key');
    }
    localStorage.setItem('chem_assistant_api_provider', provider);
    setApiKey(trimmed);
    setApiProvider(provider);
    setShowConfig(false);
  };

  const clearApiKey = () => {
    localStorage.removeItem('chem_assistant_api_key');
    setApiKey('');
    setShowConfig(false);
  };

  const clearChat = () => {
    setMessages([
      {
        role: 'assistant',
        content: 'Chat cleared. Ask a Class 12 chemistry question or run a lab command.',
        suggestions: [
          'How do I test for Lead (Pb2+) ions?',
          'Test for nickel',
          'Why do we heat oxalic acid in KMnO4 titration?',
          'Brown ring test'
        ]
      }
    ]);
  };

  const handleSend = async (textToSend: string) => {
    if (!textToSend.trim()) return;

    const userMessage: Message = { role: 'user', content: textToSend };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    try {
      const parsed = parseNaturalLanguageInput(textToSend);

      if (parsed.clarificationNeeded) {
        setMessages(prev => [...prev, {
          role: 'assistant',
          content: parsed.clarificationNeeded || 'Could you clarify which chemical you mean?'
        }]);
        return;
      }

      if (parsed.queryType === 'action' && parsed.confidence >= 0.8 && onExecuteCommand) {
        const feedback = onExecuteCommand(parsed);
        const chemNames = parsed.chemicals
          .map(id => CHEMICAL_DATABASE[id]?.name || id)
          .join(', ');
        const defaultReply = chemNames
          ? `Executed ${parsed.action.toUpperCase()} on the lab bench using: ${chemNames}.`
          : `Executed ${parsed.action.toUpperCase()} command on the lab bench.`;

        setMessages(prev => [...prev, {
          role: 'assistant',
          content: (feedback || defaultReply).replace(/\*\*/g, ''),
          actionResult: parsed,
          suggestions: ['Explain this observation', 'Clean vessel']
        }]);
        return;
      }

      let responseContent = '';
      let citations: string[] = [];
      let suggestions: string[] = [];

      if (apiKey) {
        responseContent = await getLiveAiResponse(
          textToSend,
          messages.map(m => ({ role: m.role, content: m.content })),
          apiKey,
          apiProvider
        );
        const localDoc = searchKnowledgeBase(textToSend);
        citations = localDoc.citations;
        suggestions = localDoc.suggestedQuestions;
      } else {
        const localResult = searchKnowledgeBase(textToSend);
        responseContent = localResult.answer;
        citations = localResult.citations;
        suggestions = localResult.suggestedQuestions;
      }

      setMessages(prev => [...prev, {
        role: 'assistant',
        content: responseContent,
        citations,
        suggestions
      }]);
    } catch (e) {
      console.error(e);
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: 'I encountered an error processing your query. Please check your internet connection or API settings.'
      }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        padding: '16px',
        background: 'var(--bg-surface)',
        overflow: 'hidden'
      }}
    >
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', paddingBottom: '10px', borderBottom: '1px solid var(--border-subtle)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <MessageSquare size={18} style={{ color: 'var(--primary)' }} />
          <div>
            <h2 style={{ fontSize: '14.5px', fontWeight: 600, color: 'var(--text-primary)', lineHeight: 1.2 }}>
              Lab Assistant
            </h2>
            <span style={{ fontSize: '10.5px', color: apiKey ? 'var(--safe)' : 'var(--text-muted)', fontWeight: 500 }}>
              {apiKey ? `Live: ${apiProvider === 'gemini' ? 'Gemini 2.5 Flash' : 'GPT-4o mini'}` : 'Offline NCERT Index'}
            </span>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '6px' }}>
          <button
            onClick={clearChat}
            className="btn-secondary"
            style={{ padding: '6px', borderRadius: '6px', color: 'var(--text-muted)' }}
            title="Clear Chat History"
            aria-label="Clear chat history"
          >
            <Trash2 size={14} />
          </button>
          <button
            onClick={() => setShowConfig(!showConfig)}
            style={{
              padding: '6px',
              borderRadius: '6px',
              background: showConfig ? 'var(--primary-tint)' : 'var(--bg-subtle)',
              border: `1px solid ${showConfig ? 'var(--primary-border)' : 'var(--border-subtle)'}`,
              color: showConfig ? 'var(--primary)' : 'var(--text-muted)'
            }}
            title="Configure API Keys"
            aria-label="Configure API keys"
          >
            <Key size={14} />
          </button>
        </div>
      </div>

      {/* API Config Drawer */}
      {showConfig && (
        <div
          style={{
            background: 'var(--bg-main)',
            border: '1px solid var(--border-subtle)',
            borderRadius: '8px',
            padding: '12px',
            marginBottom: '12px',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px'
          }}
        >
          <span className="section-label">Optional LLM Provider</span>
          <div style={{ display: 'flex', gap: '14px', fontSize: '12px', color: 'var(--text-secondary)' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '5px', cursor: 'pointer' }}>
              <input
                type="radio"
                name="provider"
                checked={apiProvider === 'openai'}
                onChange={() => setApiProvider('openai')}
                style={{ accentColor: 'var(--primary)', padding: 0, boxShadow: 'none' }}
              />
              OpenAI (GPT-4o mini)
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: '5px', cursor: 'pointer' }}>
              <input
                type="radio"
                name="provider"
                checked={apiProvider === 'gemini'}
                onChange={() => setApiProvider('gemini')}
                style={{ accentColor: 'var(--primary)', padding: 0, boxShadow: 'none' }}
              />
              Gemini 2.5 Flash
            </label>
          </div>
          <input
            type="password"
            placeholder={apiProvider === 'openai' ? 'sk-...' : 'AIzaSy...'}
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            style={{ fontSize: '12px', padding: '7px 10px' }}
          />
          <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end' }}>
            {apiKey && (
              <button
                onClick={clearApiKey}
                className="btn-danger-soft"
                style={{ fontSize: '11.5px', padding: '4px 9px', marginRight: 'auto' }}
              >
                Clear Key
              </button>
            )}
            <button
              onClick={() => setShowConfig(false)}
              className="btn-secondary"
              style={{ fontSize: '11.5px', padding: '4px 10px' }}
            >
              Cancel
            </button>
            <button
              onClick={() => saveApiKey(apiKey, apiProvider)}
              className="btn-primary"
              style={{ fontSize: '11.5px', padding: '4px 10px' }}
            >
              Save
            </button>
          </div>
          <span style={{ fontSize: '10.5px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <AlertCircle size={11} /> Saved locally in your browser. Leave blank for offline retrieval.
          </span>
        </div>
      )}

      {/* Messages */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
          paddingRight: '2px',
          marginBottom: '12px'
        }}
      >
        {messages.map((msg, index) => (
          <div
            key={index}
            style={{
              alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
              maxWidth: '90%',
              display: 'flex',
              flexDirection: 'column',
              gap: '5px'
            }}
          >
            <div
              style={{
                padding: '10px 12px',
                borderRadius: '8px',
                background: msg.role === 'user' ? 'var(--primary)' : 'var(--bg-main)',
                border: `1px solid ${msg.role === 'user' ? 'var(--primary)' : 'var(--border-subtle)'}`,
                fontSize: '13px',
                lineHeight: 1.5,
                color: msg.role === 'user' ? '#ffffff' : 'var(--text-primary)',
                whiteSpace: 'pre-wrap'
              }}
            >
              {msg.content}
            </div>

            {msg.actionResult && (
              <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                <span
                  style={{
                    fontSize: '10px',
                    color: 'var(--safe)',
                    background: 'var(--safe-tint)',
                    border: '1px solid var(--safe-border)',
                    padding: '2px 7px',
                    borderRadius: '5px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    textTransform: 'uppercase',
                    fontWeight: 600
                  }}
                >
                  <Play size={9} /> Action: {msg.actionResult.action}
                </span>
              </div>
            )}

            {msg.citations && msg.citations.length > 0 && (
              <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                {msg.citations.map((cite, idx) => (
                  <span
                    key={idx}
                    style={{
                      fontSize: '10.5px',
                      color: 'var(--text-secondary)',
                      background: 'var(--bg-subtle)',
                      border: '1px solid var(--border-subtle)',
                      padding: '2px 7px',
                      borderRadius: '5px',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px'
                    }}
                  >
                    <BookOpen size={10} style={{ color: 'var(--primary)' }} /> {cite}
                  </span>
                ))}
              </div>
            )}

            {msg.suggestions && msg.suggestions.length > 0 && (
              <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap', marginTop: '2px' }}>
                {msg.suggestions.map((sug, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleSend(sug)}
                    className="preset-btn"
                    style={{ fontSize: '11.5px', padding: '4px 8px', textAlign: 'left' }}
                  >
                    {sug}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
        {loading && (
          <div style={{ alignSelf: 'flex-start', padding: '8px 12px', borderRadius: '8px', background: 'var(--bg-main)', border: '1px solid var(--border-subtle)' }}>
            <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Searching lab manual...</span>
          </div>
        )}
        <div ref={chatEndRef} />
      </div>

      {/* Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend(input);
        }}
        style={{
          display: 'flex',
          gap: '8px',
          borderTop: '1px solid var(--border-subtle)',
          paddingTop: '12px'
        }}
      >
        <input
          type="text"
          placeholder="Ask a question or type a command..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          style={{ flex: 1, fontSize: '13px', background: 'var(--bg-main)' }}
        />
        <button
          type="submit"
          className="btn-primary"
          style={{ padding: '8px 12px', flexShrink: 0 }}
          disabled={loading}
          aria-label="Send message"
        >
          <Send size={15} />
        </button>
      </form>
    </div>
  );
};
