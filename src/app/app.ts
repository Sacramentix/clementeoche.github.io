import { Component, AfterViewInit, OnDestroy, ElementRef, ViewChild } from '@angular/core';
import { Nav } from './components/nav/nav';
import { Hero } from './components/hero/hero';
import { About } from './components/about/about';
import { Experience } from './components/experience/experience';
import { Projects } from './components/projects/projects';
import { Skills } from './components/skills/skills';
import { Contact } from './components/contact/contact';
import { Footer } from './components/footer/footer';

@Component({
  selector: 'app-root',
  imports: [Nav, Hero, About, Experience, Projects, Skills, Contact, Footer],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App implements AfterViewInit, OnDestroy {
  @ViewChild('progress') progress!: ElementRef<HTMLDivElement>;
  @ViewChild('cursorGlow') cursorGlow!: ElementRef<HTMLDivElement>;

  private cleanupFns: Array<() => void> = [];
  private countedEls = new WeakSet<HTMLElement>();
  private glowRaf = 0;

  ngAfterViewInit(): void {
    this.initTheme();
    this.initProgress();
    this.initActiveNav();
    this.initCursorGlow();
    this.initReveal();
    this.initTilt();
    this.initScheduler();
  }

  // ---- THEME ----
  private initTheme(): void {
    const root = document.documentElement;
    let theme = 'dark';
    try {
      theme = localStorage.getItem('ce_theme') || 'dark';
    } catch (e) {
      console.error(e);
    }

    const applyTheme = (t: string) => {
      root.setAttribute('data-theme', t);
      const sun = document.getElementById('ic-sun');
      const moon = document.getElementById('ic-moon');
      if (sun && moon) {
        sun.style.display = t === 'dark' ? 'none' : 'block';
        moon.style.display = t === 'dark' ? 'block' : 'none';
      }
    };
    applyTheme(theme);

    const toggle = document.getElementById('theme-toggle');
    const onToggle = () => {
      const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      try {
        localStorage.setItem('ce_theme', next);
      } catch (e) {
        console.error(e);
      }
    };
    if (toggle) {
      toggle.addEventListener('click', onToggle);
      this.cleanupFns.push(() => toggle.removeEventListener('click', onToggle));
    }
  }

  // ---- PROGRESS ----
  private initProgress(): void {
    const bar = this.progress.nativeElement;
    const onScroll = () => {
      const h = document.documentElement;
      const max = h.scrollHeight - h.clientHeight;
      const pct = max > 0 ? ((h.scrollTop || document.body.scrollTop) / max) * 100 : 0;
      bar.style.width = pct + '%';
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    this.cleanupFns.push(() => window.removeEventListener('scroll', onScroll));
    onScroll();
  }

  // ---- ACTIVE NAV ----
  private initActiveNav(): void {
    const navLinks = Array.from(document.querySelectorAll('[data-nav]'));
    const sectionIds = navLinks.map((l) => l.getAttribute('data-nav'));
    const setActive = (id: string | null) =>
      navLinks.forEach((l) => {
        const on = l.getAttribute('data-nav') === id;
        (l as HTMLElement).style.color = on ? 'var(--text)' : 'var(--dim)';
        (l as HTMLElement).style.background = on ? 'var(--accent-soft)' : 'transparent';
      });
    const updateActive = () => {
      const mid = window.innerHeight * 0.35;
      let cur = sectionIds[0];
      for (const id of sectionIds) {
        const s = id ? document.getElementById(id) : null;
        if (s && s.getBoundingClientRect().top <= mid) cur = id;
      }
      setActive(cur);
    };
    window.addEventListener('scroll', updateActive, { passive: true });
    this.cleanupFns.push(() => window.removeEventListener('scroll', updateActive));
    updateActive();
  }

  // ---- CURSOR GLOW ----
  private initCursorGlow(): void {
    const glow = this.cursorGlow.nativeElement;
    let gx = 0,
      gy = 0,
      tx = 0,
      ty = 0,
      glowOn = false;
    const onMove = (e: MouseEvent) => {
      tx = e.clientX;
      ty = e.clientY;
      if (!glowOn) {
        glow.style.opacity = '1';
        glowOn = true;
      }
    };
    window.addEventListener('mousemove', onMove, { passive: true });
    this.cleanupFns.push(() => window.removeEventListener('mousemove', onMove));

    const glowLoop = () => {
      gx += (tx - gx) * 0.12;
      gy += (ty - gy) * 0.12;
      glow.style.transform = 'translate(' + gx + 'px,' + gy + 'px) translate(-50%,-50%)';
      this.glowRaf = requestAnimationFrame(glowLoop);
    };
    glowLoop();
  }

  // ---- REVEAL (scroll-based) ----
  private initReveal(): void {
    const reveals = Array.from(document.querySelectorAll('[data-reveal]')) as HTMLElement[];
    reveals.forEach((el) => {
      const d = parseInt(el.getAttribute('data-reveal-delay') || '0', 10);
      el.style.opacity = '0';
      el.style.transform = 'translateY(30px)';
      el.style.transition =
        'opacity .8s cubic-bezier(.16,1,.3,1) ' +
        d +
        'ms, transform .8s cubic-bezier(.16,1,.3,1) ' +
        d +
        'ms';
    });

    const pending = reveals.slice();
    const revealVisible = () => {
      const vh = window.innerHeight;
      for (let i = pending.length - 1; i >= 0; i--) {
        const el = pending[i];
        if (el.getBoundingClientRect().top < vh * 0.9) {
          el.style.opacity = '1';
          el.style.transform = 'translateY(0)';
          pending.splice(i, 1);
          if (el.hasAttribute('data-count')) this.countUp(el);
          el.querySelectorAll('[data-count]').forEach((c) => this.countUp(c as HTMLElement));
        }
      }
    };
    revealVisible();
    window.addEventListener('scroll', revealVisible, { passive: true });
    window.addEventListener('resize', revealVisible, { passive: true });
    this.cleanupFns.push(() => window.removeEventListener('scroll', revealVisible));
    this.cleanupFns.push(() => window.removeEventListener('resize', revealVisible));

    const t = setTimeout(() => {
      pending.slice().forEach((el) => {
        el.style.opacity = '1';
        el.style.transform = 'translateY(0)';
        el.querySelectorAll('[data-count]').forEach((c) => this.countUp(c as HTMLElement));
      });
    }, 1400);
    this.cleanupFns.push(() => clearTimeout(t));
  }

  private countUp(el: HTMLElement): void {
    if (this.countedEls.has(el)) return;
    this.countedEls.add(el);
    const target = parseInt(el.getAttribute('data-count') || '0', 10) || 0;
    const dur = 1100;
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min((now - start) / dur, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = String(Math.round(target * eased));
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  // ---- TILT CARDS ----
  private initTilt(): void {
    document.querySelectorAll('[data-tilt]').forEach((card) => {
      const el = card as HTMLElement;
      const onMove = (e: MouseEvent) => {
        const r = el.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        el.style.transform =
          'perspective(900px) rotateX(' +
          -py * 4 +
          'deg) rotateY(' +
          px * 4 +
          'deg) translateY(-4px)';
        el.style.boxShadow = '0 28px 55px -24px rgba(0,0,0,0.32)';
      };
      const onLeave = () => {
        el.style.transform = '';
        el.style.boxShadow = '';
      };
      el.addEventListener('mousemove', onMove);
      el.addEventListener('mouseleave', onLeave);
      this.cleanupFns.push(() => {
        el.removeEventListener('mousemove', onMove);
        el.removeEventListener('mouseleave', onLeave);
      });
    });
  }

  // ---- SCHEDULER GRID ANIMATION ----
  private initScheduler(): void {
    const cells = Array.from(document.querySelectorAll('[data-cell]')) as HTMLElement[];
    const votes = [0.7, 0, 0.4, 1, 0.7, 0, 0, 0.4, 0.7, 0, 0.4, 1];
    const animateCells = () => {
      cells.forEach((c, i) => {
        setTimeout(() => {
          const v = votes[i] || 0;
          c.style.transition = 'background .4s, transform .4s';
          c.style.background =
            v > 0 ? 'oklch(0.62 0.16 152 / ' + (0.25 + v * 0.7) + ')' : '#eceae3';
          if (v >= 1) c.style.transform = 'scale(1.06)';
        }, i * 90);
      });
    };
    const projSec = document.getElementById('projets');
    const projCheck = () => {
      if (projSec && projSec.getBoundingClientRect().top < window.innerHeight * 0.7) {
        animateCells();
        window.removeEventListener('scroll', projCheck);
      }
    };
    window.addEventListener('scroll', projCheck, { passive: true });
    this.cleanupFns.push(() => window.removeEventListener('scroll', projCheck));
    projCheck();
  }

  ngOnDestroy(): void {
    this.cleanupFns.forEach((fn) => fn());
    if (this.glowRaf) cancelAnimationFrame(this.glowRaf);
  }
}
