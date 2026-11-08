import { FormEvent, useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuthStore } from "@/stores/authStore";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import { ArrowRight, ShieldAlert } from "lucide-react";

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
    (location.state as { from?: { pathname?: string } } | null)?.from?.pathname ?? "/dashboard";
  const targetRoute = from === "/" ? "/dashboard" : from;

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      await login(email, password);
      navigate(targetRoute, { replace: true });
    } catch {
      setError("Invalid operator ID or passkey.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="bg-background min-h-screen flex flex-col items-center justify-center relative overflow-hidden font-body-md text-on-surface">
      {/* Background Shaders */}
      <div className="fixed inset-0 z-[-1] overflow-hidden pointer-events-none">
          <div className="ambient-glow" style={{ top: '20%', left: '30%', opacity: 0.1, background: 'radial-gradient(circle, var(--color-primary) 0%, transparent 70%)' }}></div>
      </div>

      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-[400px] px-6 flex flex-col gap-8 z-10"
      >
        <div className="flex flex-col items-center text-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mb-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.1),_0_8px_20px_rgba(0,0,0,0.5)] logo-glow">
             <ShieldAlert className="h-6 w-6 text-primary" strokeWidth={1.5} />
          </div>
          <h1 className="text-[24px] font-bold text-on-surface tracking-tight font-display-lg">System Access</h1>
          <p className="text-[14px] text-on-surface-variant font-medium">Enter your credentials to continue</p>
        </div>
        
        <form onSubmit={handleSubmit} className="flex flex-col gap-6 glass-panel p-8 rounded-[24px]">
          <div className="space-y-2">
            <Label htmlFor="email" className="text-[11px] text-on-surface font-label-caps uppercase tracking-wider ml-1">
              Operator ID
            </Label>
            <Input 
              id="email" 
              type="email" 
              placeholder="operator@aletheia.ai"
              value={email}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setEmail(e.target.value)}
              required
            />
          </div>
          
          <div className="space-y-2">
            <div className="flex items-center justify-between ml-1">
              <Label htmlFor="password" className="text-[11px] text-on-surface font-label-caps uppercase tracking-wider">
                Passkey
              </Label>
              <a href="#" className="text-[11px] text-primary hover:text-primary-fixed transition-colors font-label-caps">FORGOT?</a>
            </div>
            <Input 
              id="password" 
              type="password" 
              placeholder="••••••••"
              value={password}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setPassword(e.target.value)}
              required
            />
          </div>
          
          {error && <p className="text-error text-[13px] font-medium text-center">{error}</p>}
          
          <Button 
            type="submit" 
            variant="premium"
            className="w-full mt-2"
            disabled={isSubmitting}
          >
            {isSubmitting ? "AUTHENTICATING..." : "AUTHENTICATE"}
            {!isSubmitting && <ArrowRight className="h-4 w-4 ml-1" />}
          </Button>
        </form>
      </motion.div>
    </div>
  );
}
