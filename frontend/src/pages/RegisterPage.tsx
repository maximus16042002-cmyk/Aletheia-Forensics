import React, { useState } from 'react';
import { Link, useNavigate, Navigate } from 'react-router-dom';
import { useAuthStore } from "@/stores/authStore";
import './RegisterPage.css';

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
        <div className="min-h-screen flex items-center justify-center p-md lg:p-xl bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-surface-container-high/40 via-background to-background relative overflow-hidden">
            {/* Ambient background element */}
            <div className="absolute inset-0 pointer-events-none opacity-30 flex items-center justify-center">
                <div className="w-[800px] h-[800px] rounded-full bg-primary/5 blur-[120px]"></div>
            </div>
            {/* Main Registration Canvas */}
            <main className="w-full max-w-lg relative z-10">
                <div className="bg-[#121214]/80 backdrop-blur-[20px] border border-white/10 rounded-xl p-lg md:p-xl shadow-2xl flex flex-col gap-lg">
                    {/* Header Section */}
                    <div className="flex flex-col items-center text-center gap-xs mb-md">
                        <div className="w-12 h-12 rounded-full bg-surface-container-high border border-white/5 flex items-center justify-center mb-sm">
                            <span className="material-symbols-outlined text-primary text-[24px]">shield_person</span>
                        </div>
                        <h1 className="font-headline-lg text-headline-lg text-on-surface">Secure Access</h1>
                        <p className="font-body-md text-body-md text-on-surface-variant">Register new investigator credentials.</p>
                    </div>

                    {successMessage && (
                        <div className="bg-primary/20 border border-primary/50 text-primary p-4 rounded text-center">
                            {successMessage}
                        </div>
                    )}
                    
                    {error && (
                        <div className="bg-error/20 border border-error/50 text-error p-4 rounded text-center">
                            {error}
                        </div>
                    )}

                    {!successMessage && (
                        <form onSubmit={handleSubmit} className="flex flex-col gap-lg">
                            <fieldset className="flex flex-col gap-md">
                                <div className="relative group">
                                    <label className="absolute -top-3 left-0 font-label-xs text-label-xs text-on-surface-variant transition-all group-focus-within:text-primary" htmlFor="fullName">Full Name</label>
                                    <input className="glass-input w-full py-sm pt-md font-body-md text-body-md" id="fullName" name="fullName" placeholder="Jane Doe" required type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} />
                                    <span className="material-symbols-outlined absolute right-2 bottom-3 text-on-surface-variant/50 text-[18px]">person</span>
                                </div>
                                <div className="relative group mt-md">
                                    <label className="absolute -top-3 left-0 font-label-xs text-label-xs text-on-surface-variant transition-all group-focus-within:text-primary" htmlFor="email">Email Address</label>
                                    <input className="glass-input w-full py-sm pt-md font-body-md text-body-md" id="email" name="email" placeholder="jane@agency.gov" required type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
                                    <span className="material-symbols-outlined absolute right-2 bottom-3 text-on-surface-variant/50 text-[18px]">email</span>
                                </div>
                            </fieldset>

                            <fieldset className="flex flex-col gap-md">
                                <div className="relative group">
                                    <label className="absolute -top-3 left-0 font-label-xs text-label-xs text-on-surface-variant transition-all group-focus-within:text-primary" htmlFor="password">Security Passkey</label>
                                    <input className="glass-input w-full py-sm pt-md font-technical-sm text-technical-sm tracking-widest" id="password" name="password" placeholder="••••••••••••" required type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
                                    <span className="material-symbols-outlined absolute right-2 bottom-3 text-on-surface-variant/50 text-[18px] cursor-pointer hover:text-on-surface transition-colors">visibility</span>
                                </div>
                                <div className="relative group mt-md">
                                    <label className="absolute -top-3 left-0 font-label-xs text-label-xs text-on-surface-variant transition-all group-focus-within:text-primary" htmlFor="confirmPassword">Confirm Passkey</label>
                                    <input className="glass-input w-full py-sm pt-md font-technical-sm text-technical-sm tracking-widest" id="confirmPassword" name="confirmPassword" placeholder="••••••••••••" required type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
                                    <span className="material-symbols-outlined absolute right-2 bottom-3 text-on-surface-variant/50 text-[18px] cursor-pointer hover:text-on-surface transition-colors">visibility</span>
                                </div>
                            </fieldset>

                            <fieldset className="flex flex-col gap-sm mt-sm">
                                <label className="flex items-start gap-sm cursor-pointer group">
                                    <input className="glass-checkbox mt-1" required type="checkbox" />
                                    <span className="font-technical-sm text-technical-sm text-on-surface-variant group-hover:text-on-surface transition-colors">I accept the Aletheia terms of service and strictly confidential access protocols.</span>
                                </label>
                                <label className="flex items-start gap-sm cursor-pointer group">
                                    <input className="glass-checkbox mt-1" required type="checkbox" />
                                    <span className="font-technical-sm text-technical-sm text-on-surface-variant group-hover:text-on-surface transition-colors">I consent to forensic data privacy policies and audit logging of all session activities.</span>
                                </label>
                            </fieldset>

                            <div className="flex flex-col gap-md mt-sm">
                                <button type="submit" disabled={isLoading} className="btn-glow relative w-full h-12 bg-primary-container text-on-primary-container font-label-xs text-label-xs uppercase tracking-widest rounded flex items-center justify-center gap-sm overflow-hidden hover:bg-primary-fixed transition-colors">
                                    <span className="relative z-10 flex items-center justify-center gap-2">
                                        <span className="material-symbols-outlined text-[18px]">how_to_reg</span>
                                        {isLoading ? 'Registering...' : 'Submit Credentials'}
                                    </span>
                                </button>
                                <div className="text-center font-technical-sm text-technical-sm text-on-surface-variant mt-sm">
                                    Already have credentials? <Link to="/login" className="text-primary hover:text-primary-fixed underline decoration-primary/30 underline-offset-4 transition-colors">Authenticate Here</Link>
                                </div>
                            </div>
                        </form>
                    )}
                </div>
            </main>
        </div>
    );
}
