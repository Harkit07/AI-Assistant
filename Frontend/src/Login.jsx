import { useState, memo } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { useGoogleLogin } from "@react-oauth/google";
import { useAuth } from "./AuthContext";
import RobotLogo from "./RobotLogo.jsx";

const CloseIcon = () => (
  <svg width="13" height="13" viewBox="0 0 14 14" fill="none" aria-hidden="true">
    <path
      d="M1 1L13 13M13 1L1 13"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
  </svg>
);

const EyeIcon = ({ open }) =>
  open ? (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.7" />
    </svg>
  ) : (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <line
        x1="1"
        y1="1"
        x2="23"
        y2="23"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );

const GoogleIcon = () => (
  <svg width="16" height="16" viewBox="0 0 48 48" aria-hidden="true">
    <path
      fill="#FFC107"
      d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"
    />
    <path
      fill="#FF3D00"
      d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"
    />
    <path
      fill="#4CAF50"
      d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"
    />
    <path
      fill="#1976D2"
      d="M43.6 20.5H42V20H24v8h11.3c-.8 2.3-2.3 4.3-4.1 5.6l6.2 5.2C37 40.2 44 36 44 24c0-1.3-.1-2.4-.4-3.5z"
    />
  </svg>
);

const AppleIcon = () => (
  <svg
    width="15"
    height="15"
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
  >
    <path d="M16.37 12.79c.02 2.65 2.33 3.53 2.36 3.55-.02.06-.37 1.27-1.22 2.5-.73 1.06-1.5 2.12-2.7 2.14-1.18.02-1.56-.7-2.91-.7-1.35 0-1.77.68-2.89.72-1.16.04-2.04-1.14-2.78-2.2-1.51-2.18-2.66-6.17-1.11-8.87.77-1.34 2.14-2.19 3.64-2.21 1.14-.02 2.21.77 2.91.77.7 0 2-.95 3.36-.81.57.02 2.18.23 3.21 1.74-.08.05-1.92 1.12-1.9 3.35M14.3 6.42c.61-.74 1.02-1.77.91-2.8-.88.04-1.95.59-2.58 1.33-.57.65-1.07 1.71-.93 2.72.98.08 1.99-.5 2.6-1.25" />
  </svg>
);

const MailIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <rect
      x="3"
      y="5"
      width="18"
      height="14"
      rx="2"
      stroke="currentColor"
      strokeWidth="1.7"
    />
    <path
      d="M4 7l8 6 8-6"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const LockIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <rect
      x="5"
      y="11"
      width="14"
      height="9"
      rx="2"
      stroke="currentColor"
      strokeWidth="1.7"
    />
    <path
      d="M8 11V8a4 4 0 018 0v3"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
    />
  </svg>
);

const UserIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <circle cx="12" cy="8" r="4" stroke="currentColor" strokeWidth="1.7" />
    <path
      d="M4 20c1.5-3.5 4.5-5 8-5s6.5 1.5 8 5"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
    />
  </svg>
);

const CheckIcon = () => (
  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M4 12.5l5 5L20 6.5"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

function Field({
  label,
  icon,
  type,
  value,
  onChange,
  placeholder,
  right,
  autoComplete,
}) {
  return (
    <div>
      <label className="block text-[11px] font-medium text-white/70 mb-1.5">
        {label}
      </label>
      <div className="relative">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30 flex items-center pointer-events-none">
          {icon}
        </span>
        <input
          type={type}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          autoComplete={autoComplete}
          className="w-full h-10 rounded-lg bg-[#0f151e] border border-white/10 pl-9 pr-9 text-[13px] text-white placeholder-white/25 outline-none focus:border-sky-400/50 focus:bg-[#111927] transition-colors"
        />
        {right && (
          <span className="absolute right-2.5 top-1/2 -translate-y-1/2">
            {right}
          </span>
        )}
      </div>
    </div>
  );
}

function Login({ visible, setVisible }) {
  const { setUser, setToken } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [isSignup, setIsSignup] = useState(false);
  const [busy, setBusy] = useState(false);

  const handleClose = () => {
    setVisible(false);
    setIsSignup(false);
    setEmail("");
    setPassword("");
    setName("");
    setShowPass(false);
  };

  const applyAuth = (data) => {
    setUser(data.user);
    localStorage.setItem("token", data.token);
    setToken(data.token);
  };

  const handleLogin = async () => {
    try {
      setBusy(true);
      const response = await axios.post(
        `${import.meta.env.VITE_BASE_URL}/user/login`,
        { email, password },
      );
      if (response.status === 200) {
        handleClose();
        toast.success("Login successful!");
        applyAuth(response.data);
      }
    } catch (error) {
      const msg =
        error.response?.data?.message ||
        error.response?.data?.errors?.[0]?.msg ||
        "Login failed";
      toast.error(msg);
      console.error(error.response?.data || error.message);
    } finally {
      setBusy(false);
    }
  };

  const handleSignup = async () => {
    try {
      setBusy(true);
      const response = await axios.post(
        `${import.meta.env.VITE_BASE_URL}/user/signup`,
        { name, email, password },
      );
      if (response.status === 200) {
        handleClose();
        toast.success("Signup successful!");
        applyAuth(response.data);
      }
    } catch (error) {
      const msg =
        error.response?.data?.message ||
        error.response?.data?.errors?.[0]?.msg ||
        "Signup failed";
      toast.error(msg);
      console.error(error.response?.data || error.message);
    } finally {
      setBusy(false);
    }
  };

  const completeGoogleAuth = async (accessToken) => {
    try {
      setBusy(true);
      const response = await axios.post(
        `${import.meta.env.VITE_BASE_URL}/user/google`,
        { accessToken },
      );
      if (response.status === 200) {
        handleClose();
        toast.success("Login successful!");
        applyAuth(response.data);
      }
    } catch (error) {
      const msg = error.response?.data?.message || "Google login failed";
      toast.error(msg);
      console.error(error.response?.data || error.message);
    } finally {
      setBusy(false);
    }
  };

  const googleLogin = useGoogleLogin({
    scope: "openid email profile",
    onSuccess: (tokenResponse) => {
      if (tokenResponse?.access_token) {
        completeGoogleAuth(tokenResponse.access_token);
      } else {
        toast.error("Google did not return an access token");
      }
    },
    onError: () => toast.error("Google sign-in was cancelled or failed"),
  });

  const handleGoogleClick = () => {
    if (!import.meta.env.VITE_GOOGLE_CLIENT_ID) {
      toast.error("Google sign-in is not configured.");
      return;
    }
    googleLogin();
  };

  const handleSubmit = () => {
    if (busy) return;

    if (isSignup) {
      if (!name.trim()) return toast.error("Please enter your full name");
      if (!email.trim()) return toast.error("Please enter your email");
      if (password.length < 8) {
        return toast.error("Password must be at least 8 characters");
      }
      handleSignup();
    } else {
      if (!email.trim() || !password.trim()) {
        return toast.error("Please enter email and password");
      }
      handleLogin();
    }
  };

  const switchMode = () => {
    setIsSignup((v) => !v);
    setEmail("");
    setPassword("");
    setName("");
    setShowPass(false);
  };

  if (!visible) return null;

  const strongEnough = password.length >= 8;

  return (
    <div
      className="overlay-anim fixed inset-0 z-[300] flex items-center justify-center px-4 py-6"
      style={{
        background: "rgba(3, 6, 10, 0.72)",
        backdropFilter: "blur(8px)",
        WebkitBackdropFilter: "blur(8px)",
      }}
      onClick={(e) => e.target === e.currentTarget && handleClose()}
      role="button"
      tabIndex={0}
      aria-label="Close login modal overlay"
      onKeyDown={(e) => e.key === "Escape" && handleClose()}
    >
      <div
        className="modal-anim relative w-full max-w-[380px] max-h-[92vh] overflow-y-auto rounded-2xl p-6 border border-sky-400/15"
        style={{
          background: "linear-gradient(180deg, #0e141d 0%, #0a0f16 100%)",
          boxShadow:
            "0 30px 80px rgba(0,0,0,0.65), 0 0 40px rgba(56,189,248,0.06)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={handleClose}
          aria-label="Close modal"
          className="absolute top-3.5 right-3.5 w-7 h-7 flex items-center justify-center rounded-full text-white/40 hover:text-white/80 hover:bg-white/5 transition-colors cursor-pointer"
        >
          <CloseIcon />
        </button>

        <div className="flex justify-center mb-3">
          <RobotLogo size={44} />
        </div>

        <div className="text-center mb-5">
          <h2
            className={
              isSignup
                ? "text-[24px] font-semibold tracking-tight text-white"
                : "font-serif-display text-[28px] leading-tight text-white"
            }
          >
            {isSignup ? "Create an account" : "Log in or sign up"}
          </h2>
          <p className="text-[11px] leading-relaxed text-white/40 mt-2">
            Get smarter responses and upload
            <br />
            files, images, and more.
          </p>
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={handleGoogleClick}
            disabled={busy}
            className="w-full h-10 rounded-lg border border-white/10 bg-[#121821] hover:bg-[#172030] active:scale-[0.99] transition-colors flex items-center justify-center gap-2.5 text-[12.5px] font-medium text-white/90 disabled:opacity-60 cursor-pointer"
          >
            <GoogleIcon />
            {isSignup ? "Sign up with Google" : "Continue with Google"}
          </button>

          <button
            type="button"
            onClick={() => toast.info("Apple sign-in is coming soon")}
            className="w-full h-10 rounded-lg border border-white/10 bg-[#121821] hover:bg-[#172030] active:scale-[0.99] transition-colors flex items-center justify-center gap-2.5 text-[12.5px] font-medium text-white/90 cursor-pointer"
          >
            <AppleIcon />
            {isSignup ? "Sign up with Apple" : "Continue with Apple"}
          </button>
        </div>

        <div className="flex items-center gap-3 my-4">
          <div className="h-px flex-1 bg-white/10" />
          <span className="text-[11px] text-white/30">or</span>
          <div className="h-px flex-1 bg-white/10" />
        </div>

        <div className="flex flex-col gap-3">
          {isSignup && (
            <Field
              label="Full name"
              icon={<UserIcon />}
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="John Doe"
              autoComplete="name"
            />
          )}

          <Field
            label="Email address"
            icon={<MailIcon />}
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@example.com"
            autoComplete="email"
          />

          <div>
            <Field
              label="Password"
              icon={<LockIcon />}
              type={showPass ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              autoComplete={isSignup ? "new-password" : "current-password"}
              right={
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  aria-label={showPass ? "Hide password" : "Show password"}
                  className="text-white/30 hover:text-white/60 transition-colors bg-transparent border-none cursor-pointer flex items-center justify-center p-1 rounded-md"
                  tabIndex={-1}
                >
                  <EyeIcon open={showPass} />
                </button>
              }
            />

            {isSignup ? (
              <p
                className={`flex items-center gap-1.5 text-[11px] mt-1.5 ${
                  strongEnough ? "text-emerald-400" : "text-white/30"
                }`}
              >
                <CheckIcon /> At least 8 characters
              </p>
            ) : (
              <div className="flex justify-end mt-1.5">
                <button
                  type="button"
                  onClick={() => toast.info("Password reset is coming soon")}
                  className="text-[11px] text-sky-400 hover:text-sky-300 transition-colors bg-transparent border-none cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={handleSubmit}
          disabled={busy}
          className="w-full h-10 mt-5 rounded-lg bg-white hover:bg-slate-100 active:scale-[0.99] text-[13px] font-semibold text-[#0b1017] transition disabled:opacity-60 cursor-pointer flex items-center justify-center gap-2"
        >
          {busy && <i className="fa-solid fa-spinner fa-spin text-xs" />}
          {isSignup ? "Sign up" : "Continue"}
        </button>

        <p className="text-center mt-4 text-xs text-white/40">
          {isSignup ? "Already have an account? " : "Don't have an account? "}
          <button
            type="button"
            onClick={switchMode}
            className="text-sky-400 hover:text-sky-300 bg-transparent border-none cursor-pointer font-medium"
          >
            {isSignup ? "Log in" : "Sign up"}
          </button>
        </p>

        <p className="text-center mt-3 text-[10px] text-white/25 leading-relaxed">
          By continuing, you agree to our{" "}
          <button
            type="button"
            onClick={() => toast.info("Terms page coming soon")}
            className="underline underline-offset-2 hover:text-white/50 bg-transparent border-none cursor-pointer text-[10px]"
          >
            Terms
          </button>{" "}
          and{" "}
          <button
            type="button"
            onClick={() => toast.info("Privacy Policy page coming soon")}
            className="underline underline-offset-2 hover:text-white/50 bg-transparent border-none cursor-pointer text-[10px]"
          >
            Privacy Policy
          </button>
          .
        </p>
      </div>
    </div>
  );
}

export default memo(Login);
