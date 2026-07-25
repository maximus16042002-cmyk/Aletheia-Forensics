import React, { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuthStore } from "@/stores/authStore";
import { motion, AnimatePresence } from "framer-motion";

export function LandingPage() {
    const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
    const navigate = useNavigate();
    const [isInitializing, setIsInitializing] = useState(true);
    const [logs, setLogs] = useState<string[]>([]);
    const [showContent, setShowContent] = useState(false);

    // Boot sequence animation
    useEffect(() => {
        const bootLogs = [
            "Initializing Aletheia Kernel v4.2.1...",
            "Loading Neural Core Modules...",
            "Mounting Secure Evidence Vault...",
            "Establishing Encrypted Relay...",
            "System Online."
        ];
        
        let index = 0;
        const interval = setInterval(() => {
            if (index < bootLogs.length) {
                setLogs(prev => [...prev, bootLogs[index]]);
                index++;
            } else {
                clearInterval(interval);
                setTimeout(() => {
                    setIsInitializing(false);
                    setTimeout(() => setShowContent(true), 500);
                }, 800);
            }
        }, 300);

        return () => clearInterval(interval);
    }, []);

    if (isAuthenticated) {
        return <Navigate to="/dashboard" replace />;
    }

    return (
        <div className="bg-background text-on-surface antialiased min-h-screen relative overflow-x-hidden selection:bg-primary/30 selection:text-primary">
            {/* Background Shaders */}
            <div className="fixed inset-0 z-[-1] overflow-hidden pointer-events-none">
                <div className="ambient-glow" style={{ top: '10%', left: '20%', opacity: 0.15, background: 'radial-gradient(circle, var(--color-primary) 0%, transparent 70%)' }}></div>
                <div className="ambient-glow" style={{ bottom: '10%', right: '10%', opacity: 0.1, background: 'radial-gradient(circle, var(--color-tertiary) 0%, transparent 70%)' }}></div>
            </div>

            <AnimatePresence>
                {isInitializing && (
                    <motion.div 
                        initial={{ opacity: 1 }}
                        exit={{ opacity: 0, scale: 1.1, filter: "blur(10px)" }}
                        transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
                        className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-background"
                    >
                        <motion.div 
                            animate={{ opacity: [0.5, 1, 0.5] }} 
                            transition={{ repeat: Infinity, duration: 2 }}
                            className="w-16 h-16 rounded-[12px] bg-white/5 border border-white/10 flex items-center justify-center shadow-[0_0_30px_rgba(173,198,255,0.15)] mb-8 logo-glow"
                        >
                            <svg className="w-8 h-8 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 11c0 3.517-1.009 6.799-2.753 9.571m-3.44-2.04l.054-.09A13.916 13.916 0 008 11a4 4 0 118 0c0 1.017-.07 2.019-.203 3m-2.118 6.844A21.88 21.88 0 0015.171 17m3.839 1.132c.645-2.266.99-4.659.99-7.132A8 8 0 008 4.07M3 15.364c.64-1.319 1-2.8 1-4.364 0-1.457.39-2.823 1.07-4" />
                            </svg>
                        </motion.div>
                        <div className="font-mono-data text-on-surface-variant text-[11px] flex flex-col gap-1.5 min-h-[120px] w-80">
                            {logs.map((log, i) => (
                                <motion.div 
                                    key={i}
                                    initial={{ opacity: 0, y: 5 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    className="flex items-center gap-2"
                                >
                                    <span className="text-primary/70">{" > "}</span>
                                    {log}
                                </motion.div>
                            ))}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {showContent && (
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
                >
                    {/* TopNavBar */}
                    <nav className="fixed top-6 left-1/2 -translate-x-1/2 z-40 flex items-center justify-between px-2 py-2 w-[90%] max-w-5xl bg-white/[0.02] backdrop-blur-3xl rounded-2xl border border-white/5 shadow-[0_8px_32px_rgba(0,0,0,0.4)] transition-transform">
                        <div className="flex items-center gap-3 pl-4">
                            <div className="w-6 h-6 rounded flex items-center justify-center text-primary">
                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 11c0 3.517-1.009 6.799-2.753 9.571m-3.44-2.04l.054-.09A13.916 13.916 0 008 11a4 4 0 118 0c0 1.017-.07 2.019-.203 3m-2.118 6.844A21.88 21.88 0 0015.171 17m3.839 1.132c.645-2.266.99-4.659.99-7.132A8 8 0 008 4.07M3 15.364c.64-1.319 1-2.8 1-4.364 0-1.457.39-2.823 1.07-4" />
                                </svg>
                            </div>
                            <span className="font-label-caps tracking-widest font-semibold text-[11px] text-on-surface">ALETHEIA</span>
                        </div>
                        <div className="hidden md:flex items-center gap-8 font-label-caps text-[11px] tracking-wider text-on-surface-variant">
                            <a className="text-primary hover:text-primary-fixed transition-colors" href="#">PLATFORM</a>
                            <a className="hover:text-on-surface transition-colors" href="#">INTELLIGENCE</a>
                            <a className="hover:text-on-surface transition-colors" href="#">SECURITY</a>
                        </div>
                        <div className="pr-2">
                            <button 
                                onClick={() => navigate('/login')}
                                className="bg-white/5 backdrop-blur-md text-white font-label-caps text-[11px] tracking-wider px-5 py-2.5 rounded-xl border border-white/10 hover:bg-white/10 hover:border-white/20 transition-all duration-300 shadow-[0_4px_20px_rgba(0,0,0,0.2)] hover-lift"
                            >
                                SYSTEM LOGIN
                            </button>
                        </div>
                    </nav>

                    {/* Hero Section */}
                    <main className="relative pt-48 pb-32 px-6 max-w-6xl mx-auto flex flex-col items-center text-center z-10">
                        <motion.h1 
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.2, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                            className="font-display-lg text-[64px] leading-[1.1] tracking-[-0.02em] font-bold max-w-4xl mx-auto mb-6 text-on-surface"
                        >
                            Truth Through <br />
                            <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary via-tertiary to-primary animate-pulse">
                                Immutable Evidence.
                            </span>
                        </motion.h1>
                        
                        <motion.p 
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.3, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                            className="font-body-md text-lg text-on-surface-variant max-w-2xl mx-auto mb-12"
                        >
                            Advanced forensic OS for digital investigators. Detect AI synthesis, 
                            analyze deep metadata, and establish cryptographic chains of custody 
                            with military-grade precision.
                        </motion.p>
                        
                        <motion.div 
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.4, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                            className="flex items-center justify-center gap-4"
                        >
                            <button 
                                onClick={() => navigate('/register')}
                                className="bg-primary/20 backdrop-blur-xl border border-primary/30 text-white font-label-caps text-[11px] tracking-wider px-8 py-4 rounded-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.2),_0_10px_40px_rgba(173,198,255,0.15)] hover:bg-primary/30 hover:border-primary/50 transition-all duration-300 hover-lift group flex items-center gap-3"
                            >
                                INITIATE WORKSPACE
                                <svg className="w-4 h-4 group-hover:translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                                </svg>
                            </button>
                        </motion.div>
                    </main>

                    {/* Centerpiece OS Preview */}
                    <section className="relative px-6 max-w-[1400px] mx-auto pb-40 z-10">
                        <motion.div 
                            initial={{ opacity: 0, y: 40 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.6, duration: 1, ease: [0.16, 1, 0.3, 1] }}
                            className="relative w-full aspect-[16/9] md:aspect-[21/9] rounded-[24px] overflow-hidden glass-panel border border-white/10 shadow-[0_32px_80px_-16px_rgba(0,0,0,0.8),_inset_0_1px_0_rgba(255,255,255,0.1)] p-1 bg-black/40 backdrop-blur-3xl"
                        >
                            {/* Abstract Mockup UI inside */}
                            <div className="w-full h-full rounded-[20px] bg-surface-container overflow-hidden flex relative">
                                {/* Mock Sidebar */}
                                <div className="w-48 h-full border-r border-white/5 bg-black/20 p-4 flex flex-col gap-4">
                                    <div className="h-6 w-24 bg-white/5 rounded"></div>
                                    <div className="h-8 w-full bg-white/10 rounded mt-4"></div>
                                    <div className="h-8 w-full bg-white/5 rounded"></div>
                                    <div className="h-8 w-full bg-white/5 rounded"></div>
                                </div>
                                {/* Mock Main Area */}
                                <div className="flex-1 p-6 flex flex-col gap-6 relative">
                                    {/* Scanline effect */}
                                    <div className="absolute top-0 left-0 w-full h-[1px] bg-primary/20 shadow-[0_0_10px_rgba(173,198,255,0.5)] animate-[scan_4s_linear_infinite]" />
                                    
                                    <div className="h-10 w-64 bg-white/5 rounded-lg"></div>
                                    <div className="flex-1 grid grid-cols-3 gap-6">
                                        <div className="col-span-2 rounded-xl bg-white/5 border border-white/5 relative overflow-hidden flex items-center justify-center">
                                            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(173,198,255,0.1)_0,transparent_50%)]"></div>
                                            {/* Fake Image Placeholder */}
                                            <div className="w-64 h-64 border border-white/10 rounded border-dashed flex items-center justify-center">
                                                <svg className="w-12 h-12 text-white/10" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                                </svg>
                                            </div>
                                        </div>
                                        <div className="col-span-1 flex flex-col gap-6">
                                            <div className="h-32 rounded-xl bg-white/5 border border-white/5 p-4 flex flex-col gap-3">
                                                <div className="h-4 w-20 bg-white/10 rounded"></div>
                                                <div className="h-8 w-3/4 bg-primary/20 rounded"></div>
                                                <div className="h-2 w-full bg-white/5 rounded mt-auto"></div>
                                            </div>
                                            <div className="flex-1 rounded-xl bg-white/5 border border-white/5 p-4 flex flex-col gap-3">
                                                <div className="h-4 w-24 bg-white/10 rounded mb-2"></div>
                                                <div className="h-3 w-full bg-white/5 rounded"></div>
                                                <div className="h-3 w-5/6 bg-white/5 rounded"></div>
                                                <div className="h-3 w-4/6 bg-white/5 rounded"></div>
                                                <div className="h-3 w-full bg-white/5 rounded"></div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    </section>
                </motion.div>
            )}
        </div>
    );
}
