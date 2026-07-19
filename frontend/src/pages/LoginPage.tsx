import { FormEvent, useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuthStore } from "@/stores/authStore";
import { AnimatedGridPattern } from "@/components/magicui/AnimatedGridPattern";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { motion } from "framer-motion";
import { Fingerprint, ArrowRight, ShieldAlert, Key, User } from "lucide-react";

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
    <div className="bg-black min-h-screen flex items-center justify-center relative overflow-hidden selection:bg-primary/20">
      {/* Background */}
      <AnimatedGridPattern
        numSquares={30}
        maxOpacity={0.1}
        duration={3}
        repeatDelay={1}
        className="text-white/20"
      />
      
      {/* Container */}
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="relative z-10 w-full max-w-md px-6"
      >
        <div className="text-center mb-10">
          <h1 className="text-4xl font-bold text-primary tracking-tighter mb-2">ALETHEIA</h1>
          <div className="inline-flex items-center gap-2 bg-white/5 px-3 py-1 rounded-full border border-white/10 backdrop-blur-md">
            <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></span>
            <span className="text-xs text-white/70 uppercase tracking-widest font-semibold">Forensic Workstation</span>
          </div>
        </div>
        
        <Card className="bg-black/40 backdrop-blur-xl border-white/10 shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-primary to-transparent opacity-50"></div>
          
          <CardHeader>
            <CardTitle className="text-2xl text-white">System Access</CardTitle>
            <CardDescription className="text-white/60">Please authenticate to establish a secure session.</CardDescription>
          </CardHeader>
          
          <form onSubmit={handleSubmit}>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="email" className="text-white/70 flex items-center gap-2 text-xs uppercase tracking-wider font-semibold">
                  <User className="h-4 w-4" /> Operator ID
                </Label>
                <Input 
                  id="email" 
                  type="email" 
                  placeholder="admin@aletheia.ai"
                  value={email}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setEmail(e.target.value)}
                  className="bg-black/50 border-white/10 text-white placeholder:text-white/30 h-12 focus-visible:ring-primary focus-visible:border-primary"
                  required
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="password" className="text-white/70 flex items-center gap-2 text-xs uppercase tracking-wider font-semibold">
                  <Key className="h-4 w-4" /> Passkey
                </Label>
                <Input 
                  id="password" 
                  type="password" 
                  placeholder="••••••••••••"
                  value={password}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setPassword(e.target.value)}
                  className="bg-black/50 border-white/10 text-white placeholder:text-white/30 h-12 focus-visible:ring-primary focus-visible:border-primary"
                  required
                />
              </div>
              
              {error && <p className="text-red-400 text-sm font-medium">{error}</p>}
              
              <div className="flex items-center justify-between py-3 border-t border-b border-white/10">
                <span className="text-sm text-white/50">Or use hardware key</span>
                <Button type="button" variant="ghost" size="icon" className="h-10 w-10 rounded-full hover:bg-white/10 text-primary">
                  <Fingerprint className="h-5 w-5" />
                </Button>
              </div>
            </CardContent>
            
            <CardFooter>
              <Button 
                type="submit" 
                className="w-full bg-primary text-black hover:bg-primary/90 h-12 font-bold tracking-wide"
                disabled={isSubmitting}
              >
                {isSubmitting ? "INITIALIZING..." : "INITIALIZE SESSION"}
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </CardFooter>
          </form>
          
          <div className="pb-6 text-center">
            <p className="text-xs text-white/40 flex items-center justify-center gap-1">
              <ShieldAlert className="h-3 w-3" />
              Connection encrypted. Unauthorized access prohibited.
            </p>
          </div>
        </Card>
        
        <div className="mt-8 text-center">
          <span className="text-xs text-white/30 font-mono">v2.4.1-STABLE // SOC-ENV</span>
        </div>
      </motion.div>
    </div>
  );
}
