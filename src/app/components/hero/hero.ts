import { Component, AfterViewInit, OnDestroy, ElementRef, ViewChild } from '@angular/core';

@Component({
  selector: 'app-hero',
  imports: [],
  templateUrl: './hero.html',
  styleUrl: './hero.css',
})
export class Hero implements AfterViewInit, OnDestroy {
  @ViewChild('term') termRef!: ElementRef<HTMLDivElement>;
  @ViewChild('net') netRef!: ElementRef<HTMLCanvasElement>;

  private termTimer: ReturnType<typeof setTimeout> | null = null;
  private netRaf = 0;
  private netResize: (() => void) | null = null;

  ngAfterViewInit(): void {
    this.initTerminal();
    this.initCanvas();
  }

  // ---- TERMINAL TYPEWRITER ----
  private initTerminal(): void {
    const term = this.termRef.nativeElement;
    if (!term) return;
    const accent = 'color:var(--accent-bright);';
    const sig = 'color:var(--signal);';
    const dim = 'color:#7d8290;';
    const lines = [
      {
        p: '$ ',
        cmd: 'whoami',
        out: '→ Analyste Développeur @ Euro-Information',
        outStyle: accent,
      },
      {
        p: '$ ',
        cmd: 'cat focus.txt',
        out: '→ Management · Produit · IA appliquée',
        outStyle: sig,
      },
      {
        p: '$ ',
        cmd: 'ls ~/projects',
        out: '→ scheduler/  files-platform/  ai-home-lab/  odysseus/',
        outStyle: dim,
      },
      { p: '$ ', cmd: 'cat ~/.now', out: '→ Toujours partant pour un beau projet.', outStyle: sig },
    ];
    let li = 0;
    const writePrompt = () => {
      if (li >= lines.length) {
        const c = document.createElement('span');
        c.textContent = '_';
        c.style.cssText = 'animation:blink 1s step-end infinite;color:var(--accent-bright);';
        const pr = document.createElement('div');
        pr.innerHTML = '<span style="color:var(--signal);">$ </span>';
        pr.appendChild(c);
        term.appendChild(pr);
        return;
      }
      const line = lines[li];
      const div = document.createElement('div');
      div.innerHTML =
        '<span style="color:var(--signal);">' + line.p + '</span><span class="cmd"></span>';
      term.appendChild(div);
      const cmdEl = div.querySelector('.cmd')!;
      let ci = 0;
      const typeChar = () => {
        if (ci <= line.cmd.length) {
          cmdEl.textContent = line.cmd.slice(0, ci);
          ci++;
          this.termTimer = setTimeout(typeChar, 38);
        } else {
          const o = document.createElement('div');
          o.style.cssText = line.outStyle + 'margin-bottom:6px;';
          o.textContent = line.out;
          term.appendChild(o);
          li++;
          this.termTimer = setTimeout(writePrompt, 360);
        }
      };
      this.termTimer = setTimeout(typeChar, 120);
    };
    this.termTimer = setTimeout(writePrompt, 700);
  }

  // ---- NODE NETWORK CANVAS ----
  private initCanvas(): void {
    const canvas = this.netRef.nativeElement;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const hero = document.getElementById('hero')!;
    let w = 0,
      h = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let nodes: Array<{ x: number; y: number; vx: number; vy: number }> = [];
    const mouse = { x: -9999, y: -9999 };
    const resize = () => {
      const r = hero.getBoundingClientRect();
      w = r.width;
      h = r.height;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(Math.round((w * h) / 16000), 90);
      nodes = [];
      for (let i = 0; i < count; i++) {
        nodes.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: (Math.random() - 0.5) * 0.35,
          vy: (Math.random() - 0.5) * 0.35,
        });
      }
    };
    resize();
    this.netResize = resize;
    window.addEventListener('resize', resize);
    hero.addEventListener('mousemove', (e) => {
      const r = hero.getBoundingClientRect();
      mouse.x = e.clientX - r.left;
      mouse.y = e.clientY - r.top;
    });
    hero.addEventListener('mouseleave', () => {
      mouse.x = -9999;
      mouse.y = -9999;
    });

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      const nodeRGB =
        getComputedStyle(document.documentElement).getPropertyValue('--node').trim() || '20,19,15';
      for (const n of nodes) {
        n.x += n.vx;
        n.y += n.vy;
        if (n.x < 0 || n.x > w) n.vx *= -1;
        if (n.y < 0 || n.y > h) n.vy *= -1;
        const dx = n.x - mouse.x,
          dy = n.y - mouse.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 150) {
          n.x += (dx / dist) * 0.6;
          n.y += (dy / dist) * 0.6;
        }
      }
      // links
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const dx = nodes[i].x - nodes[j].x,
            dy = nodes[i].y - nodes[j].y;
          const d = Math.sqrt(dx * dx + dy * dy);
          if (d < 130) {
            ctx.strokeStyle = 'rgba(' + nodeRGB + ',' + 0.16 * (1 - d / 130) + ')';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(nodes[i].x, nodes[i].y);
            ctx.lineTo(nodes[j].x, nodes[j].y);
            ctx.stroke();
          }
        }
        // link to mouse
        const mdx = nodes[i].x - mouse.x,
          mdy = nodes[i].y - mouse.y;
        const md = Math.sqrt(mdx * mdx + mdy * mdy);
        if (md < 180) {
          ctx.strokeStyle = 'rgba(' + nodeRGB + ',' + 0.28 * (1 - md / 180) + ')';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(nodes[i].x, nodes[i].y);
          ctx.lineTo(mouse.x, mouse.y);
          ctx.stroke();
        }
      }
      // dots
      for (const n of nodes) {
        ctx.fillStyle = 'rgba(' + nodeRGB + ',0.5)';
        ctx.beginPath();
        ctx.arc(n.x, n.y, 1.7, 0, Math.PI * 2);
        ctx.fill();
      }
      this.netRaf = requestAnimationFrame(draw);
    };
    draw();
  }

  ngOnDestroy(): void {
    if (this.termTimer) clearTimeout(this.termTimer);
    if (this.netRaf) cancelAnimationFrame(this.netRaf);
    if (this.netResize) window.removeEventListener('resize', this.netResize);
  }
}
