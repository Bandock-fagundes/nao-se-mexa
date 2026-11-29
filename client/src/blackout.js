// v1.1: APAGÃO entre fases. O servidor manda {type:'phase', phase, card:[l1,l2], blackout: s} quando uma chave é
// colocada na porta: as luzes piscam, tudo apaga, aparece o cartão "FASE N — ELA …" e a casa volta (com um grito dela).
// Só visual/sonoro: quem congela a partida é o servidor (ninguém se move nem morre durante o apagão).
export class Blackout {
  constructor(app) {
    this.app = app;
    let el = document.getElementById('blackout');
    if (!el) {
      el = document.createElement('div'); el.id = 'blackout'; el.className = 'hidden';
      el.innerHTML = '<div class="bo-black"></div><div class="bo-text"><div class="bo-l1"></div><div class="bo-rule"></div><div class="bo-l2"></div></div>';
      document.getElementById('stage')?.parentElement?.appendChild(el) || document.body.appendChild(el);
    }
    this.el = el; this.raf = 0; this.active = false;
  }
  q(s) { return this.el.querySelector(s); }
  play(card, secs = 5) {
    cancelAnimationFrame(this.raf);
    const [l1, l2] = card || ['', ''];
    this.q('.bo-l1').textContent = l1; this.q('.bo-l2').textContent = l2;
    for (const s of ['.bo-l1', '.bo-rule', '.bo-l2']) this.q(s).classList.remove('on');
    this.el.classList.remove('hidden'); this.active = true;
    const a = this.app.audio; try { a.play('power_down', null, { volume: 0.9 }); } catch { }
    const black = this.q('.bo-black'), start = performance.now(), dur = secs * 1000;
    let hit = false, beat = 0;
    // pisca-pisca irregular (lâmpadas morrendo) → preto → texto → luzes voltam piscando
    const flick = [0, 1, 0.2, 1, 0, 0.9, 0.4, 1];
    const step = () => {
      const t = performance.now() - start;
      let o;
      if (t < 900) o = flick[Math.floor(t / 110) % flick.length] * 0.92;
      else if (t < dur - 700) o = 1;
      else { const u = (t - (dur - 700)) / 700; o = Math.max(0, 1 - u) * (Math.random() < 0.25 ? 0.4 : 1); }
      black.style.opacity = o.toFixed(3);
      if (t > 1200) this.q('.bo-l1').classList.add('on');
      if (t > 1700) this.q('.bo-rule').classList.add('on');
      if (t > 2300) this.q('.bo-l2').classList.add('on');
      if (!hit && t > 1150) { hit = true; try { a.play('phase_hit', null, { volume: 1 }); } catch { } }
      if (t > 1400 && beat < 4 && t > 1400 + beat * 650) { beat++; try { a.play('heartbeat', null, { volume: 0.6 }); } catch { } }
      if (t > dur - 900) for (const s of ['.bo-l1', '.bo-rule', '.bo-l2']) this.q(s).classList.remove('on');
      if (t < dur) this.raf = requestAnimationFrame(step); else this.finish();
    };
    this.raf = requestAnimationFrame(step);
  }
  finish() { cancelAnimationFrame(this.raf); this.el.classList.add('hidden'); this.active = false; }
}
