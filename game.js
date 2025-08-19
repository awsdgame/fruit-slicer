/* ---------- CONFIG ---------- */
const canvas   = document.getElementById('game');
const ctx      = canvas.getContext('2d');
const ui       = document.getElementById('ui');

const GRAVITY  = 0.1;
const SPAWN_MS = 1500;         // ms between spawns
const LIFE     = 10;

/* ---------- GAME STATE ---------- */
let score = 0;
let lives = LIFE;
let entities = [];
let lastSpawn = 0;

/* ---------- ENTITY CLASS ---------- */
class Fruit {
  constructor(isBomb = false) {
    this.isBomb = isBomb;
    this.r      = isBomb ? 18 : 25;
    this.x      = Math.random() * (canvas.width - 2 * this.r) + this.r;
    this.y      = canvas.height + this.r;
    this.vx     = (Math.random() - 0.5) * 6;   // horizontal throw
    this.vy     = -15 - Math.random() * 7;     // upward pop
    this.rotation = 0;
    this.spin   = (Math.random() - 0.5) * 0.3;
    this.sliced = false;
  }

  update() {
    this.vy += GRAVITY;
    this.x  += this.vx;
    this.y  += this.vy;
    this.rotation += this.spin;
  }

  draw() {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rotation);
    ctx.beginPath();
    ctx.arc(0, 0, this.r, 0, Math.PI * 2);
    ctx.fillStyle = this.isBomb ? '#222' : (['red', 'lime', 'gold', 'orange'])[Math.floor(Math.random()*4)];
    ctx.fill();
    ctx.strokeStyle = this.isBomb ? '#555' : '#fff';
    ctx.lineWidth = 2;
    ctx.stroke();
    if (this.isBomb) {
      // little fuse
      ctx.beginPath();
      ctx.moveTo(0, -this.r);
      ctx.lineTo(4, -this.r - 8);
      ctx.strokeStyle = '#aaa';
      ctx.stroke();
    }
    ctx.restore();
  }

  offScreen() {
    return this.y > canvas.height + 100;
  }
}

/* ---------- GAME LOOP ---------- */
let lastTime = 0;
function gameLoop(timestamp) {
  const delta = timestamp - lastTime;
  lastTime = timestamp;

  // Spawn
  if (timestamp - lastSpawn > SPAWN_MS) {
    lastSpawn = timestamp;
    // 20 % chance of bomb
    entities.push(new Fruit(Math.random() < 0.2));
  }

  // Update
  entities.forEach(f => f.update());

  // Remove off-screen
  entities = entities.filter(f => {
    if (f.offScreen() && !f.sliced) {
      if (!f.isBomb) loseLife();
      return false;
    }
    return true;
  });

  // Draw
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  entities.forEach(f => f.draw());
  updateUI();

  requestAnimationFrame(gameLoop);
}
requestAnimationFrame(gameLoop);

/* ---------- INPUT ---------- */
let isDown = false;
canvas.addEventListener('pointerdown', e => isDown = true);
canvas.addEventListener('pointerup',   e => isDown = false);
canvas.addEventListener('pointermove', slice);

function slice(e) {
  if (!isDown) return;
  const rect = canvas.getBoundingClientRect();
  const mx = e.clientX - rect.left;
  const my = e.clientY - rect.top;

  entities.forEach(f => {
    if (f.sliced) return;
    const dx = f.x - mx;
    const dy = f.y - my;
    if (Math.sqrt(dx*dx + dy*dy) <= f.r) {
      f.sliced = true;
      if (f.isBomb) {
        gameOver();
      } else {
        score += 10;
        spawnParticles(f.x, f.y);
      }
      // remove after hit
      setTimeout(() => entities = entities.filter(e => e !== f), 0);
    }
  });
}

/* ---------- PARTICLES ---------- */
const particles = [];
class Particle {
  constructor(x, y, color) {
    this.x = x; this.y = y;
    this.vx = (Math.random()-0.5)*4;
    this.vy = (Math.random()-0.5)*4 - 2;
    this.life = 20;
    this.color = color;
  }
  update() { this.x += this.vx; this.y += this.vy; this.life--; }
  draw() {
    ctx.globalAlpha = this.life/20;
    ctx.fillStyle = this.color;
    ctx.fillRect(this.x, this.y, 5, 5);
    ctx.globalAlpha = 1;
  }
}

function spawnParticles(x, y) {
  for (let i=0;i<12;i++) particles.push(new Particle(x, y, ['red','yellow','white'][i%3]));
}

function updateParticles() {
  particles.forEach(p => p.update());
  particles.forEach(p => p.draw());
  for (let i=particles.length-1;i>=0;i--) if (particles[i].life<=0) particles.splice(i,1);
}

/* ---------- UI / STATE ---------- */
function updateUI() {
  ui.textContent = `Score: ${score} | Lives: ${lives}`;
}

function loseLife() {
  lives--;
  if (lives <= 0) gameOver();
}

function gameOver() {
  alert(`Game Over! Final score: ${score}`);
  score = 0;
  lives = LIFE;
  entities.length = 0;
  particles.length = 0;
}

/* ---------- EXTRA POLISH ---------- */
// Hook particle update into the loop
const origLoop = gameLoop;
gameLoop = function(t) {
  origLoop(t);
  updateParticles();
};