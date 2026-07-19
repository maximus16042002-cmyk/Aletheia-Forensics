import React from 'react';
import './LandingPage.css';
import { Link, Navigate } from 'react-router-dom';
import { useAuthStore } from "@/stores/authStore";
import { Spotlight } from "@/components/aceternity/Spotlight";
import { Meteors } from "@/components/magicui/Meteors";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import { ChevronRight } from "lucide-react";

export function LandingPage() {
    const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

    if (isAuthenticated) {
        return <Navigate to="/dashboard" replace />;
    }

    return (
        <div className="landing-page-root min-h-screen antialiased bg-black selection:bg-primary selection:text-black overflow-hidden flex flex-col relative">
            <Meteors number={20} className="z-0" />
            <Spotlight className="-top-40 left-0 md:left-60 md:-top-20 z-10" fill="white" />
            
            {/* TopNavBar */}
            <nav className="fixed top-0 w-full z-50 flex justify-between items-center px-6 md:px-12 h-20 bg-black/50 backdrop-blur-md border-b border-white/10 transition-all duration-300">
                <div className="flex items-center gap-4">
                    <span className="text-xl md:text-2xl font-bold text-white tracking-tight">Aletheia<span className="text-primary">.</span></span>
                </div>
                <div className="hidden md:flex items-center gap-8">
                    <Link className="text-white/70 hover:text-white transition-colors text-sm font-medium" to="/login">Features</Link>
                    <Link className="text-white/70 hover:text-white transition-colors text-sm font-medium" to="/login">Documentation</Link>
                    <Link className="text-white/70 hover:text-white transition-colors text-sm font-medium" to="/login">Pricing</Link>
                </div>
                <div className="flex items-center gap-4">
                    <Link to="/login">
                        <Button variant="ghost" className="text-white/70 hover:text-white hover:bg-white/10 hidden md:flex">
                            Sign In
                        </Button>
                    </Link>
                    <Link to="/register">
                        <Button className="bg-white text-black hover:bg-white/90">
                            Get Started
                        </Button>
                    </Link>
                </div>
            </nav>

            {/* Hero Section */}
            <header className="relative pt-32 pb-20 px-6 min-h-[100vh] flex flex-col justify-center items-center text-center z-20">
                <div className="max-w-5xl mx-auto flex flex-col items-center gap-6">
                    <motion.div 
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5 }}
                        className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-white/10 bg-white/5 backdrop-blur-md mb-4"
                    >
                        <span className="w-2 h-2 rounded-full bg-primary animate-pulse"></span>
                        <span className="text-xs font-medium text-white/70">System Status: Online | v2.4 Active</span>
                    </motion.div>
                    
                    <motion.h1 
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5, delay: 0.1 }}
                        className="text-4xl md:text-6xl lg:text-7xl font-bold text-white tracking-tight max-w-4xl leading-tight"
                    >
                        AI Powered <br className="hidden md:block" />
                        <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-blue-400">
                            Digital Forensics
                        </span> & Forgery Detection
                    </motion.h1>
                    
                    <motion.p 
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5, delay: 0.2 }}
                        className="text-base md:text-xl text-white/60 max-w-2xl mt-4"
                    >
                        An advanced forensic suite engineered for high-stakes analysis. Uncover hidden metadata, execute Error Level Analysis (ELA), and detect AI-generated media with unprecedented precision.
                    </motion.p>
                    
                    <motion.div 
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5, delay: 0.3 }}
                        className="flex flex-col sm:flex-row gap-4 mt-8 w-full sm:w-auto"
                    >
                        <Link to="/register" className="w-full sm:w-auto">
                            <Button size="lg" className="w-full sm:w-auto bg-white text-black hover:bg-white/90 text-sm font-semibold h-12 px-8">
                                Start Quick Scan
                                <ChevronRight className="ml-2 h-4 w-4" />
                            </Button>
                        </Link>
                        <Button size="lg" variant="outline" className="w-full sm:w-auto bg-transparent text-white border-white/20 hover:bg-white/10 h-12 px-8">
                            View Documentation
                        </Button>
                    </motion.div>
                </div>

                <motion.div 
                    initial={{ opacity: 0, y: 40 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.7, delay: 0.4 }}
                    className="w-full max-w-6xl mx-auto mt-20 relative h-[400px] md:h-[500px] rounded-xl overflow-hidden border border-white/10 bg-black/40 backdrop-blur-sm"
                >
                    <div className="absolute inset-0 bg-[url('https://lh3.googleusercontent.com/aida-public/AB6AXuCXxTIaJCaShKjcrWc6lU0fm7WY8buTla4RTyQuABk5wFTsKE-LgFGDXkjqFqY3bYwwx2NIxE7nYgo_Bn8zOSto48CFTVuTt2unO6YO3M22petncL5uwXe59J3BzQZSj8Qi7yfXJuZsHCI6wv61T_wIGsfctY4gkVLJnKS1-Mu3LVm29ud-prYAPFx0_qWyna-XEHbsOh53csV2McFOYTE_xZACO6bHwZ6KTA1Jsm4Ue71nT3v7u-NxtA')] bg-cover bg-center opacity-50 mix-blend-screen" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent"></div>
                </motion.div>
            </header>

            {/* Footer */}
            <footer className="w-full py-12 px-6 flex flex-col items-center gap-6 bg-black border-t border-white/5 relative z-20 mt-auto">
                <div className="text-xl font-bold text-white tracking-tight">
                    Aletheia<span className="text-primary">.</span>
                </div>
                <div className="flex flex-wrap justify-center gap-8 mb-4">
                    <Link className="text-sm text-white/50 hover:text-white transition-colors" to="/login">Resources</Link>
                    <Link className="text-sm text-white/50 hover:text-white transition-colors" to="/login">Documentation</Link>
                    <Link className="text-sm text-white/50 hover:text-white transition-colors" to="/login">Compliance</Link>
                    <Link className="text-sm text-white/50 hover:text-white transition-colors" to="/login">Privacy Policy</Link>
                </div>
                <div className="text-xs text-white/40">
                    © 2026 Aletheia Forensics. All rights reserved.
                </div>
            </footer>
        </div>
    );
}
