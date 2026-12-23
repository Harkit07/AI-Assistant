import { memo, useEffect, useRef } from "react";
import { useChat } from "./ChatContext";
import ReactMarkdown from "react-markdown";
import rehypeHighlight from "rehype-highlight";
import "highlight.js/styles/github-dark.css";
import RobotLogo from "./RobotLogo.jsx";
import "./Chat.css";

const SUGGESTIONS = [
  {
    icon: "fa-code",
    title: "Code & Debug",
    desc: "Write a React custom hook for state management",
  },
  {
    icon: "fa-lightbulb",
    title: "Brainstorm",
    desc: "Generate marketing ideas for an indie app",
  },
  {
    icon: "fa-chart-simple",
    title: "Analyze",
    desc: "Summarize this dataset and find trends",
  },
  {
    icon: "fa-pen",
    title: "Write",
    desc: "Draft a follow-up email to a potential client",
  },
];

function Chat() {
  const { prevChats, setPrompt } = useChat();
  const scrollRef = useRef(null);
  const isEmpty = !prevChats || prevChats.length === 0;

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [prevChats]);

  if (isEmpty) {
    return (
      <div className="flex-1 min-h-0 overflow-y-auto flex flex-col items-center justify-center px-4 py-10">
        <h1 className="text-3xl md:text-[40px] font-bold tracking-tight text-white text-center leading-tight">
          Start a{" "}
          <span className="bg-linear-to-r from-sky-300 via-cyan-300 to-blue-500 bg-clip-text text-transparent">
            New Chat!
          </span>
        </h1>
        <p className="mt-3 text-sm md:text-base text-white/45 text-center">
          How can Assistant Layer help you today?
        </p>

        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-2xl">
          {SUGGESTIONS.map((s) => (
            <button
              key={s.title}
              type="button"
              onClick={() => setPrompt(s.desc)}
              className="text-left rounded-xl border border-white/10 bg-[#0d131c] hover:bg-[#111a26] hover:border-sky-400/30 transition-colors p-4 cursor-pointer group"
            >
              <div className="flex items-center gap-2">
                <i
                  className={`fa-solid ${s.icon} text-sky-400 text-[11px]`}
                />
                <span className="text-[13px] font-semibold text-white">
                  {s.title}
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-white/45">
                {s.desc}
              </p>
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div
      ref={scrollRef}
      className="chat-transcript flex-1 min-h-0 overflow-y-auto w-full"
    >
      <div className="w-full max-w-3xl mx-auto px-4 md:px-6 py-6">
        {prevChats.map((chat, idx) => (
          <div key={`${chat.role}-${idx}`}>
            {chat.role === "user" ? (
              <div className="flex justify-end mb-5">
                <p className="bg-[#182333] border border-white/5 text-white/90 text-[13px] px-4 py-2.5 rounded-2xl rounded-br-md max-w-[85%] whitespace-pre-wrap break-words">
                  {chat.content}
                </p>
              </div>
            ) : (
              <div className="mb-5 flex gap-3">
                <span className="mt-0.5 w-7 h-7 rounded-full bg-[#101b2b] border border-white/10 flex items-center justify-center shrink-0 overflow-hidden">
                  <RobotLogo size={20} />
                </span>
                <div className="min-w-0 flex-1">
                  {chat.streaming && !chat.content ? (
                    <span
                      className="typing-indicator"
                      role="status"
                      aria-label="Assistant is thinking"
                    >
                      <span>Thinking</span>
                      <span className="typing-bars" aria-hidden="true">
                        <span />
                        <span />
                        <span />
                      </span>
                    </span>
                  ) : (
                    <div
                      className={`assistant-message ${
                        chat.streaming && chat.content ? "typing-message" : ""
                      }`}
                    >
                      <ReactMarkdown rehypePlugins={[rehypeHighlight]}>
                        {chat.content}
                      </ReactMarkdown>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export default memo(Chat);
