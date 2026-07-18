import { FormEvent, useState, useEffect } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuthStore } from "@/stores/authStore";

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const login = useAuthStore((state) => state.login);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const [email, setEmail] = useState("admin@aletheia.ai");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const from =
    (location.state as { from?: { pathname?: string } } | null)?.from?.pathname ?? "/";

  // Add Stitch specific custom styles that were in the HTML head
  useEffect(() => {
    const style = document.createElement("style");
    style.innerHTML = `
      .glow-effect:focus-within {
          box-shadow: 0 0 12px 0 rgba(0, 229, 255, 0.15);
          border-color: #00e5ff;
      }
      .bg-grid {
          background-size: 40px 40px;
          background-image: linear-gradient(to right, rgba(255, 255, 255, 0.03) 1px, transparent 1px),
                            linear-gradient(to bottom, rgba(255, 255, 255, 0.03) 1px, transparent 1px);
      }
      .scanner-line {
          position: absolute;
          width: 100%;
          height: 2px;
          background: linear-gradient(to right, transparent, #00e5ff, transparent);
          opacity: 0.5;
          animation: scan 4s linear infinite;
      }
      @keyframes scan {
          0% { top: 0; }
          100% { top: 100%; }
      }
    `;
    document.head.appendChild(style);
    return () => {
      document.head.removeChild(style);
    };
  }, []);

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      await login(email, password);
      navigate(from, { replace: true });
    } catch {
      setError("Invalid operator ID or passkey.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="bg-background text-on-background min-h-screen flex items-center justify-center relative overflow-hidden font-body-md selection:bg-primary/20">
      {/* Background Grid & Animation */}
      <div className="absolute inset-0 bg-grid z-0"></div>
      <div className="scanner-line z-0"></div>
      <div className="absolute inset-0 bg-gradient-to-b from-background/50 to-background/95 z-0 pointer-events-none"></div>
      
      {/* Login Container */}
      <div className="relative z-10 w-full max-w-md px-margin-md">
        {/* Branding */}
        <div className="text-center mb-margin-lg">
          <h1 className="font-display-lg text-display-lg text-primary tracking-tighter mb-2">ALETHEIA</h1>
          <div className="inline-flex items-center gap-2 bg-surface-container-high px-3 py-1 rounded-full border border-outline-variant/30">
            <span className="w-2 h-2 rounded-full bg-primary-container animate-pulse"></span>
            <span className="font-label-caps text-label-caps text-on-surface-variant uppercase tracking-widest">Forensic Workstation</span>
          </div>
        </div>
        
        {/* Authentication Card */}
        <div className="bg-surface-container-low/85 backdrop-blur-xl border border-outline-variant/20 rounded-xl p-margin-md shadow-2xl relative overflow-hidden">
          {/* Top Accent Line */}
          <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-primary-container to-transparent opacity-50"></div>
          
          <div className="mb-8">
            <h2 className="font-headline-md text-headline-md text-on-surface mb-1">System Access</h2>
            <p className="font-body-md text-body-md text-on-surface-variant">Please authenticate to establish a secure session.</p>
          </div>
          
          <form className="space-y-6" onSubmit={handleSubmit}>
            {/* Operator ID */}
            <div className="space-y-2">
              <label className="font-label-caps text-label-caps text-on-surface-variant uppercase tracking-widest flex items-center gap-2" htmlFor="operator-id">
                <span className="material-symbols-outlined text-[14px]">badge</span>
                Operator ID
              </label>
              <div className="relative glow-effect rounded border border-outline-variant/30 bg-[#0B0C0E] transition-all duration-200">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <span className="material-symbols-outlined text-outline-variant">person</span>
                </span>
                <input 
                  className="block w-full pl-10 pr-3 py-3 bg-transparent border-none text-on-surface font-code-sm text-code-sm focus:ring-0 placeholder:text-outline-variant/50" 
                  id="operator-id" 
                  placeholder="admin@aletheia.ai" 
                  type="text"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>
            
            {/* Passkey */}
            <div className="space-y-2">
              <label className="font-label-caps text-label-caps text-on-surface-variant uppercase tracking-widest flex items-center gap-2" htmlFor="passkey">
                <span className="material-symbols-outlined text-[14px]">key</span>
                Passkey
              </label>
              <div className="relative glow-effect rounded border border-outline-variant/30 bg-[#0B0C0E] transition-all duration-200">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <span className="material-symbols-outlined text-outline-variant">password</span>
                </span>
                <input 
                  className="block w-full pl-10 pr-3 py-3 bg-transparent border-none text-on-surface font-code-sm text-code-sm focus:ring-0 placeholder:text-outline-variant/50" 
                  id="passkey" 
                  placeholder="••••••••••••" 
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
            </div>
            
            {error && <p className="text-error font-body-md text-sm">{error}</p>}
            
            {/* Biometric Alternative */}
            <div className="flex items-center justify-between py-2 border-t border-b border-outline-variant/10">
              <span className="font-body-md text-body-md text-on-surface-variant">Or use hardware key</span>
              <button className="flex items-center justify-center w-10 h-10 rounded-full bg-surface-container-high hover:bg-surface-bright border border-outline-variant/30 transition-colors group" type="button">
                <span className="material-symbols-outlined text-primary group-hover:scale-110 transition-transform">fingerprint</span>
              </button>
            </div>
            
            {/* Action */}
            <button 
              className="w-full bg-primary-container text-[#000000] font-headline-md text-[16px] py-3 rounded hover:opacity-90 transition-opacity flex items-center justify-center gap-2 relative overflow-hidden group disabled:opacity-50" 
              type="submit"
              disabled={isSubmitting}
            >
              <span className="relative z-10 font-bold tracking-wide">
                {isSubmitting ? "INITIALIZING..." : "INITIALIZE SESSION"}
              </span>
              <span className="material-symbols-outlined relative z-10 text-[20px] font-bold">arrow_forward</span>
              {/* Button Glow */}
              <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-out"></div>
            </button>
          </form>
          
          {/* Footer Info */}
          <div className="mt-6 text-center">
            <p className="font-code-sm text-code-sm text-outline-variant/70">
              <span className="material-symbols-outlined text-[12px] align-middle mr-1">shield_lock</span>
              Connection encrypted. Unauthorized access is strictly prohibited.
            </p>
          </div>
        </div>
        
        {/* Version Tag */}
        <div className="absolute bottom-[-40px] left-0 right-0 text-center">
          <span className="font-code-sm text-code-sm text-outline-variant/50">v2.4.1-STABLE // SOC-ENV</span>
        </div>
      </div>
    </div>
  );
}
