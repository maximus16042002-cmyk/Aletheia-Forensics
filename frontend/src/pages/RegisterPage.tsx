import React, { useState } from 'react';
import { Link, useNavigate, Navigate } from 'react-router-dom';
import { useAuthStore } from "@/stores/authStore";
import { AnimatedGridPattern } from "@/components/magicui/AnimatedGridPattern";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { motion } from "framer-motion";
import { ShieldCheck, User, Mail, Key, ArrowRight } from "lucide-react";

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
        <div className="bg-black min-h-screen flex items-center justify-center relative overflow-hidden selection:bg-primary/20 p-6">
            <AnimatedGridPattern
                numSquares={30}
                maxOpacity={0.1}
                duration={3}
                repeatDelay={1}
                className="text-white/20"
            />
            
            <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5, ease: "easeOut" }}
                className="relative z-10 w-full max-w-lg"
            >
                <div className="text-center mb-10 flex flex-col items-center">
                    <div className="w-12 h-12 rounded-full bg-white/5 border border-white/10 flex items-center justify-center mb-4">
                        <ShieldCheck className="text-primary w-6 h-6" />
                    </div>
                    <h1 className="text-4xl font-bold text-white tracking-tighter mb-2">Secure Access</h1>
                    <p className="text-sm text-white/60">Register new investigator credentials.</p>
                </div>

                <Card className="bg-black/40 backdrop-blur-xl border-white/10 shadow-2xl relative overflow-hidden">
                    <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-primary to-transparent opacity-50"></div>
                    
                    {successMessage && (
                        <div className="bg-green-500/20 border-b border-green-500/50 text-green-400 p-4 text-center text-sm font-medium">
                            {successMessage}
                        </div>
                    )}
                    
                    {error && (
                        <div className="bg-red-500/20 border-b border-red-500/50 text-red-400 p-4 text-center text-sm font-medium">
                            {error}
                        </div>
                    )}

                    {!successMessage && (
                        <form onSubmit={handleSubmit}>
                            <CardContent className="space-y-6 pt-6">
                                <div className="space-y-4">
                                    <div className="space-y-2">
                                        <Label htmlFor="fullName" className="text-white/70 flex items-center gap-2 text-xs uppercase tracking-wider font-semibold">
                                            <User className="h-4 w-4" /> Full Name
                                        </Label>
                                        <Input 
                                            id="fullName" 
                                            type="text" 
                                            placeholder="Jane Doe"
                                            value={fullName}
                                            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFullName(e.target.value)}
                                            className="bg-black/50 border-white/10 text-white placeholder:text-white/30 h-12 focus-visible:ring-primary focus-visible:border-primary"
                                            required
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="email" className="text-white/70 flex items-center gap-2 text-xs uppercase tracking-wider font-semibold">
                                            <Mail className="h-4 w-4" /> Email Address
                                        </Label>
                                        <Input 
                                            id="email" 
                                            type="email" 
                                            placeholder="jane@agency.gov"
                                            value={email}
                                            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setEmail(e.target.value)}
                                            className="bg-black/50 border-white/10 text-white placeholder:text-white/30 h-12 focus-visible:ring-primary focus-visible:border-primary"
                                            required
                                        />
                                    </div>
                                </div>

                                <div className="space-y-4 pt-4 border-t border-white/5">
                                    <div className="space-y-2">
                                        <Label htmlFor="password" className="text-white/70 flex items-center gap-2 text-xs uppercase tracking-wider font-semibold">
                                            <Key className="h-4 w-4" /> Security Passkey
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
                                    <div className="space-y-2">
                                        <Label htmlFor="confirmPassword" className="text-white/70 flex items-center gap-2 text-xs uppercase tracking-wider font-semibold">
                                            <Key className="h-4 w-4" /> Confirm Passkey
                                        </Label>
                                        <Input 
                                            id="confirmPassword" 
                                            type="password" 
                                            placeholder="••••••••••••"
                                            value={confirmPassword}
                                            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setConfirmPassword(e.target.value)}
                                            className="bg-black/50 border-white/10 text-white placeholder:text-white/30 h-12 focus-visible:ring-primary focus-visible:border-primary"
                                            required
                                        />
                                    </div>
                                </div>
                            </CardContent>
                            
                            <CardFooter className="flex flex-col gap-4">
                                <Button 
                                    type="submit" 
                                    className="w-full bg-primary text-black hover:bg-primary/90 h-12 font-bold tracking-wide"
                                    disabled={isLoading}
                                >
                                    {isLoading ? 'Registering...' : 'Submit Credentials'}
                                    <ArrowRight className="ml-2 h-5 w-5" />
                                </Button>
                                <div className="text-center text-sm text-white/50">
                                    Already have credentials? <Link to="/login" className="text-primary hover:text-blue-400 transition-colors">Authenticate Here</Link>
                                </div>
                            </CardFooter>
                        </form>
                    )}
                </Card>
            </motion.div>
        </div>
    );
}
