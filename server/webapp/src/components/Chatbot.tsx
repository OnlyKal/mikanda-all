import { useState, useRef, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { settingsService, type ChatbotFAQItem, type TopicItem } from '@/services/settings';
import { demarcheService, type Category } from '@/services/demarches';
import { useLanguage } from '@/context';
import { HiX } from 'react-icons/hi';
import { BsChatDotsFill, BsRobot } from 'react-icons/bs';
import { IoSend } from 'react-icons/io5';
import { FiClipboard, FiMinus, FiMaximize2, FiMinimize2 } from 'react-icons/fi';

// ── Message types ───────────────────────────────────────────────

interface ChatMessage {
  id: number;
  role: 'bot' | 'user';
  text: string;
  links?: { label: string; to: string }[];
  suggestions?: string[];
  faqItems?: ChatbotFAQItem[];
}

let nextId = 1;

export default function Chatbot() {
  const [open, setOpen] = useState(false);
  const [windowSize, setWindowSize] = useState<'minimized' | 'normal' | 'expanded'>('normal');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [topics, setTopics] = useState<TopicItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [initialized, setInitialized] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { t } = useLanguage();

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Initialize chatbot data when opened
  useEffect(() => {
    if (!open || initialized) return;
    setInitialized(true);

    Promise.all([
      settingsService.getChatbotTopics().then(({ data }) => {
        const list = Array.isArray(data) ? data : [];
        setTopics(list);
      }),
      demarcheService.getCategories().then(({ data }) => {
        const list = Array.isArray(data) ? data : data.results ?? [];
        setCategories(list);
      }),
    ]).catch(() => {});

    // Welcome message
    addBotMessage(
      t('chatbot.welcome'),
      [
        t('chatbot.suggestions.findProcedure'),
        t('chatbot.suggestions.whatDocs'),
        t('chatbot.suggestions.whereSubmit'),
        t('chatbot.suggestions.howMuch'),
      ],
    );
  }, [open, initialized, t]);

  const topicSuggestions = useMemo(() =>
    topics.map(t => t.label),
    [topics],
  );

  function addBotMessage(text: string, suggestions?: string[], links?: { label: string; to: string }[], faqItems?: ChatbotFAQItem[]) {
    setMessages(prev => [
      ...prev,
      { id: nextId++, role: 'bot', text, suggestions, links, faqItems },
    ]);
  }

  function addUserMessage(text: string) {
    setMessages(prev => [...prev, { id: nextId++, role: 'user', text }]);
  }

  // Handle user input
  async function handleSubmit(text?: string) {
    const query = (text ?? input).trim();
    if (!query) return;
    setInput('');
    addUserMessage(query);

    setLoading(true);
    try {
      // Call MIKANDA LLM API
      const aiResponse = await settingsService.chatWithAI(query);

      if (aiResponse.error) {
        throw new Error(aiResponse.error);
      }

      if (aiResponse.textResponse) {
        addBotMessage(
          aiResponse.textResponse,
          [
            t('chatbot.suggestions.findProcedure'),
            t('chatbot.suggestions.whatDocs'),
            t('chatbot.suggestions.whereSubmit'),
          ],
        );
      } else {
        addBotMessage(
          t('chatbot.noExactAnswer'),
          [
            ...topicSuggestions.slice(0, 4),
            t('chatbot.searchProcedure'),
          ],
        );
      }
    } catch {
      // Fallback to local FAQ search if LLM is unavailable
      try {
        const { data } = await settingsService.searchChatbot(query);
        const combined = data && typeof data === 'object' && 'combined' in data ? (data.combined || []) : [];
        if (combined.length > 0) {
          const faqItems = (data as { faq?: ChatbotFAQItem[] }).faq || [];
          if (faqItems.length > 0) {
            addBotMessage(
              t('chatbot.resultsFound', { count: faqItems.length }),
              undefined,
              undefined,
              faqItems,
            );
          } else {
            addBotMessage(t('chatbot.noExactAnswer'), topicSuggestions.slice(0, 4));
          }
        } else {
          addBotMessage(
            t('chatbot.noExactAnswer'),
            [...topicSuggestions.slice(0, 4), t('chatbot.searchProcedure')],
          );
        }
      } catch {
        addBotMessage(
          t('chatbot.error'),
          [t('chatbot.retry'), t('chatbot.home')],
        );
      }
    } finally {
      setLoading(false);
    }
  }

  // Handle suggestion clicks
  async function handleSuggestion(suggestion: string) {
    const clean = suggestion.replace(/^[^\w\s]/u, '').trim();

    if (clean === t('chatbot.searchProcedure') || clean === t('chatbot.findProcedure')) {
      addUserMessage(suggestion);
      if (categories.length > 0) {
        addBotMessage(
          t('chatbot.availableCategories'),
          undefined,
          categories.map(c => ({ label: c.display_name, to: `/categories/${c.id}` })),
        );
      } else {
        addBotMessage(
          t('chatbot.exploreAllProcedures'),
          undefined,
          [{ label: t('chatbot.viewAllProcedures'), to: '/demarches' }],
        );
      }
      return;
    }

    if (clean === t('chatbot.home')) {
      addUserMessage(suggestion);
      addBotMessage(
        t('chatbot.howCanIHelp'),
        [t('chatbot.findProcedure'), t('chatbot.whatDocs'), t('chatbot.whereSubmit'), t('chatbot.howMuch')],
      );
      return;
    }

    // Check if it matches a topic
    const matchedTopic = topics.find(t => clean.includes(t.label));
    if (matchedTopic) {
      addUserMessage(suggestion);
      setLoading(true);
      try {
        const { data } = await settingsService.getChatbotFAQs({ topic: matchedTopic.value });
        const items = Array.isArray(data) ? data : [];
        if (items.length > 0) {
          addBotMessage(
            t('chatbot.topicQuestions', { topic: matchedTopic.label, count: items.length }),
            undefined,
            undefined,
            items,
          );
        } else {
          addBotMessage(t('chatbot.noQuestionsForTopic'), topicSuggestions);
        }
      } catch {
        addBotMessage(t('chatbot.loadingError'), [t('chatbot.retry')]);
      } finally {
        setLoading(false);
      }
      return;
    }

    // Default: search
    await handleSubmit(suggestion);
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  }

  return (
    <>
      {/* ═══ Floating button ═══ */}
      <button
        className={`chatbot-fab ${open ? 'chatbot-fab-open' : ''}`}
        onClick={() => setOpen(!open)}
        aria-label={open ? t('chatbot.closeAssistant') : t('chatbot.openAssistant')}
      >
        {open ? <HiX size={22} /> : <BsChatDotsFill size={22} />}
      </button>

      {/* ═══ Chat window ═══ */}
      {open && (
        <div className={`chatbot-window chatbot-${windowSize}`}>
          {/* Header */}
          <div className="chatbot-header" onClick={() => windowSize === 'minimized' && setWindowSize('normal')} style={windowSize === 'minimized' ? { cursor: 'pointer' } : undefined}>
            <div className="chatbot-header-info">
              <span className="chatbot-avatar"><BsRobot size={18} /></span>
              <div>
                <strong>{t('chatbot.assistantName')}</strong>
                {windowSize !== 'minimized' && <small>{t('chatbot.online')}</small>}
              </div>
            </div>
            <div className="chatbot-header-actions">
              <button className="chatbot-close" onClick={(e) => { e.stopPropagation(); setWindowSize(windowSize === 'minimized' ? 'normal' : 'minimized'); }} title={windowSize === 'minimized' ? 'Restaurer' : 'Réduire'}>
                <FiMinus size={16} />
              </button>
              <button className="chatbot-close" onClick={(e) => { e.stopPropagation(); setWindowSize(windowSize === 'expanded' ? 'normal' : 'expanded'); }} title={windowSize === 'expanded' ? 'Taille normale' : 'Agrandir'}>
                {windowSize === 'expanded' ? <FiMinimize2 size={16} /> : <FiMaximize2 size={16} />}
              </button>
              <button className="chatbot-close" onClick={(e) => { e.stopPropagation(); setOpen(false); setWindowSize('normal'); }}><HiX size={18} /></button>
            </div>
          </div>

          {/* Messages */}
          <div className="chatbot-messages">
            {messages.map(msg => (
              <div key={msg.id} className={`chatbot-msg chatbot-msg-${msg.role}`}>
                {msg.role === 'bot' && <span className="chatbot-msg-avatar"><BsRobot size={16} /></span>}
                <div className="chatbot-msg-content">
                  <p>{msg.text}</p>

                  {/* FAQ items */}
                  {msg.faqItems && msg.faqItems.length > 0 && (
                    <div className="chatbot-faq-list">
                      {msg.faqItems.map(faq => (
                        <details key={faq.id} className="chatbot-faq-item">
                          <summary>{faq.display_question}</summary>
                          <p>{faq.display_answer}</p>
                          {faq.demarche_id && (
                            <Link to={`/demarches/${faq.demarche_id}`} className="chatbot-faq-link" onClick={() => setOpen(false)}>
                              <FiClipboard /> {faq.demarche_title || t('chatbot.viewProcedure')} →
                            </Link>
                          )}
                        </details>
                      ))}
                    </div>
                  )}

                  {/* Links */}
                  {msg.links && msg.links.length > 0 && (
                    <div className="chatbot-links">
                      {msg.links.map((link, i) => (
                        <Link key={i} to={link.to} className="chatbot-link" onClick={() => setOpen(false)}>
                          {link.label} →
                        </Link>
                      ))}
                    </div>
                  )}

                  {/* Suggestions */}
                  {msg.suggestions && msg.suggestions.length > 0 && (
                    <div className="chatbot-suggestions">
                      {msg.suggestions.map((s, i) => (
                        <button key={i} className="chatbot-suggestion" onClick={() => handleSuggestion(s)}>
                          {s}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {loading && (
              <div className="chatbot-msg chatbot-msg-bot">
                <span className="chatbot-msg-avatar"><BsRobot size={16} /></span>
                <div className="chatbot-msg-content chatbot-typing">
                  <span /><span /><span />
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="chatbot-input">
            <input
              type="text"
              placeholder={t('chatbot.askQuestion')}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={loading}
            />
            <button onClick={() => handleSubmit()} disabled={loading || !input.trim()}>
              <IoSend size={18} color="currentColor" />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
