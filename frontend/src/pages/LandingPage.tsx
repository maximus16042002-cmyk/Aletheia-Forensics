import React from 'react';
import './LandingPage.css';
import { Link, Navigate } from 'react-router-dom';
import { useAuthStore } from "@/stores/authStore";

export function LandingPage() {
    const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

    if (isAuthenticated) {
        return <Navigate to="/dashboard" replace />;
    }

    return (
        <div className="landing-page-root antialiased selection:bg-[#3192fc] selection:text-[#002a53]">
            
{/* TopNavBar */}
<nav className="fixed top-0 w-full z-50 flex justify-between items-center px-lg h-16 bg-surface/70 backdrop-blur-xl border-b border-white/10 transition-all duration-300">
<div className="flex items-center gap-md">
<span className="font-headline-md text-headline-md font-bold text-primary tracking-tight">Aletheia Forensic</span>
</div>
<div className="hidden md:flex items-center gap-gutter">
<Link className="text-primary font-bold border-b-2 border-primary pb-1 font-body-md text-body-md" to="/dashboard">Cases</Link>
<Link className="text-on-surface-variant font-medium font-body-md text-body-md hover:text-primary transition-colors duration-200" to="/dashboard">Archive</Link>
</div>
<div className="flex items-center gap-md">
<Link to="/login" className="hidden md:flex items-center justify-center bg-primary text-on-primary font-technical-sm text-technical-sm px-md py-sm rounded-lg hover:bg-primary-container transition-colors duration-200 active:scale-95">
                New Investigation
            </Link>
<div className="flex items-center gap-sm">
<button className="p-sm text-on-surface-variant hover:text-primary transition-colors duration-200 rounded-full hover:bg-white/5 active:scale-95">
<span className="material-symbols-outlined" style={{ fontVariationSettings: `"FILL" 0` }}>notifications</span>
</button>
<button className="p-sm text-on-surface-variant hover:text-primary transition-colors duration-200 rounded-full hover:bg-white/5 active:scale-95">
<span className="material-symbols-outlined" style={{ fontVariationSettings: `"FILL" 0` }}>settings</span>
</button>
<div className="w-8 h-8 rounded-full overflow-hidden border border-white/10 ml-sm cursor-pointer">
<img alt="Investigator Profile" className="w-full h-full object-cover" data-alt="A macro shot of a sleek, obsidian black cybernetic eye lens, representing a high-tech investigator avatar. Deep blue glowing accents. Minimalist, premium, low-light clinical studio photography. Extreme depth of field." src="https://lh3.googleusercontent.com/aida-public/AB6AXuBOBobHnkNaNH5EvMvSxO98W1VLWhp-lVkj2G01Zcp26qULs-b2ImkrHKREai2OWZqc4pSgGE9_H8nsd_EZX6G7E7ybnTDvYaKM-xp99sdp_fa1-g7NQBo1M6rFWHiZ32XB31Mis3htGV65PeUIOWLFstWE27Z6lONcxypl-tRv-QGemkZHO_LtEry5Rl-EfsZ-LU3sHdr5E-Dec5wleZeF1GnmDSUG6fxzE8reXf8rxzf1pgQKadUkZA"/>
</div>
</div>
</div>
</nav>
{/* Hero Section */}
<header className="relative pt-32 pb-2xl px-margin min-h-[921px] flex flex-col justify-center items-center text-center">
<div className="hero-glow"></div>
<div className="max-w-4xl mx-auto z-10 flex flex-col items-center gap-lg">
<div className="inline-flex items-center gap-sm px-sm py-xs rounded-full border border-white/10 bg-white/5 backdrop-blur-md mb-md">
<span className="w-2 h-2 rounded-full bg-primary animate-pulse"></span>
<span className="font-technical-sm text-technical-sm text-on-surface-variant">System Status: Online | v2.4 Active</span>
</div>
<h1 className="font-display-lg text-display-lg text-on-surface tracking-tight max-w-3xl leading-tight">
                AI Powered <br/> <span className="text-primary">Digital Forensics</span> &amp; Forgery Detection
            </h1>
<p className="font-body-lg text-body-lg text-on-surface-variant max-w-2xl mt-md">
                An advanced forensic suite engineered for high-stakes analysis. Uncover hidden metadata, execute Error Level Analysis (ELA), and detect AI-generated media with unprecedented precision.
            </p>
<div className="flex flex-col sm:flex-row gap-md mt-xl">
<Link to="/login" className="px-gutter py-md bg-primary text-on-primary font-technical-sm text-technical-sm rounded-lg hover:bg-primary-container transition-colors duration-200 active:scale-95 flex items-center justify-center gap-sm shadow-[0_0_15px_rgba(166,200,255,0.2)]">
<span className="material-symbols-outlined" style={{ fontVariationSettings: `"FILL" 1` }}>play_arrow</span>
                    Start Quick Scan
                </Link>
<button className="px-gutter py-md glass-panel text-on-surface font-technical-sm text-technical-sm rounded-lg hover:bg-white/10 transition-colors duration-200 active:scale-95 flex items-center justify-center gap-sm">
                    View Documentation
                </button>
</div>
</div>
<div className="w-full max-w-6xl mx-auto mt-2xl relative h-[400px] rounded-xl overflow-hidden glass-panel border border-white/10">
{/* 3D Tech Visual Placeholder */}
<div className="absolute inset-0 bg-surface-container-low flex items-center justify-center">
<img alt="AI Forensics Visualization" className="w-full h-full object-cover opacity-60 mix-blend-screen" data-alt="A high-end 3D rendering of a translucent glass cube intersecting with a dark metallic sphere, illuminated by pulsing electric blue neural network lines. The scene is set in an infinite obsidian void, conveying advanced AI data analysis and cryptography. Clinical, hyper-realistic, dark mode aesthetic." src="https://lh3.googleusercontent.com/aida-public/AB6AXuCXxTIaJCaShKjcrWc6lU0fm7WY8buTla4RTyQuABk5wFTsKE-LgFGDXkjqFqY3bYwwx2NIxE7nYgo_Bn8zOSto48CFTVuTt2unO6YO3M22petncL5uwXe59J3BzQZSj8Qi7yfXJuZsHCI6wv61T_wIGsfctY4gkVLJnKS1-Mu3LVm29ud-prYAPFx0_qWyna-XEHbsOh53csV2McFOYTE_xZACO6bHwZ6KTA1Jsm4Ue71nT3v7u-NxtA"/>
<div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-transparent"></div>
</div>
</div>
</header>
{/* Footer */}
<footer className="w-full py-xl px-margin flex flex-col items-center gap-md bg-surface-container-lowest border-t border-white/5 mt-2xl relative z-10">
<div className="font-headline-md text-headline-md text-primary font-bold tracking-tight mb-sm">
            Aletheia
        </div>
<div className="flex flex-wrap justify-center gap-lg mb-md">
<Link className="font-label-xs text-label-xs text-on-surface-variant hover:text-on-surface transition-colors" to="/dashboard">Resources</Link>
<Link className="font-label-xs text-label-xs text-on-surface-variant hover:text-on-surface transition-colors" to="/dashboard">Documentation</Link>
<Link className="font-label-xs text-label-xs text-on-surface-variant hover:text-on-surface transition-colors" to="/dashboard">Compliance</Link>
<Link className="font-label-xs text-label-xs text-on-surface-variant hover:text-on-surface transition-colors" to="/dashboard">Privacy Policy</Link>
</div>
<div className="font-label-xs text-label-xs text-on-surface-variant opacity-60">
            © 2024 Aletheia Forensics. All rights reserved.
        </div>
</footer>

        </div>
    );
}
