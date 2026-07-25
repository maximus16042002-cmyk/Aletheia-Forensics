import React, { useState } from 'react';
import { Link, useNavigate, Navigate } from 'react-router-dom';
import { useAuthStore } from "@/stores/authStore";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import { ShieldCheck, ArrowRight } from "lucide-react";

export function RegisterPage() {
    const navigate = useNavigate();
    const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

    const [fullName, setFullName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);

    if (isAuthenticated) {
        return <Navigate to="/dashboard" replace />;
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setSuccessMessage(null);

        if (password !== confirmPassword) {
            setError("Passwords do not match.");
            return;
        }

        setIsLoading(true);
        try {
            const response = await fetch('/api/v1/auth/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    full_name: fullName,
                    email: email,
                    password: password
                }),
            });

            if (response.ok) {
                setSuccessMessage("Registration successful. Please log in.");
                setTimeout(() => {
                    navigate('/login');
                }, 2000);
            } else {
                const data = await response.json();
                setError(data.detail || "Registration failed.");
            }
        } catch {
            setError("Network error occurred.");
        } finally {
            setIsLoading(false);
        }
    };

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
                className="w-full max-w-[440px] px-6 flex flex-col gap-8 z-10 py-12"
            >
                <div className="flex flex-col items-center text-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mb-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.1),_0_8px_20px_rgba(0,0,0,0.5)] logo-glow">
                        <ShieldCheck className="h-6 w-6 text-primary" strokeWidth={1.5} />
                    </div>
                    <h1 className="text-[24px] font-bold text-on-surface tracking-tight font-display-lg">Create Profile</h1>
                    <p className="text-[14px] text-on-surface-variant font-medium">Initialize your forensic investigator clearance</p>
                </div>

                {successMessage && (
                    <div className="bg-primary/10 border border-primary/20 text-primary p-4 rounded-xl text-center text-[13px] font-medium backdrop-blur-md">
                        {successMessage}
                    </div>
                )}
                
                {error && (
                    <div className="bg-error/10 border border-error/20 text-error p-4 rounded-xl text-center text-[13px] font-medium backdrop-blur-md">
                        {error}
                    </div>
                )}

                {!successMessage && (
                    <form onSubmit={handleSubmit} className="flex flex-col gap-6 glass-panel p-8 rounded-[24px]">
                        <div className="space-y-4">
                            <div className="space-y-2">
                                <Label htmlFor="fullName" className="text-[11px] text-on-surface font-label-caps uppercase tracking-wider ml-1">
                                    Full Name
                                </Label>
                                <Input 
                                    id="fullName" 
                                    type="text" 
                                    placeholder="Enter your name"
                                    value={fullName}
                                    onChange={(e) => setFullName(e.target.value)}
                                    required
                                />
                            </div>
                            
                            <div className="space-y-2">
                                <Label htmlFor="email" className="text-[11px] text-on-surface font-label-caps uppercase tracking-wider ml-1">
                                    Operator ID (Email)
                                </Label>
                                <Input 
                                    id="email" 
                                    type="email" 
                                    placeholder="operator@aletheia.ai"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    required
                                />
                            </div>
                            
                            <div className="space-y-2">
                                <Label htmlFor="password" className="text-[11px] text-on-surface font-label-caps uppercase tracking-wider ml-1">
                                    Passkey
                                </Label>
                                <Input 
                                    id="password" 
                                    type="password" 
                                    placeholder="••••••••"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    required
                                    minLength={8}
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="confirmPassword" className="text-[11px] text-on-surface font-label-caps uppercase tracking-wider ml-1">
                                    Confirm Passkey
                                </Label>
                                <Input 
                                    id="confirmPassword" 
                                    type="password" 
                                    placeholder="••••••••"
                                    value={confirmPassword}
                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                    required
                                    minLength={8}
                                />
                            </div>
                        </div>
                        
                        <Button 
                            type="submit" 
                            variant="premium"
                            className="w-full mt-2"
                            disabled={isLoading}
                        >
                            {isLoading ? "INITIALIZING..." : "INITIALIZE"}
                            {!isLoading && <ArrowRight className="h-4 w-4 ml-1" />}
                        </Button>

                        <div className="text-center pt-2">
                            <Link to="/login" className="text-[11px] text-primary hover:text-primary-fixed transition-colors font-label-caps">
                                RETURN TO SYSTEM ACCESS
                            </Link>
                        </div>
                    </form>
                )}
            </motion.div>
        </div>
    );
}
