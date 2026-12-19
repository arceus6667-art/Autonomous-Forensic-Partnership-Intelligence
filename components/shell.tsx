'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Menu, Moon, Sun, X } from 'lucide-react';
import { nav } from '@/lib/research-content';

export function Mark() {
  return <svg viewBox="0 0 36 36" width="34" height="34" fill="none" aria-hidden="true"><path d="M18 2.5 31.5 10v16L18 33.5 4.5 26V10Z" stroke="currentColor" strokeWidth="1.3"/><path d="m4.5 10 13.5 8 13.5-8M18 18v15.5M11 14v8l7 4 7-4v-8m-14 0 7-4 7 4" stroke="currentColor" strokeWidth="1.2"/><circle cx="18" cy="18" r="2.2" fill="currentColor"/></svg>;
}

export function Header() {
  const pathname = usePathname().replace(/\/$/, '') || '/';
  const [menuFor, setMenuFor] = useState<string | null>(null);
  const [light, setLight] = useState<boolean | null>(null);
  const [progress, setProgress] = useState(0);
  const menuButton = useRef<HTMLButtonElement>(null);
  const navigation = useRef<HTMLElement>(null);
  const open = menuFor === pathname;
  useEffect(() => {
    function update() {
      const height = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(height > 0 ? window.scrollY / height : 0);
    }
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => { window.removeEventListener('scroll', update); window.removeEventListener('resize', update); };
  }, [pathname]);
  useEffect(() => {
    if (!open) return;
    function close(event: KeyboardEvent) { if (event.key === 'Escape') { setMenuFor(null); menuButton.current?.focus(); } }
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [open]);
  function toggleTheme() {
    const next = document.documentElement.dataset.theme !== 'light';
    document.documentElement.dataset.theme = next ? 'light' : 'dark';
    try { localStorage.setItem('afpi-theme', next ? 'light' : 'dark'); } catch {}
    setLight(next);
  }
  return <header className={progress > .01 ? 'topbar scrolled' : 'topbar'}>
    <div className="top-inner">
      <Link className="brand" href="/" aria-label="AFPI home"><Mark /><span>AFPI</span></Link>
      <nav ref={navigation} id="primary-nav" className={open ? 'primary-nav expanded' : 'primary-nav'} aria-label="Main navigation">
        {nav.map(([label, href]) => <Link href={href} key={href} aria-current={pathname === href ? 'page' : undefined} onClick={() => setMenuFor(null)}>{label}</Link>)}
      </nav>
      <div className="top-actions">
        <button type="button" className="icon-btn theme" onClick={toggleTheme} aria-label="Toggle reading theme" aria-pressed={light ?? undefined}><Sun className="sun" size={18} /><Moon className="moon" size={18} /></button>
        <Link className="button primary header-launch" href="/lab">Launch AFPI Lab <ArrowUpRight size={15}/></Link>
        <button ref={menuButton} type="button" className="icon-btn menu-button" aria-label={open ? 'Close navigation' : 'Open navigation'} aria-expanded={open} aria-controls="primary-nav" onClick={event => { setMenuFor(open ? null : pathname); if (!open && event.detail === 0) requestAnimationFrame(() => navigation.current?.querySelector("a")?.focus()); }}>{open ? <X size={20}/> : <Menu size={20}/>}</button>
      </div>
    </div>
    <div className="scroll-progress" aria-hidden="true" style={{ transform: 'scaleX(' + progress + ')' }}/>
  </header>;
}

export function Footer({ name, email, department, institution }: { name: string; email: string; department: string; institution: string }) {
  return <footer className="footer"><div className="wrap footer-main"><div><Link className="brand" href="/"><Mark/><span>AFPI Research Initiative</span></Link><p>Proposed by {name}<br/>{department}<br/>{institution}</p></div><nav aria-label="Footer navigation">
    <Link href="/research">Research</Link><Link href="/architecture">Documentation</Link><Link href="/publications">Publications</Link><Link href="/lab">Laboratory</Link><a href={'mailto:' + email}>Contact</a><Link href="/about#research-ethics">Research Ethics</Link><Link href="/about#privacy">Privacy Policy</Link>
  </nav></div><div className="wrap footer-end"><span>Independent research initiative · Mumbai, India</span><span>Academic affiliation is listed for identification. No institutional endorsement is implied.</span></div></footer>;
}
