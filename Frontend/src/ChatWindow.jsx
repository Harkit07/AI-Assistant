import "./ChatWindow.css";
import Chat from "./Chat.jsx";
import { useAuth } from "./AuthContext";
import { useChat } from "./ChatContext";
import { useState, useEffect, useRef, memo } from "react";
import Login from "./Login.jsx";
import RobotLogo from "./RobotLogo.jsx";
import axios from "axios";
import { toast } from "react-toastify";
import { v1 as uuidv1 } from "uuid";

function ChatWindow() {
  const { token, setToken } = useAuth();
  const {
    prompt,
    setPrompt,
    currThreadId,
    setCurrThreadId,
    setAllThreads,
    setPrevChats,
    setNewChat,
    newChat,
    searchQuery,
    setSearchQuery,
  } = useChat();
  const [loading, setLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [showLogin, setShowLogin] = useState(false);
  const isSendingRef = useRef(false);

  // Load thread history – skip if this is a brand new chat or if we are currently sending a message
  useEffect(() => {
    const fetchThreadHistory = async () => {
      if (!currThreadId || !token) return;
      if (newChat || isSendingRef.current) return;

      try {
        const response = await axios.get(
          `${import.meta.env.VITE_BASE_URL}/api/thread/${currThreadId}`,
          { headers: { Authorization: `Bearer ${token}` } },
        );
        if (response.status === 200) {
          setPrevChats(response.data);
          setNewChat(false);
        }
      } catch (err) {
        if (err.response?.status === 404) {
          setPrevChats([]);
          setNewChat(true);
          console.info(`Thread ${currThreadId} not found, treating as new chat.`);
        } else if (err.response?.status === 401) {
          localStorage.removeItem("token");
          setToken(null);
          toast.info("Session expired. Please login again.");
          setShowLogin(true);
        } else {
          console.error("Failed to fetch thread history:", err);
        }
      }
    };
    fetchThreadHistory();
  }, [currThreadId, token, setPrevChats, setNewChat, setToken, newChat]);

  const streamChatReply = async (url, payload, config) => {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...config.headers,
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      const error = new Error(data.error || "Network error. Please try again.");
      error.response = { status: response.status, data };
      throw error;
    }
    if (!response.body) {
      throw new Error("The server returned an empty response stream.");
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let assistantReply = "";
    let completed = false;

    const finishMessage = () => {
      setPrevChats((prev) => {
        const updated = [...prev];
        const lastChat = updated[updated.length - 1];
        if (lastChat?.role === "assistant" && lastChat.streaming) {
          updated[updated.length - 1] = { ...lastChat, streaming: false };
        }
        return updated;
      });
    };

    const handleEvent = (frame) => {
      const data = frame
        .split(/\r?\n/)
        .filter((line) => line.startsWith("data:"))
        .map((line) => line.slice(5).trim())
        .join("\n");
      if (!data) return;

      const event = JSON.parse(data);
      if (typeof event.token === "string") {
        assistantReply += event.token;
        setPrevChats((prev) => {
          const updated = [...prev];
          const lastChat = updated[updated.length - 1];
          if (lastChat?.role === "assistant" && lastChat.streaming) {
            updated[updated.length - 1] = {
              ...lastChat,
              content: assistantReply,
            };
          }
          return updated;
        });
      }
      if (event.error) {
        const error = new Error(event.error);
        error.code = event.code;
        error.response = {
          data: { error: event.error, code: event.code },
        };
        throw error;
      }
      if (event.done) completed = true;
    };

    try {
      while (true) {
        const { done, value } = await reader.read();
        buffer += decoder.decode(value, { stream: !done });
        const frames = buffer.split(/\r?\n\r?\n/);
        buffer = frames.pop() || "";
        frames.forEach(handleEvent);
        if (done) break;
      }
      if (buffer.trim()) handleEvent(buffer);
      if (!completed) {
        throw new Error("The response stream ended unexpectedly.");
      }
    } catch (error) {
      finishMessage();
      throw error;
    }

    finishMessage();
    return { data: { reply: assistantReply, streamed: true } };
  };

  const getReply = async () => {
    const currentToken = localStorage.getItem("token");
    if (!currentToken) {
      toast.info("Please login to start chatting!");
      setShowLogin(true);
      return;
    }
    if (loading || !prompt.trim()) return;

    setLoading(true);
    isSendingRef.current = true;
    setNewChat(false);

    setPrevChats((prev) => [
      ...prev,
      { role: "user", content: prompt },
      { role: "assistant", content: "", streaming: true },
    ]);
    const userPrompt = prompt;
    setPrompt("");

    try {
      const response = await streamChatReply(
        `${import.meta.env.VITE_BASE_URL}/api/chat`,
        { message: userPrompt, threadId: currThreadId },
        { headers: { Authorization: `Bearer ${currentToken}` } },
      );
      if (response.data?.streamed) {
        setAllThreads((threads) => {
          const current = threads.find(
            (thread) => thread.threadId === currThreadId,
          );
          const updatedThread = {
            threadId: currThreadId,
            title:
              current?.title ||
              userPrompt.trim().slice(0, 60) ||
              "New Chat",
            messages: [
              ...(current?.messages || []),
              { role: "user", content: userPrompt },
              { role: "assistant", content: response.data.reply },
            ],
          };
          return [
            updatedThread,
            ...threads.filter((thread) => thread.threadId !== currThreadId),
          ];
        });
      } else if (response.data?.reply) {
        setPrevChats((prev) => [
          ...prev,
          { role: "assistant", content: response.data.reply },
        ]);
      } else if (!response.data?.streamed) {
        toast.error("Failed to get reply");
      }
    } catch (err) {
      setPrevChats((prev) => {
        const lastChat = prev[prev.length - 1];
        if (
          lastChat?.role !== "assistant" ||
          !lastChat.streaming ||
          lastChat.content
        ) {
          return prev;
        }
        return prev.slice(0, -1);
      });
      console.error(err);
      if (err.response?.status === 401) {
        localStorage.removeItem("token");
        setToken(null);
        toast.info("Session expired. Please login again.");
        setShowLogin(true);
      } else if (
        ["RATE_LIMIT", "EMPTY_RESPONSE"].includes(
          err.code || err.response?.data?.code,
        )
      ) {
        toast.warning("Too many requests. Please wait a moment and try again.");
      } else {
        toast.error(
          err.response?.data?.error ||
            err.message ||
            "Network error. Please try again.",
        );
      }
    } finally {
      setLoading(false);
      setTimeout(() => {
        isSendingRef.current = false;
      }, 500);
    }
  };

  const handleLogout = async () => {
    try {
      const response = await axios.get(
        `${import.meta.env.VITE_BASE_URL}/user/logout`,
        { headers: { Authorization: `Bearer ${token}` } },
      );
      if (response.status === 200) {
        localStorage.removeItem("token");
        setToken(null);
        setPrevChats([]);
        setAllThreads([]);
        setPrompt("");
        setSearchQuery("");
        setNewChat(true);
        setCurrThreadId(uuidv1());
        setIsOpen(false);
        toast.success("Logout successful!");
      }
    } catch (err) {
      console.error(err);
      toast.error("Logout failed. Please try again.");
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = () => setIsOpen(false);
    document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
  }, [isOpen]);

  return (
    <div className="chatwindow-root flex flex-col h-screen min-h-0 flex-1 min-w-0 bg-[#070a0f] text-white relative">
      <header className="h-14 shrink-0 flex items-center justify-between gap-3 px-4 md:px-6 border-b border-white/10 bg-[#080c12] relative z-40">
        <div className="flex items-center gap-3 min-w-0 pl-11 sm:pl-0">
          <button
            type="button"
            className="flex items-center gap-2 h-9 px-3 rounded-lg border border-white/10 bg-[#0d1219] hover:border-white/20 text-[13px] text-white/90 transition-colors cursor-pointer"
          >
            <i className="fa-solid fa-cube text-sky-400 text-[11px]" />
            <span className="font-medium whitespace-nowrap">Model v2.0</span>
            <i className="fa-solid fa-chevron-down text-[9px] text-white/40" />
          </button>
          <span className="hidden lg:block text-xs text-white/30 truncate">
            Capabilities: Web, Code, Vision
          </span>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <div className="hidden sm:flex items-center gap-2 h-9 w-40 lg:w-48 rounded-lg border border-white/10 bg-[#0b1017] px-3 focus-within:border-sky-400/40 transition-colors">
            <i className="fa-solid fa-magnifying-glass text-[11px] text-white/30" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search chat"
              aria-label="Search chat threads"
              className="w-full bg-transparent border-none outline-none text-xs text-white placeholder-white/30 p-0"
            />
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsOpen((p) => !p);
              }}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-[#101b2b] overflow-hidden cursor-pointer"
              aria-label="Toggle user menu"
            >
              <RobotLogo size={22} />
            </button>
            {isOpen && (
              <div className="absolute right-0 top-full mt-2 w-40 rounded-xl border border-white/10 bg-[#0e141d] shadow-2xl p-1.5 z-50">
                {token ? (
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full text-left px-3 py-2 text-xs text-white/70 hover:bg-white/5 hover:text-white rounded-lg transition-colors cursor-pointer"
                  >
                    Log out
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setIsOpen(false);
                      setShowLogin(true);
                    }}
                    className="w-full text-left px-3 py-2 text-xs text-white/70 hover:bg-white/5 hover:text-white rounded-lg transition-colors cursor-pointer"
                  >
                    Log in
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      <Chat />

      <div className="shrink-0 w-full px-3 md:px-6 pb-3 pt-1">
        <div className="w-full max-w-3xl mx-auto">
          <div className="relative flex items-center gap-1 rounded-xl border border-white/10 bg-[#0d131c] pl-4 pr-2 py-1.5 shadow-[0_10px_30px_rgba(0,0,0,0.35)] focus-within:border-sky-400/40 transition-colors">
            <input
              placeholder="Ask Assistant Layer anything..."
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !loading) {
                  e.preventDefault();
                  getReply();
                }
              }}
              disabled={loading}
              className="flex-1 min-w-0 bg-transparent border-none outline-none text-sm text-white placeholder-white/30 py-2"
              aria-label="Chat prompt input"
            />
            <button
              type="button"
              onClick={() => toast.info("File uploads are coming soon")}
              aria-label="Attach file"
              className="h-9 w-9 shrink-0 rounded-lg text-white/35 hover:text-white/70 hover:bg-white/5 flex items-center justify-center transition-colors cursor-pointer"
            >
              <i className="fa-solid fa-paperclip text-sm" />
            </button>
            <button
              type="button"
              onClick={() => toast.info("Voice input is coming soon")}
              aria-label="Voice input"
              className="h-9 w-9 shrink-0 rounded-lg text-white/35 hover:text-white/70 hover:bg-white/5 flex items-center justify-center transition-colors cursor-pointer"
            >
              <i className="fa-solid fa-microphone text-sm" />
            </button>
            <button
              type="button"
              onClick={getReply}
              disabled={loading}
              aria-label="Send prompt"
              className="h-9 w-9 shrink-0 rounded-lg bg-linear-to-br from-sky-400 to-blue-600 text-white flex items-center justify-center hover:brightness-110 disabled:opacity-50 disabled:cursor-not-allowed transition cursor-pointer"
            >
              {loading ? (
                <i className="fa-solid fa-spinner fa-spin text-sm" />
              ) : (
                <i className="fa-solid fa-paper-plane text-sm" />
              )}
            </button>
          </div>
          <p className="text-[11px] text-center text-white/25 mt-2 select-none">
            AI can make mistakes. Consider checking important information.
          </p>
        </div>
      </div>

      {/* Decorative sparkle */}
      <div className="pointer-events-none absolute right-5 bottom-24 hidden md:block opacity-20">
        <svg
          width="40"
          height="40"
          viewBox="0 0 24 24"
          fill="currentColor"
          className="text-white/60"
        >
          <path d="M12 2l2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2L12 2z" />
        </svg>
      </div>

      <Login visible={showLogin} setVisible={setShowLogin} />
    </div>
  );
}

export default memo(ChatWindow);
