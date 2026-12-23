import Sidebar from "./Sidebar.jsx";
import ChatWindow from "./ChatWindow.jsx";
import { AuthProvider } from "./AuthContext";
import { ChatProvider } from "./ChatContext";
import { UIProvider } from "./UIContext";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

function App() {
  return (
    <AuthProvider>
      <ChatProvider>
        <UIProvider>
          <div className="flex h-dvh w-full bg-[#070a0f] text-[#e6edf7] overflow-hidden">
            <Sidebar />
            <ChatWindow />
          </div>
          <ToastContainer
            position="top-center"
            autoClose={2200}
            theme="dark"
            toastClassName={() =>
              [
                "relative flex items-center justify-between",
                "rounded-xl border border-white/10",
                "bg-[#0f151e] text-white",
                "px-3 py-2 sm:px-4 sm:py-3",
                "text-xs sm:text-sm",
                "min-h-[44px] sm:min-h-[52px]",
                "mb-2 sm:mb-3 shadow-2xl",
              ].join(" ")
            }
            bodyClassName={() => "flex items-center gap-2 p-0 m-0 w-full"}
          />
        </UIProvider>
      </ChatProvider>
    </AuthProvider>
  );
}

export default App;
