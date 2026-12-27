import { isTouchPrimaryDevice } from './device';
import { Particle } from './types';

export class ParticleSystem {
  particles: Particle[] = [];
  private readonly maxParticles = isTouchPrimaryDevice() ? 64 : 320;
  private overwriteCursor = 0;

  spawn(
    x: number,
    y: number,
    r: number,
    g: number,
    b: number,
    count = 4,
    speed = 16,
    life = 0.9,
    size = 1.4
  ) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const spd = (0.25 + Math.random() * 0.75) * speed;
      const pt: Particle = {
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        r,
        g,
        b,
        life: life * (0.65 + Math.random() * 0.55),
        maxLife: life,
        size
      };
      if (this.particles.length >= this.maxParticles) {
        this.overwriteCursor = (this.overwriteCursor + 1) % this.particles.length;
        this.particles[this.overwriteCursor] = pt;
      } else {
        this.particles.push(pt);
      }
    }
  }

  /** Angular inertial rock chips for Stone / Obsidian / Basalt / Brittle Shatter impacts */
  spawnShards(
    x: number,
    y: number,
    r: number,
    g: number,
    b: number,
    count = 3,
    speed = 26,
    life = 0.65,
    size = 1.9
  ) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const spd = (0.45 + Math.random() * 0.75) * speed;
      const pt: Particle = {
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        r,
        g,
        b,
        life: life * (0.7 + Math.random() * 0.45),
        maxLife: life,
        size: size * (0.8 + Math.random() * 0.45),
        shard: true,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 14
      };
      if (this.particles.length >= this.maxParticles) {
        this.overwriteCursor = (this.overwriteCursor + 1) % this.particles.length;
        this.particles[this.overwriteCursor] = pt;
      } else {
        this.particles.push(pt);
      }
    }
  }

  /** Subtle floating neon spore in dug void (matches the purple/cyan dots in reference) */
  spawnAmbientSpore(x: number, y: number) {
    if (this.particles.length >= this.maxParticles) return;
    const palette: [number, number, number][] = [
      [80, 240, 255],
      [215, 90, 255],
      [120, 255, 190]
    ];
    const [r, g, b] = palette[Math.floor(Math.random() * palette.length)];
    this.particles.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 2.5,
      vy: (Math.random() - 0.5) * 2.5,
      r,
      g,
      b,
      life: 2.2 + Math.random() * 2.4,
      maxLife: 4.2,
      size: 1.5
    });
  }

  update(dt: number) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.shard) {
        p.vx *= 0.91;
        p.vy *= 0.91;
        p.vy += 10 * dt;
        p.rot = (p.rot || 0) + (p.vrot || 0) * dt;
      } else {
        p.vx *= 0.94;
        p.vy *= 0.94;
      }
      p.life -= dt;
      if (p.life <= 0) {
        const last = this.particles.length - 1;
        if (i !== last) this.particles[i] = this.particles[last];
        this.particles.pop();
      }
    }
  }
}
