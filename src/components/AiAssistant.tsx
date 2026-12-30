import React, { useState, useRef, useEffect } from 'react';
import { Send, Key } from 'lucide-react';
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
      content: 'Ask any Class 12 practical chemistry question, or enter a bench command such as "test for lead", "brown ring test", or "heat the vessel".',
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
        content: 'Transcript cleared. Ask a Class 12 chemistry question or run a bench command.',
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

    setMessages(prev => [...prev, { role: 'user', content: textToSend }]);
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
          ? `Executed ${parsed.action.toUpperCase()} using ${chemNames}.`
          : `Executed ${parsed.action.toUpperCase()} on the active vessel.`;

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
        content: 'Could not process that request. Check your connection or API settings.'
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
        padding: '14px 16px',
        background: 'var(--bg-surface)',
        overflow: 'hidden'
      }}
    >
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', paddingBottom: '10px', borderBottom: '1px solid var(--border-subtle)' }}>
        <div>
          <h2 className="section-label">Lab Reference</h2>
          <span style={{ fontSize: '11px', color: apiKey ? 'var(--safe)' : 'var(--text-muted)' }}>
            {apiKey ? `Connected: ${apiProvider === 'gemini' ? 'Gemini 2.5 Flash' : 'GPT-4o mini'}` : 'Local NCERT manual index'}
          </span>
        </div>
        <div style={{ display: 'flex', gap: '4px' }}>
          <button
            onClick={clearChat}
            className="preset-btn"
            style={{ fontSize: '11px', padding: '4px 8px' }}
          >
            Clear
          </button>
          <button
            onClick={() => setShowConfig(!showConfig)}
            className="preset-btn"
            style={{
              fontSize: '11px',
              padding: '4px 8px',
              borderColor: showConfig ? 'var(--accent-border)' : 'var(--border-subtle)',
              color: showConfig ? 'var(--accent)' : 'var(--text-secondary)'
            }}
            title="Configure optional API key"
          >
            <Key size={11} /> Key
          </button>
        </div>
      </div>

      {/* API Config */}
      {showConfig && (
        <div
          style={{
            background: 'var(--bg-well)',
            border: '1px solid var(--border-subtle)',
            borderRadius: '4px',
            padding: '11px',
            marginBottom: '12px',
            display: 'flex',
            flexDirection: 'column',
            gap: '9px'
          }}
        >
          <span className="section-label">Optional LLM API Key</span>
          <div style={{ display: 'flex', gap: '14px', fontSize: '12px', color: 'var(--text-secondary)' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '5px', cursor: 'pointer' }}>
              <input
                type="radio"
                name="provider"
                checked={apiProvider === 'openai'}
                onChange={() => setApiProvider('openai')}
                style={{ accentColor: 'var(--accent)', padding: 0 }}
              />
              OpenAI
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: '5px', cursor: 'pointer' }}>
              <input
                type="radio"
                name="provider"
                checked={apiProvider === 'gemini'}
                onChange={() => setApiProvider('gemini')}
                style={{ accentColor: 'var(--accent)', padding: 0 }}
              />
              Gemini 2.5 Flash
            </label>
          </div>
          <input
            type="password"
            placeholder={apiProvider === 'openai' ? 'sk-...' : 'AIzaSy...'}
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            style={{ fontSize: '12px', padding: '6px 9px' }}
          />
          <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end' }}>
            {apiKey && (
              <button
                onClick={clearApiKey}
                className="btn-danger-soft"
                style={{ fontSize: '11px', padding: '4px 8px', marginRight: 'auto' }}
              >
                Remove
              </button>
            )}
            <button onClick={() => setShowConfig(false)} className="preset-btn" style={{ padding: '4px 9px' }}>
              Cancel
            </button>
            <button onClick={() => saveApiKey(apiKey, apiProvider)} className="btn-primary" style={{ fontSize: '11.5px', padding: '4px 10px' }}>
              Save
            </button>
          </div>
          <span style={{ fontSize: '10.5px', color: 'var(--text-muted)' }}>
            Stored only in browser localStorage. Leave empty for offline retrieval.
          </span>
        </div>
      )}

      {/* Transcript */}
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
              maxWidth: msg.role === 'user' ? '85%' : '100%',
              display: 'flex',
              flexDirection: 'column',
              gap: '5px'
            }}
          >
            <span
              style={{
                fontSize: '10px',
                fontFamily: 'var(--mono)',
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
                color: 'var(--text-faint)',
                alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start'
              }}
            >
              {msg.role === 'user' ? 'You' : 'Manual'}
            </span>
            <div
              style={{
                padding: msg.role === 'user' ? '7px 11px' : '9px 11px',
                borderRadius: '4px',
                background: msg.role === 'user' ? 'var(--bg-subtle)' : 'var(--bg-well)',
                border: `1px solid ${msg.role === 'user' ? 'var(--border-strong)' : 'var(--border-subtle)'}`,
                borderLeft: msg.actionResult ? '2px solid var(--safe)' : undefined,
                fontSize: '12.5px',
                lineHeight: 1.55,
                color: 'var(--text-primary)',
                whiteSpace: 'pre-wrap'
              }}
            >
              {msg.content}
            </div>

            {msg.citations && msg.citations.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', paddingLeft: '8px', borderLeft: '1.5px solid var(--border-strong)' }}>
                {msg.citations.map((cite, idx) => (
                  <span key={idx} style={{ fontSize: '10.5px', color: 'var(--text-muted)' }}>
                    Source: {cite}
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
                    style={{ fontSize: '11px', padding: '3px 7px', textAlign: 'left' }}
                  >
                    {sug}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
        {loading && (
          <span style={{ fontSize: '11.5px', fontFamily: 'var(--mono)', color: 'var(--text-muted)' }}>
            Searching manual...
          </span>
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
          gap: '6px',
          borderTop: '1px solid var(--border-subtle)',
          paddingTop: '10px'
        }}
      >
        <input
          type="text"
          placeholder="Ask a question or enter a command"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          style={{ flex: 1, fontSize: '12.5px' }}
        />
        <button
          type="submit"
          className="btn-primary"
          style={{ padding: '7px 11px', flexShrink: 0 }}
          disabled={loading}
          aria-label="Send message"
        >
          <Send size={13} />
        </button>
      </form>
    </div>
  );
};
