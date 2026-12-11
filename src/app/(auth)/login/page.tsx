"use client";

import Image from "next/image";
import { GodzillaMark, MinduckBrand } from "@/components/brand/minduck-brand";
import AnimatedContent from "@/components/react-bits/animated-content";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2, ArrowRight, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const from = searchParams.get("from") ?? "/content";

  const [showPassword, setShowPassword] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const body = await res.json();

      if (!res.ok) {
        setError(body.error ?? "Gagal login.");
        return;
      }

      router.replace(from);
      router.refresh();
    } catch {
      setError("Tidak bisa terhubung ke server. Coba lagi.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="login-form-panel">
      <MinduckBrand className="mb-12" />
      <div className="mb-8"><span className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">SELAMAT DATANG KEMBALI</span>
        <h1 className="mt-3 text-3xl font-extrabold tracking-[-0.045em] md:text-4xl">Masuk ke Minduck<span className="text-[#ed6048]">.</span></h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">Konten dan kolaborasimu menunggu.</p>
      </div>
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="space-y-2.5"><Label htmlFor="username">Username</Label><Input id="username" name="username" autoComplete="username" placeholder="Masukkan username" className="h-13 px-5" value={username} onChange={(e) => setUsername(e.target.value)} required /></div>
        <div className="space-y-2.5"><Label htmlFor="password">Password</Label><div className="relative"><Input id="password" name="password" type={showPassword ? "text" : "password"} autoComplete="current-password" placeholder="Masukkan password" className="h-13 pl-5 pr-14" value={password} onChange={(e) => setPassword(e.target.value)} required /><button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"} aria-pressed={showPassword} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-3 text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring">{showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}</button></div></div>
        {error && <Alert variant="destructive" role="alert"><AlertDescription>{error}</AlertDescription></Alert>}
        <Button type="submit" className="mt-2 h-13 w-full justify-between px-6" disabled={isSubmitting}>{isSubmitting ? "Sedang masuk…" : "Masuk ke workspace"}{isSubmitting ? <Loader2 className="size-4 animate-spin" /> : <ArrowRight className="size-5" />}</Button>
      </form>
      <p className="mt-8 text-center text-xs leading-relaxed text-muted-foreground">Satu tempat untuk semua kerja kreatifmu.</p>
    </section>
  );
}

export default function LoginPage() {
  return (
    <main className="login-page">
      <div className="login-shell">
        <section className="login-story login-story-photo">
          <Image src="/images/login-roast-duck.jpg" alt="Bebek panggang dengan kulit keemasan, disajikan bersama saus dan garnish" fill sizes="(max-width: 767px) 100vw, (max-width: 1120px) 50vw, 560px" preload className="login-photo" />
          <div className="login-photo-shade" aria-hidden="true" />
          <span className="eyebrow">RUANG KERJA KREATIFMU</span>
          <AnimatedContent className="login-story-copy" delay={0.08} distance={22}>
            <h2>Ide di kepala.<br />Beres di <span>Minduck.</span></h2>
            <p className="mt-6 max-w-xs text-sm leading-relaxed">Rapikan konten. Temukan kolaborator.<br />Sisakan ruang untuk ide besar.</p>
          </AnimatedContent>
          <AnimatedContent className="login-mascot" delay={0.2} distance={20} duration={0.65}><GodzillaMark className="size-full" /></AnimatedContent>
          <div className="login-story-footer"><span>KONTEN & KOLABORASI</span><span>MINDUCK</span></div>
        </section>
        <Suspense fallback={<div className="login-form-panel flex items-center justify-center" role="status"><Loader2 className="size-6 animate-spin" /><span className="sr-only">Memuat form login</span></div>}><AnimatedContent className="login-form-motion" delay={0.12} distance={12}><LoginForm /></AnimatedContent></Suspense>
      </div>
    </main>
  );
}
