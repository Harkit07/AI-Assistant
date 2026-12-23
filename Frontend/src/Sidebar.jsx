import "./Sidebar.css";
import { useState, useEffect, useCallback, memo } from "react";
import { useAuth } from "./AuthContext";
import { useChat } from "./ChatContext";
import { v1 as uuidv1 } from "uuid";
import axios from "axios";
import RobotLogo from "./RobotLogo.jsx";
import { toast } from "react-toastify";

function Sidebar() {
  const { token, setToken } = useAuth();
  const {
    allThreads,
    setAllThreads,
    currThreadId,
    setNewChat,
    setPrompt,
    setCurrThreadId,
    setPrevChats,
    searchQuery,
  } = useChat();

  const [isMobileOpen, setIsMobileOpen] = useState(false);

  const getAllThreads = useCallback(async () => {
    if (!token) {
      setAllThreads([]);
      return;
    }
    try {
      const response = await axios.get(
        `${import.meta.env.VITE_BASE_URL}/api/thread`,
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      if (response.status === 200) {
        const filteredData = response.data.map((thread) => ({
          threadId: thread.threadId,
          title: thread.title,
          messages: thread.messages,
        }));
        setAllThreads(filteredData);
      }
    } catch (err) {
      console.error("Failed to fetch threads:", err);
      if (err.response?.status === 401) {
        localStorage.removeItem("token");
        setToken(null);
        setAllThreads([]);
      }
    }
  }, [token, setAllThreads, setToken]);

  useEffect(() => {
    getAllThreads();
  }, [getAllThreads]);

  const createNewChat = () => {
    setNewChat(true);
    setPrompt("");
    setCurrThreadId(uuidv1());
    setPrevChats([]);
    setIsMobileOpen(false);
  };

  const changeThread = async (newThreadId) => {
    setCurrThreadId(newThreadId);
    setIsMobileOpen(false);
    if (!token) return;

    try {
      const response = await axios.get(
        `${import.meta.env.VITE_BASE_URL}/api/thread/${newThreadId}`,
        { headers: { Authorization: `Bearer ${token}` } },
      );
      setPrevChats(response.data);
      setNewChat(false);
    } catch (err) {
      console.error("Failed to change thread:", err);
      if (err.response?.status === 401) {
        localStorage.removeItem("token");
        setToken(null);
      }
    }
  };

  const deleteThread = async (threadId) => {
    if (!token) return;
    try {
      await axios.delete(
        `${import.meta.env.VITE_BASE_URL}/api/thread/${threadId}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      setAllThreads((prev) =>
        prev.filter((thread) => thread.threadId !== threadId),
      );
      if (threadId === currThreadId) createNewChat();
    } catch (err) {
      console.error("Failed to delete thread:", err);
      if (err.response?.status === 401) {
        localStorage.removeItem("token");
        setToken(null);
      }
    }
  };

  const q = (searchQuery || "").trim().toLowerCase();
  const visibleThreads = allThreads.filter((thread) =>
    [thread.title, ...(thread.messages || []).map((message) => message.content)]
      .join(" ")
      .toLowerCase()
      .includes(q),
  );

  return (
    <>
      <button
        type="button"
        className="sidebar-toggle"
        onClick={() => setIsMobileOpen((prev) => !prev)}
        aria-label="Toggle sidebar navigation panel"
      >
        <i className="fa-solid fa-bars" />
      </button>

      <div
        className={`sidebar-overlay ${isMobileOpen ? "open" : ""}`}
        onClick={() => setIsMobileOpen(false)}
        role="button"
        tabIndex={0}
        aria-label="Close sidebar menu overlay"
      />

      <aside className={`sidebar-root ${isMobileOpen ? "open" : ""}`}>
        <div className="flex items-center gap-2 px-4 pt-4 pb-3">
          <RobotLogo size={28} />
          <span className="text-[15px] font-semibold tracking-tight text-white">
            Assistant Layer
          </span>
          <span className="ml-1 text-[10px] font-medium text-white/50 border border-white/10 rounded-full px-1.5 py-[1px]">
            v2.0
          </span>
        </div>

        <div className="px-3">
          <button
            type="button"
            onClick={createNewChat}
            className="w-full h-10 rounded-lg accent-glow bg-[#0e1622] hover:bg-[#12203a] text-white text-sm font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <i className="fa-solid fa-plus text-[12px]" />
            New Chat
          </button>
        </div>

        <div className="px-4 pt-4 pb-1.5 text-xs font-medium text-white/35">
          Recent Chats
        </div>

        <div className="history flex-1 min-h-0 overflow-y-auto px-2 pb-2">
          {visibleThreads.length === 0 ? (
            <p className="px-3 py-4 text-xs text-white/25 leading-relaxed">
              {!token
                ? "Log in to see your recent chats."
                : allThreads.length === 0
                  ? "No chats yet. Start a new chat!"
                  : "No chats match your search."}
            </p>
          ) : (
            visibleThreads.map((thread) => {
              const active = thread.threadId === currThreadId;
              return (
                <div
                  key={thread.threadId}
                  onClick={() => changeThread(thread.threadId)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) =>
                    e.key === "Enter" && changeThread(thread.threadId)
                  }
                  aria-label={`Switch context window thread to ${thread.title}`}
                  className={`history-item group flex items-center gap-2.5 px-3 py-2 mb-1 rounded-lg cursor-pointer text-[13px] transition-colors ${
                    active
                      ? "bg-white/10 text-white"
                      : "text-white/60 hover:bg-white/5 hover:text-white/90"
                  }`}
                >
                  <span className="w-1 h-1 rounded-full bg-current opacity-50 shrink-0" />
                  <span className="truncate flex-1">{thread.title}</span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteThread(thread.threadId);
                    }}
                    aria-label={`Delete chat thread ${thread.title}`}
                    className="delete-btn bg-transparent border-none text-white/40 hover:text-white cursor-pointer p-1"
                  >
                    <i className="fa-solid fa-trash text-[11px]" />
                  </button>
                </div>
              );
            })
          )}
        </div>

        <div className="p-3">
          <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#0e141d] px-3 py-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-7 h-7 rounded-full bg-[#132033] border border-white/10 flex items-center justify-center overflow-hidden shrink-0">
                <RobotLogo size={22} />
              </span>
              <span className="text-[13px] text-white/85 truncate">
                {token ? "User Account" : "Guest"}
              </span>
            </div>
            <button
              type="button"
              onClick={() => toast.info("Settings are coming soon")}
              aria-label="Settings"
              className="text-white/40 hover:text-white/80 transition-colors bg-transparent border-none cursor-pointer"
            >
              <i className="fa-solid fa-gear text-sm" />
            </button>
          </div>
        </div>

        <div className="px-3 pb-3 text-center text-[11px] text-white/25 select-none">
          © 2026 Assistant Layer
        </div>
      </aside>
    </>
  );
}

export default memo(Sidebar);
