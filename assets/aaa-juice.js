/* AAA Juice Helper (2D & 3D 通用打击感组件)
 * 提供：顿帧 Hit-stop、方向震屏、受击闪白、2D 粒子爆发与飘字伤害
 */
(function (root) {
  'use strict';

  function AaaJuice() {
    this.hitstop = 0;
    this.shake = 0;
    this.shakeX = 0;
    this.shakeY = 0;
    this.flash = 0;
    this.particles = [];
    this.floats = [];
  }

  AaaJuice.prototype.triggerHitstop = function (sec) {
    this.hitstop = Math.max(this.hitstop, sec || 0.042);
  };

  AaaJuice.prototype.addShake = function (amount) {
    this.shake = Math.min(24, this.shake + (amount || 6));
  };

  AaaJuice.prototype.addFlash = function (alpha) {
    this.flash = Math.min(0.65, Math.max(this.flash, alpha || 0.25));
  };

  AaaJuice.prototype.burst = function (x, y, color, count, speed) {
    var n = count || 12;
    var sp = speed || 140;
    for (var i = 0; i < n; i++) {
      var ang = (Math.PI * 2 * i) / n + (Math.random() - 0.5) * 0.5;
      var v = sp * (0.45 + Math.random() * 0.85);
      this.particles.push({
        x: x, y: y,
        vx: Math.cos(ang) * v,
        vy: Math.sin(ang) * v,
        life: 0.28 + Math.random() * 0.25,
        maxLife: 0.53,
        size: 2.2 + Math.random() * 3.4,
        color: color || '#2ad4c4'
      });
    }
    if (this.particles.length > 240) {
      this.particles.splice(0, this.particles.length - 240);
    }
  };

  AaaJuice.prototype.popText = function (x, y, text, color, scale) {
    this.floats.push({
      x: x, y: y, vy: -52,
      text: String(text),
      color: color || '#ffffff',
      scale: scale || 1,
      life: 0.65,
      maxLife: 0.65
    });
    if (this.floats.length > 40) this.floats.shift();
  };

  // 返回 true 表示当前帧处于顿帧中，调用方可暂停物理推进
  AaaJuice.prototype.update = function (dt) {
    if (this.shake > 0.05) {
      this.shakeX = (Math.random() * 2 - 1) * this.shake;
      this.shakeY = (Math.random() * 2 - 1) * this.shake;
      this.shake *= Math.pow(0.001, dt);
    } else {
      this.shake = 0; this.shakeX = 0; this.shakeY = 0;
    }
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 1.9);

    for (var i = this.particles.length - 1; i >= 0; i--) {
      var p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) { this.particles.splice(i, 1); continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
    }
    for (var j = this.floats.length - 1; j >= 0; j--) {
      var f = this.floats[j];
      f.life -= dt;
      if (f.life <= 0) { this.floats.splice(j, 1); continue; }
      f.y += f.vy * dt;
      f.vy *= 0.95;
    }

    if (this.hitstop > 0) {
      this.hitstop = Math.max(0, this.hitstop - dt);
      return true;
    }
    return false;
  };

  AaaJuice.prototype.draw2D = function (ctx, W, H) {
    ctx.save();
    for (var i = 0; i < this.particles.length; i++) {
      var p = this.particles[i];
      var a = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size * 0.5, p.y - p.size * 0.5, p.size, p.size);
    }
    for (var j = 0; j < this.floats.length; j++) {
      var f = this.floats[j];
      var fa = Math.max(0, f.life / f.maxLife);
      ctx.globalAlpha = fa;
      ctx.font = 'bold ' + Math.round(13 * f.scale) + 'px system-ui,sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    if (this.flash > 0.01) {
      ctx.globalAlpha = this.flash;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, W, H);
    }
    ctx.restore();
  };

  root.AaaJuice = AaaJuice;
})(window);
