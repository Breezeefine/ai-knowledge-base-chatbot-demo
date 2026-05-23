import {
  Activity,
  Bot,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  Database,
  FileSearch,
  FileText,
  Gauge,
  MessageSquareText,
  Plus,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Upload,
  UserRound,
  Zap,
} from "lucide-react";
import { ChangeEvent, FormEvent, useMemo, useRef, useState } from "react";

type DocumentCategory = "Support" | "Billing" | "Product" | "Operations";

type KnowledgeDocument = {
  id: string;
  title: string;
  category: DocumentCategory;
  updatedAt: string;
  owner: string;
  excerpt: string;
  tags: string[];
};

type ChatSource = {
  title: string;
  excerpt: string;
  relevance: number;
};

type Message = {
  id: string;
  role: "assistant" | "user";
  content: string;
  sources?: ChatSource[];
  confidence?: number;
  action?: string;
};

const starterDocuments: KnowledgeDocument[] = [
  {
    id: "doc-onboarding",
    title: "Customer onboarding workflow",
    category: "Support",
    updatedAt: "May 18, 2026",
    owner: "Support Ops",
    excerpt:
      "New customers receive a welcome email, workspace invitation, product checklist, and a 20 minute setup call. Enterprise accounts also receive a dedicated onboarding owner.",
    tags: ["onboarding", "setup", "enterprise"],
  },
  {
    id: "doc-refunds",
    title: "Refund and billing policy",
    category: "Billing",
    updatedAt: "May 10, 2026",
    owner: "Finance",
    excerpt:
      "Monthly subscriptions can be refunded within 14 days when usage is below 25 percent of plan limits. Annual plans require finance approval and a cancellation reason.",
    tags: ["refund", "billing", "subscription"],
  },
  {
    id: "doc-security",
    title: "Data security overview",
    category: "Operations",
    updatedAt: "May 3, 2026",
    owner: "Engineering",
    excerpt:
      "Customer files are encrypted at rest, retained according to workspace policy, and never used for model training. Admins can request deletion from the compliance queue.",
    tags: ["security", "privacy", "compliance"],
  },
  {
    id: "doc-integrations",
    title: "Supported integrations",
    category: "Product",
    updatedAt: "Apr 29, 2026",
    owner: "Product",
    excerpt:
      "The platform supports Slack alerts, Google Sheets exports, Airtable sync, HubSpot lead routing, and webhook based API workflows for custom integrations.",
    tags: ["integrations", "slack", "sheets", "api"],
  },
  {
    id: "doc-escalation",
    title: "Support escalation rules",
    category: "Support",
    updatedAt: "Apr 20, 2026",
    owner: "Support Ops",
    excerpt:
      "Billing disputes, security questions, account access issues, and enterprise onboarding blockers should be escalated to the right owner with source notes attached.",
    tags: ["support", "escalation", "routing"],
  },
];

const exampleQuestions = [
  "Can a monthly customer get a refund?",
  "What happens during enterprise onboarding?",
  "Which integrations are supported?",
  "How should a security deletion request be handled?",
];

const categoryStyles: Record<DocumentCategory, string> = {
  Support: "category support",
  Billing: "category billing",
  Product: "category product",
  Operations: "category operations",
};

function normalizeText(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9\s]/g, " ");
}

function tokenize(value: string) {
  return normalizeText(value)
    .split(/\s+/)
    .filter((word) => word.length > 2);
}

function findSources(question: string, documents: KnowledgeDocument[]) {
  const terms = tokenize(question);
  const scored = documents
    .map((doc) => {
      const haystack = normalizeText(`${doc.title} ${doc.excerpt} ${doc.tags.join(" ")}`);
      const score = terms.reduce((total, term) => total + (haystack.includes(term) ? 1 : 0), 0);
      const relevance = Math.min(98, Math.max(48, Math.round((score / Math.max(terms.length, 1)) * 100)));

      return { doc, score, relevance };
    })
    .sort((a, b) => b.score - a.score || b.relevance - a.relevance);

  const topMatches = scored.filter((item) => item.score > 0).slice(0, 3);
  const fallback = scored.slice(0, 2);
  const selected = topMatches.length > 0 ? topMatches : fallback;

  return selected.map<ChatSource>(({ doc, relevance }) => ({
    title: doc.title,
    excerpt: doc.excerpt,
    relevance,
  }));
}

function composeAnswer(question: string, sources: ChatSource[]) {
  const lowerQuestion = question.toLowerCase();
  const joinedSources = sources.map((source) => source.excerpt).join(" ");

  if (lowerQuestion.includes("refund") || lowerQuestion.includes("billing")) {
    return {
      content:
        "Yes. A monthly customer can usually receive a refund within 14 days when usage is below 25 percent of plan limits. If the request involves an annual plan, finance approval and a cancellation reason are required.",
      action: "Create a billing review task and attach the subscription usage snapshot.",
      confidence: 91,
    };
  }

  if (lowerQuestion.includes("onboarding") || lowerQuestion.includes("enterprise")) {
    return {
      content:
        "Enterprise onboarding includes the standard welcome email, workspace invitation, product checklist, and setup call. The enterprise path also assigns a dedicated onboarding owner to remove blockers and coordinate next steps.",
      action: "Route the account to Support Ops and schedule the setup call.",
      confidence: 93,
    };
  }

  if (lowerQuestion.includes("integration") || lowerQuestion.includes("slack") || lowerQuestion.includes("api")) {
    return {
      content:
        "Supported integrations include Slack alerts, Google Sheets exports, Airtable sync, HubSpot lead routing, and webhook based API workflows. Custom integrations can be handled through REST APIs and webhook events.",
      action: "Collect the target app, trigger event, destination fields, and expected failure handling.",
      confidence: 89,
    };
  }

  if (lowerQuestion.includes("security") || lowerQuestion.includes("deletion") || lowerQuestion.includes("privacy")) {
    return {
      content:
        "Security or deletion requests should be escalated with source notes. Customer files are encrypted at rest, retained according to workspace policy, and deletion requests should be sent to the compliance queue.",
      action: "Open a compliance queue item and include customer, workspace, file IDs, and request reason.",
      confidence: 88,
    };
  }

  return {
    content: `Based on the indexed knowledge base, the best available answer is: ${joinedSources} The assistant would normally use these retrieved sources to produce a more specific response for the customer's request.`,
    action: "Review the cited sources and confirm whether a human owner should be assigned.",
    confidence: 76,
  };
}

function createId(prefix: string) {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

export function App() {
  const [documents, setDocuments] = useState(starterDocuments);
  const [selectedCategory, setSelectedCategory] = useState<DocumentCategory | "All">("All");
  const [query, setQuery] = useState("");
  const [draft, setDraft] = useState("");
  const [isThinking, setIsThinking] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome-message",
      role: "assistant",
      content:
        "Ask a support, billing, product, or operations question. I will search the sample knowledge base and return a grounded mock answer with sources.",
      sources: [
        {
          title: "Customer onboarding workflow",
          excerpt: "Sample sources appear here after the assistant retrieves relevant documents.",
          relevance: 84,
        },
      ],
      confidence: 84,
      action: "Try one of the example questions or upload a text file.",
    },
  ]);

  const filteredDocuments = useMemo(() => {
    return documents.filter((doc) => {
      const categoryMatch = selectedCategory === "All" || doc.category === selectedCategory;
      const searchMatch =
        query.trim().length === 0 ||
        normalizeText(`${doc.title} ${doc.excerpt} ${doc.tags.join(" ")}`).includes(normalizeText(query.trim()));

      return categoryMatch && searchMatch;
    });
  }, [documents, query, selectedCategory]);

  const lastAssistantMessage = [...messages].reverse().find((message) => message.role === "assistant");
  const categories: Array<DocumentCategory | "All"> = ["All", "Support", "Billing", "Product", "Operations"];

  function askQuestion(question: string) {
    const trimmed = question.trim();
    if (!trimmed || isThinking) {
      return;
    }

    const userMessage: Message = {
      id: createId("user"),
      role: "user",
      content: trimmed,
    };

    setMessages((current) => [...current, userMessage]);
    setDraft("");
    setIsThinking(true);

    window.setTimeout(() => {
      const sources = findSources(trimmed, documents);
      const answer = composeAnswer(trimmed, sources);
      const assistantMessage: Message = {
        id: createId("assistant"),
        role: "assistant",
        content: answer.content,
        sources,
        confidence: answer.confidence,
        action: answer.action,
      };

      setMessages((current) => [...current, assistantMessage]);
      setIsThinking(false);
    }, 650);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    askQuestion(draft);
  }

  function handleFileUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? "").trim();
      const excerpt =
        text.length > 220
          ? `${text.slice(0, 220).replace(/\s+/g, " ")}...`
          : text || "Uploaded document did not contain readable text.";

      const uploadedDoc: KnowledgeDocument = {
        id: createId("uploaded-doc"),
        title: file.name.replace(/\.[^.]+$/, "") || "Uploaded document",
        category: "Operations",
        updatedAt: "Just now",
        owner: "Uploaded",
        excerpt,
        tags: ["uploaded", "parsed", "knowledge"],
      };

      setDocuments((current) => [uploadedDoc, ...current]);
      setSelectedCategory("All");
      setQuery("");
      setMessages((current) => [
        ...current,
        {
          id: createId("assistant"),
          role: "assistant",
          content: `I parsed "${file.name}" and added it to the searchable knowledge base. You can now ask questions against the uploaded content.`,
          sources: [
            {
              title: uploadedDoc.title,
              excerpt: uploadedDoc.excerpt,
              relevance: 96,
            },
          ],
          confidence: 96,
          action: "Ask a question that references the uploaded document.",
        },
      ]);
    };
    reader.readAsText(file);
    event.target.value = "";
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand-block">
          <div className="brand-icon">
            <Bot size={22} aria-hidden="true" />
          </div>
          <div>
            <p className="eyebrow">Portfolio demo</p>
            <h1>AI Knowledge Base Chatbot</h1>
          </div>
        </div>
        <div className="topbar-metrics" aria-label="Demo metrics">
          <span>
            <Database size={16} aria-hidden="true" />
            {documents.length} docs indexed
          </span>
          <span>
            <Activity size={16} aria-hidden="true" />
            Mock AI response
          </span>
          <span>
            <ShieldCheck size={16} aria-hidden="true" />
            API-key safe
          </span>
        </div>
      </header>

      <main className="workspace">
        <aside className="knowledge-panel" aria-label="Knowledge base">
          <section className="panel-section compact">
            <div className="section-heading">
              <div>
                <p className="eyebrow">Knowledge base</p>
                <h2>Source documents</h2>
              </div>
              <button className="icon-button" type="button" onClick={() => fileInputRef.current?.click()} aria-label="Upload document">
                <Upload size={18} aria-hidden="true" />
              </button>
              <input ref={fileInputRef} className="hidden-input" type="file" accept=".txt,.md,.csv" onChange={handleFileUpload} />
            </div>

            <label className="search-box">
              <Search size={16} aria-hidden="true" />
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search indexed content" />
            </label>

            <div className="category-tabs" aria-label="Document categories">
              {categories.map((category) => (
                <button
                  key={category}
                  className={selectedCategory === category ? "active" : ""}
                  type="button"
                  onClick={() => setSelectedCategory(category)}
                >
                  {category}
                </button>
              ))}
            </div>
          </section>

          <section className="document-list" aria-label="Indexed documents">
            {filteredDocuments.map((doc) => (
              <article className="document-card" key={doc.id}>
                <div className="doc-card-header">
                  <span className={categoryStyles[doc.category]}>{doc.category}</span>
                  <span className="doc-date">{doc.updatedAt}</span>
                </div>
                <h3>{doc.title}</h3>
                <p>{doc.excerpt}</p>
                <div className="doc-footer">
                  <span>
                    <FileText size={14} aria-hidden="true" />
                    {doc.owner}
                  </span>
                  <span>{doc.tags.slice(0, 2).join(", ")}</span>
                </div>
              </article>
            ))}
          </section>
        </aside>

        <section className="chat-panel" aria-label="Chat assistant">
          <div className="chat-header">
            <div>
              <p className="eyebrow">Customer support assistant</p>
              <h2>Ask questions from indexed content</h2>
            </div>
            <div className="status-pill">
              <Zap size={15} aria-hidden="true" />
              Ready
            </div>
          </div>

          <div className="example-strip" aria-label="Example questions">
            {exampleQuestions.map((question) => (
              <button key={question} type="button" onClick={() => askQuestion(question)}>
                <Plus size={14} aria-hidden="true" />
                {question}
              </button>
            ))}
          </div>

          <div className="conversation" aria-live="polite">
            {messages.map((message) => (
              <article key={message.id} className={`message ${message.role}`}>
                <div className="avatar" aria-hidden="true">
                  {message.role === "assistant" ? <Bot size={18} /> : <UserRound size={18} />}
                </div>
                <div className="message-body">
                  <p>{message.content}</p>
                  {message.role === "assistant" && message.sources && (
                    <div className="answer-evidence">
                      <div className="evidence-header">
                        <span>
                          <Gauge size={15} aria-hidden="true" />
                          Confidence {message.confidence}%
                        </span>
                        <span>
                          <FileSearch size={15} aria-hidden="true" />
                          {message.sources.length} sources
                        </span>
                      </div>
                      <div className="source-list">
                        {message.sources.map((source) => (
                          <div className="source-row" key={`${message.id}-${source.title}`}>
                            <div>
                              <strong>{source.title}</strong>
                              <p>{source.excerpt}</p>
                            </div>
                            <span>{source.relevance}%</span>
                          </div>
                        ))}
                      </div>
                      {message.action && (
                        <div className="recommended-action">
                          <ClipboardList size={16} aria-hidden="true" />
                          <span>{message.action}</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </article>
            ))}
            {isThinking && (
              <article className="message assistant">
                <div className="avatar" aria-hidden="true">
                  <Bot size={18} />
                </div>
                <div className="message-body loading-message">
                  <span />
                  <span />
                  <span />
                  Searching knowledge base
                </div>
              </article>
            )}
          </div>

          <form className="composer" onSubmit={handleSubmit}>
            <MessageSquareText size={18} aria-hidden="true" />
            <input value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Ask about refunds, onboarding, integrations, or security..." />
            <button type="submit" disabled={!draft.trim() || isThinking} aria-label="Send question">
              <Send size={18} aria-hidden="true" />
            </button>
          </form>
        </section>

        <aside className="insight-panel" aria-label="Answer details">
          <section className="panel-section">
            <p className="eyebrow">Retrieval trace</p>
            <h2>Latest answer context</h2>
            <div className="trace-list">
              {(lastAssistantMessage?.sources ?? []).map((source, index) => (
                <div className="trace-item" key={`${source.title}-${index}`}>
                  <span>{index + 1}</span>
                  <div>
                    <strong>{source.title}</strong>
                    <p>{source.relevance}% source match</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="panel-section">
            <p className="eyebrow">Workflow</p>
            <h2>How this would connect to OpenAI</h2>
            <ol className="workflow-list">
              <li>
                <CheckCircle2 size={16} aria-hidden="true" />
                Parse uploaded docs and FAQ content
              </li>
              <li>
                <CheckCircle2 size={16} aria-hidden="true" />
                Retrieve relevant passages for each question
              </li>
              <li>
                <CheckCircle2 size={16} aria-hidden="true" />
                Send context to an AI model from a secure backend
              </li>
              <li>
                <CheckCircle2 size={16} aria-hidden="true" />
                Return answer, sources, confidence, and next action
              </li>
            </ol>
          </section>

          <section className="panel-section delivery-section">
            <p className="eyebrow">Client deliverables</p>
            <h2>What a real project can include</h2>
            <ul>
              <li>
                <ChevronRight size={15} aria-hidden="true" />
                Chat widget or internal assistant
              </li>
              <li>
                <ChevronRight size={15} aria-hidden="true" />
                Admin knowledge base management
              </li>
              <li>
                <ChevronRight size={15} aria-hidden="true" />
                OpenAI API integration
              </li>
              <li>
                <ChevronRight size={15} aria-hidden="true" />
                Slack, CRM, or ticket escalation
              </li>
            </ul>
          </section>

          <section className="portfolio-copy">
            <Sparkles size={18} aria-hidden="true" />
            <div>
              <strong>Portfolio angle</strong>
              <p>
                Customer support and internal teams can search scattered documents through a guided assistant that returns grounded answers with cited source context.
              </p>
            </div>
          </section>
        </aside>
      </main>
    </div>
  );
}
