"use client";

import { useState } from "react";
import { createClient } from "@/lib/client";

type ChatMessage = {
  id: number;
  text: string;
  sender: "user" | "ai";
};

export default function ChatPage() {
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  async function handleSendMessage(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    const trimmedMessage = message.trim();

    if (!trimmedMessage || isLoading) return;

    const userMessage: ChatMessage = {
      id: Date.now(),
      text: trimmedMessage,
      sender: "user",
    };

    setMessages((previous) => [...previous, userMessage]);
    setMessage("");
    setIsLoading(true);

    try {
      // 1. Get Supabase access token
      const supabase = createClient();

      const {
        data: { session },
        error,
      } = await supabase.auth.getSession();

      if (error) throw error;

      if (!session?.access_token) {
        throw new Error("Please login again. Access token not found.");
      }

      // 2. Send message to FastAPI
      const response = await fetch(
        "https://mindmesh-3601.onrender.com/chat/",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({
            message: trimmedMessage,
            project_id: "test_project",
            conversation_history: messages.map((msg) => ({
              role: msg.sender === "user" ? "user" : "assistant",
              content: msg.text,
            })),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Backend request failed");
      }

      // 3. Display backend reply
      const aiMessage: ChatMessage = {
        id: Date.now() + 1,
        text: data.reply,
        sender: "ai",
      };

      setMessages((previous) => [...previous, aiMessage]);

    } catch (error) {
      console.error("Chat error:", error);

      const errorMessage: ChatMessage = {
        id: Date.now() + 1,
        text:
          error instanceof Error
            ? error.message
            : "Something went wrong",
        sender: "ai",
      };

      setMessages((previous) => [...previous, errorMessage]);

    } finally {
      setIsLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 p-4">
      <section className="flex h-[80vh] min-h-[400px] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg">

        <header className="border-b border-slate-200 bg-indigo-600 px-6 py-4 text-white">
          <h1 className="text-xl font-bold">
            MindMesh AI Chat
          </h1>
          <p className="mt-1 text-sm text-indigo-100">
            Your AI teammate is ready to help
          </p>
        </header>

        <div
          className="flex-1 space-y-4 overflow-y-auto p-6"
          aria-live="polite"
          aria-label="Chat messages"
        >
          {messages.length === 0 ? (
            <p className="text-center text-sm text-slate-400">
              Your conversation will appear here.
            </p>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${
                  msg.sender === "user"
                    ? "justify-end"
                    : "justify-start"
                }`}
              >
                <div
                  className={`max-w-[80%] break-words rounded-2xl px-4 py-3 ${
                    msg.sender === "user"
                      ? "bg-indigo-600 text-white"
                      : "bg-slate-200 text-slate-900"
                  }`}
                >
                  <p className="mb-1 text-xs font-semibold">
                    {msg.sender === "user" ? "You" : "AI Teammate"}
                  </p>
                  <p className="whitespace-pre-wrap">{msg.text}</p>
                </div>
              </div>
            ))
          )}

          {isLoading && (
            <p className="text-sm text-slate-500">
              AI Teammate is typing...
            </p>
          )}
        </div>

        <form
          onSubmit={handleSendMessage}
          className="flex gap-3 border-t border-slate-200 p-4"
        >
          <input
            type="text"
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            placeholder="Type your message..."
            aria-label="Type your message"
            className="min-w-0 flex-1 rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
          />

          <button
            type="submit"
            disabled={!message.trim() || isLoading}
            className="rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isLoading ? "Sending..." : "Send"}
          </button>
        </form>

      </section>
    </main>
  );
}