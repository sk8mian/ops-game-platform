/* AAA Procedural Audio Engine (Zero External Assets)
 * 融合 Web Audio 合成器 + jsfxr 风格分层音效 + 自适应多阶段电子合成器 BGM
 * 首次用户交互自动解锁 AudioContext，支持一键静音与阶段切换
 */
(function (root) {
  'use strict';

  function AaaAudio() {
    this.ctx = null;
    this.master = null;
    this.bgmGain = null;
    this.sfxGain = null;
    this.muted = false;
    this.bgmOn = true;
    this.phase = 1; // 1=Cyber Cyan, 2=Amber Overdrive, 3=Molten Rage
    this.bgmTimer = null;
    this.step = 0;
    this.running = false;
    this._noiseBuf = null;
  }

  AaaAudio.prototype.unlock = function () {
    if (!this.ctx) {
      var AC = root.AudioContext || root.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.72;
      this.master.connect(this.ctx.destination);

      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.value = this.bgmOn ? 0.28 : 0;
      this.bgmFilter = this.ctx.createBiquadFilter();
      this.bgmFilter.type = 'lowpass';
      this.bgmFilter.frequency.value = 18000;
      this.bgmGain.connect(this.bgmFilter);
      this.bgmFilter.connect(this.master);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.78;
      this.sfxGain.connect(this.master);

      // 预生成 1 秒白噪声缓冲供爆炸/冲击/护盾碎裂复用
      var sr = this.ctx.sampleRate;
      var buf = this.ctx.createBuffer(1, sr, sr);
      var data = buf.getChannelData(0);
      for (var i = 0; i < sr; i++) data[i] = Math.random() * 2 - 1;
      this._noiseBuf = buf;
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(function () {});
    }
    return true;
  };

  AaaAudio.prototype.setMuted = function (m) {
    this.muted = !!m;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : 0.72, this.ctx.currentTime, 0.02);
    }
    return this.muted;
  };

  AaaAudio.prototype.toggleMute = function () {
    return this.setMuted(!this.muted);
  };

  AaaAudio.prototype.setPhase = function (p) {
    var next = Math.max(1, Math.min(3, p | 0));
    if (this.phase !== next) {
      this.phase = next;
      if (this.running) {
        this.stopBgm();
        this.startBgm(this.phase);
      }
    }
  };

  AaaAudio.prototype._osc = function (type, f0, f1, dur, vol, dest, delay) {
    if (!this.ctx || this.muted) return;
    var t = this.ctx.currentTime + (delay || 0);
    var o = this.ctx.createOscillator();
    var g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(Math.max(20, f0), t);
    if (f1 != null && f1 !== f0) {
      o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    }
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + Math.min(0.012, dur * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(dest || this.sfxGain);
    o.start(t);
    o.stop(t + dur + 0.02);
  };

  AaaAudio.prototype._noise = function (dur, vol, filterFreq, q, dest, delay) {
    if (!this.ctx || !this._noiseBuf || this.muted) return;
    var t = this.ctx.currentTime + (delay || 0);
    var src = this.ctx.createBufferSource();
    src.buffer = this._noiseBuf;
    var flt = this.ctx.createBiquadFilter();
    flt.type = 'bandpass';
    flt.frequency.setValueAtTime(filterFreq || 900, t);
    flt.Q.value = q || 1.2;
    var g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(dest || this.sfxGain);
    src.start(t);
    src.stop(t + dur + 0.02);
  };

  // 全套分层 SFX（兼容 3D Boss 战与 2D 跑酷/割草）
  AaaAudio.prototype.play = function (name) {
    if (!this.unlock() || this.muted) return;
    switch (name) {
      case 'shoot':
        this._osc('sawtooth', 760 + Math.random() * 90, 210, 0.065, 0.14);
        this._osc('triangle', 1240, 480, 0.04, 0.08);
        break;
      case 'hit':
        this._osc('square', 320 + Math.random() * 60, 120, 0.06, 0.16);
        this._noise(0.045, 0.12, 1800, 1.5);
        break;
      case 'crit':
        this._osc('sawtooth', 520, 1180, 0.09, 0.22);
        this._osc('triangle', 1040, 1560, 0.12, 0.18, null, 0.025);
        this._noise(0.08, 0.18, 2600, 1.0);
        break;
      case 'break': // 破防 / 护盾碎裂
        this._noise(0.32, 0.34, 1400, 0.8);
        this._osc('sawtooth', 420, 58, 0.36, 0.3);
        this._osc('triangle', 880, 1320, 0.18, 0.22, null, 0.04);
        this._osc('triangle', 1320, 1760, 0.22, 0.2, null, 0.11);
        break;
      case 'dash':
        this._noise(0.14, 0.22, 2200, 0.9);
        this._osc('sine', 240, 680, 0.11, 0.18);
        break;
      case 'ult': // 过载大招
        this._osc('sawtooth', 140, 620, 0.26, 0.28);
        this._osc('square', 280, 1240, 0.32, 0.22, null, 0.05);
        this._noise(0.42, 0.32, 900, 0.7, null, 0.08);
        this._osc('sine', 95, 36, 0.45, 0.36, null, 0.08);
        break;
      case 'laserCharge':
        this._osc('sawtooth', 190, 920, 0.45, 0.16);
        this._osc('sine', 380, 1400, 0.45, 0.1);
        break;
      case 'laserFire':
        this._noise(0.36, 0.28, 1200, 0.6);
        this._osc('sawtooth', 260, 72, 0.36, 0.28);
        break;
      case 'hurt':
        this._osc('sawtooth', 180, 55, 0.2, 0.3);
        this._noise(0.18, 0.26, 520, 1.0);
        break;
      case 'pickup':
      case 'coin':
        this._osc('triangle', 660, 990, 0.08, 0.18);
        this._osc('sine', 990, 1320, 0.11, 0.16, null, 0.05);
        break;
      case 'jump':
        this._osc('triangle', 260, 580, 0.11, 0.2);
        break;
      case 'slash':
        this._noise(0.08, 0.18, 2400, 1.2);
        this._osc('sawtooth', 620, 220, 0.075, 0.15);
        break;
      case 'phase':
        this._osc('sawtooth', 110, 440, 0.4, 0.26);
        this._noise(0.45, 0.26, 700, 0.8, null, 0.05);
        this._osc('triangle', 440, 220, 0.35, 0.2, null, 0.25);
        break;
      case 'win':
        [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) {
          this._osc('triangle', f, f * 1.01, 0.26, 0.22, null, i * 0.09);
        }.bind(this));
        break;
      case 'lose':
        [330, 277.18, 220, 146.83].forEach(function (f, i) {
          this._osc('sawtooth', f, f * 0.94, 0.24, 0.18, null, i * 0.11);
        }.bind(this));
        break;
      case 'cryo': // 极寒冷却波
        this._noise(0.28, 0.24, 3400, 1.8);
        this._osc('sine', 1380, 520, 0.24, 0.2);
        this._osc('triangle', 880, 1760, 0.18, 0.14, null, 0.04);
        break;
      case 'overheat':
        this._osc('square', 440, 390, 0.07, 0.12);
        this._osc('square', 440, 390, 0.07, 0.12, null, 0.09);
        break;
      case 'uiClick':
        this._osc('triangle', 920, 620, 0.035, 0.11);
        break;
      case 'agentStep':
        this._osc('sine', 520, 880, 0.08, 0.15);
        this._osc('triangle', 1040, 1320, 0.09, 0.1, null, 0.03);
        break;
      case 'agentDone':
        [523.25, 659.25, 987.77].forEach(function (f, i) {
          this._osc('triangle', f, f * 1.02, 0.18, 0.16, null, i * 0.06);
        }.bind(this));
        break;
      case 'silentMode':
        this._osc('sine', 740, 420, 0.14, 0.12);
        break;
      case 'burstMode':
        this._osc('sawtooth', 180, 640, 0.16, 0.2);
        this._noise(0.12, 0.18, 2200, 1.1);
        break;
      case 'shatter':
        this._noise(0.14, 0.26, 3200, 1.3);
        this._osc('triangle', 980, 320, 0.11, 0.2);
        this._osc('sine', 1480, 740, 0.09, 0.14, null, 0.02);
        break;
      case 'noiseWarn':
        this._osc('sawtooth', 320, 180, 0.12, 0.22);
        this._osc('square', 640, 420, 0.1, 0.16, null, 0.06);
        break;
      default:
        this._osc('sine', 520, 680, 0.06, 0.12);
    }
  };

  // 自适应三阶段电子合成器 BGM
  AaaAudio.prototype.startBgm = function (phase) {
    if (!this.unlock()) return;
    if (phase) this.phase = Math.max(1, Math.min(3, phase | 0));
    this.stopBgm();
    this.running = true;
    this.step = 0;

    var cfg = {
      1: { bpm: 118, bass: [55, 55, 65.4, 55, 73.4, 55, 65.4, 49], arp: [220, 261.6, 329.6, 392] },
      2: { bpm: 134, bass: [65.4, 65.4, 73.4, 82.4, 65.4, 98, 82.4, 73.4], arp: [261.6, 329.6, 392, 523.2] },
      3: { bpm: 152, bass: [73.4, 82.4, 73.4, 98, 73.4, 110, 98, 82.4], arp: [293.7, 349.2, 440, 587.3] }
    }[this.phase];

    var stepMs = (60000 / cfg.bpm) / 2; // 8分音符
    var self = this;
    function tick() {
      if (!self.running || !self.ctx) return;
      if (!self.muted && self.bgmOn) {
        var s = self.step;
        var bFreq = cfg.bass[s % cfg.bass.length];
        // 底鼓（每 2 步）
        if (s % 2 === 0) {
          self._osc('sine', 125, 38, 0.11, 0.34, self.bgmGain);
        }
        // 反拍军鼓/HiHat
        if (s % 4 === 2) {
          self._noise(0.08, 0.18, 1700, 1.1, self.bgmGain);
        } else if (self.phase >= 2 && s % 2 === 1) {
          self._noise(0.03, 0.08, 5200, 2.0, self.bgmGain);
        }
        // 合成器贝斯
        self._osc('sawtooth', bFreq, bFreq * 0.98, 0.14, 0.16, self.bgmGain);
        // 琶音主旋律
        if (self.phase >= 2 || s % 2 === 0) {
          var aFreq = cfg.arp[(s + (self.phase === 3 ? (s >> 2) : 0)) % cfg.arp.length];
          self._osc('triangle', aFreq, aFreq, 0.1, self.phase === 3 ? 0.13 : 0.09, self.bgmGain);
        }
      }
      self.step++;
    }
    tick();
    this.bgmTimer = setInterval(tick, stepMs);
  };

  AaaAudio.prototype.setBgmTone = function (mode) {
    if (!this.ctx || !this.bgmFilter) return;
    var t = this.ctx.currentTime;
    if (mode === 'silent') {
      this.bgmFilter.frequency.setTargetAtTime(620, t, 0.08);
      this.bgmGain.gain.setTargetAtTime(this.bgmOn ? 0.16 : 0, t, 0.08);
    } else if (mode === 'burst') {
      this.bgmFilter.frequency.setTargetAtTime(14000, t, 0.05);
      this.bgmGain.gain.setTargetAtTime(this.bgmOn ? 0.32 : 0, t, 0.05);
    } else {
      this.bgmFilter.frequency.setTargetAtTime(18000, t, 0.08);
      this.bgmGain.gain.setTargetAtTime(this.bgmOn ? 0.28 : 0, t, 0.08);
    }
  };

  AaaAudio.prototype.stopBgm = function () {
    this.running = false;
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  };

  root.AaaAudio = AaaAudio;
  root.aaaAudio = new AaaAudio();
})(window);
