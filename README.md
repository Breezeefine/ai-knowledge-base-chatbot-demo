# AI Knowledge Base Chatbot Demo

This is a StackBlitz-ready portfolio demo for an AI customer support or internal knowledge base assistant.

The demo uses safe mock AI responses so it can be published publicly without exposing an OpenAI API key. It still demonstrates the product flow a real client would care about: indexed source content, chat UI, example questions, source-aware answers, confidence, and recommended next actions.

## Run locally

```powershell
npm install
npm run dev
```

## StackBlitz

1. Create a new StackBlitz project from this folder or import the GitHub repository.
2. Run `npm install` if StackBlitz does not install dependencies automatically.
3. Run `npm run dev`.
4. Use the StackBlitz preview URL as the live demo link in Upwork.

Public StackBlitz import links open the online IDE by default. Use this link for technical clients who may want to inspect the implementation:

```text
https://stackblitz.com/github/Breezeefine/ai-knowledge-base-chatbot-demo
```

For a cleaner preview-first link, use the embed preview form:

```text
https://stackblitz.com/github/Breezeefine/ai-knowledge-base-chatbot-demo?embed=1&view=preview
```

For Upwork, screenshots should be the primary proof. Use the GitHub Pages deployment as the main live demo link:

```text
https://breezeefine.github.io/ai-knowledge-base-chatbot-demo/
```

StackBlitz and GitHub links are better for technical clients who want to inspect or run the source code.

## Upwork image assets

Generated upload-ready images are in `upwork-assets/`:

```text
01-cover-ai-knowledge-base-chatbot.png
02-knowledge-base-admin-content.png
03-chat-answer-with-sources.png
04-mobile-responsive-chat.png
```

Regenerate them after changing screenshots:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/create-upwork-assets.ps1
```

## Demo features

- Business-focused chatbot interface
- Sample FAQ and support knowledge base
- Local text, markdown, or CSV upload for simple file parsing
- Mock retrieval against indexed documents
- Mock AI response with sources, confidence, and next action
- Responsive layout for screenshots and live demo viewing
- OpenAI-ready architecture notes without exposing an API key

## Real project extension

For a paid client project, this mock layer can be replaced with:

- Secure backend API for OpenAI calls
- Embeddings or vector database search
- Admin knowledge base management
- CRM, Slack, email, or ticketing escalation
- Authentication and role-based access
- Analytics for unanswered questions and source quality

## Upwork portfolio description

Project: AI Knowledge Base Chatbot

Problem:
Support teams often have answers scattered across documents, FAQs, and internal notes. Customers and team members need a faster way to find accurate answers without searching manually.

Solution:
I built a web-based AI assistant demo that searches indexed knowledge base content and returns a clear answer with cited source context, confidence, and a recommended next action.

Key features:

- Chatbot UI for support and internal teams
- Knowledge base document list and search
- Text file parsing for uploaded knowledge content
- Source-aware mock AI responses
- Confidence score and recommended action
- OpenAI-ready architecture for a secure backend integration

Tech stack:
React, TypeScript, Vite, JavaScript, OpenAI-ready architecture

## Proposal snippet

Here is a similar AI knowledge base assistant I built:

[Live demo link]

It shows how support documents or internal FAQs can be turned into a searchable assistant that answers questions, cites source context, shows confidence, and suggests the next action. For your project, I can connect the same workflow to your real documents, OpenAI API, and tools such as Slack, CRM, Google Sheets, Notion, or a ticketing system.
