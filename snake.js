// ========== SNAKE GAME ==========
(function () {
  const canvas = document.getElementById('snakeCanvas');
  const ctx = canvas.getContext('2d');
  const COLS = 20, ROWS = 20;
  const CELL = canvas.width / COLS; // 400px internal canvas always

  // ---- Responsive canvas display size ----
  function resizeCanvas() {
    const wrapper = document.querySelector('.canvas-wrapper');
    if (!wrapper) return;
    const size = Math.min(wrapper.clientWidth - 8, 400);
    canvas.style.width  = size + 'px';
    canvas.style.height = size + 'px';
  }
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  let snake, dir, nextDir, food, bonus, score, level, speed, loop, running, paused;

  const COLORS = {
    head: '#00ff88', body: ['#00cc6a', '#00aa55', '#008844'],
    food: '#f59e0b', bonus: '#f87171', bg: '#0d1117',
    grid: 'rgba(255,255,255,0.03)',
  };

  function init() {
    snake = [{ x: 10, y: 10 }, { x: 9, y: 10 }, { x: 8, y: 10 }];
    dir = { x: 1, y: 0 }; nextDir = { x: 1, y: 0 };
    score = 0; level = 1; speed = 150; bonus = null;
    running = true; paused = false;
    placeFood(); updateScoreDisplay();
    document.getElementById('snakeOverlay').style.display = 'none';
  }

  function placeFood() {
    do { food = { x: Math.floor(Math.random() * COLS), y: Math.floor(Math.random() * ROWS) }; }
    while (snake.some(s => s.x === food.x && s.y === food.y));
  }

  function placeBonus() {
    do { bonus = { x: Math.floor(Math.random() * COLS), y: Math.floor(Math.random() * ROWS), timer: 60 }; }
    while (snake.some(s => s.x === bonus.x && s.y === bonus.y) || (food.x === bonus.x && food.y === bonus.y));
  }

  function updateScoreDisplay() {
    document.getElementById('snakeScore').textContent = score;
    document.getElementById('snakeLevel').textContent = level;
    const best = Math.max(score, parseInt(document.getElementById('snakeBest').textContent) || 0);
    document.getElementById('snakeBest').textContent = best;
  }

  function gameOver() {
    running = false; clearInterval(loop);
    const best = parseInt(document.getElementById('snakeBest').textContent) || 0;
    document.getElementById('snakeOverlay').style.display = 'flex';
    document.getElementById('overlayTitle').textContent = 'انتهت اللعبة!';
    document.getElementById('overlayMsg').textContent = `نقاطك: ${score} | الأعلى: ${best}`;
    document.getElementById('snakeStartBtn').textContent = 'العب مجدداً';
    vibrate([100, 50, 100]); // Game over pattern
    if (score > 0) setTimeout(() => showNameModal(score), 300);
  }

  function drawGrid() {
    ctx.fillStyle = COLORS.bg; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = COLORS.grid; ctx.lineWidth = 0.5;
    for (let c = 0; c <= COLS; c++) { ctx.beginPath(); ctx.moveTo(c * CELL, 0); ctx.lineTo(c * CELL, canvas.height); ctx.stroke(); }
    for (let r = 0; r <= ROWS; r++) { ctx.beginPath(); ctx.moveTo(0, r * CELL); ctx.lineTo(canvas.width, r * CELL); ctx.stroke(); }
  }

  function drawRoundRect(x, y, w, h, r, fill) {
    ctx.fillStyle = fill; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill();
  }

  function drawFood() {
    const pad = 4, cx = food.x * CELL + CELL / 2, cy = food.y * CELL + CELL / 2;
    ctx.shadowColor = COLORS.food; ctx.shadowBlur = 12;
    drawRoundRect(food.x * CELL + pad, food.y * CELL + pad, CELL - pad * 2, CELL - pad * 2, 6, COLORS.food);
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ctx.beginPath(); ctx.arc(cx - 3, cy - 3, 3, 0, Math.PI * 2); ctx.fill();
  }

  function drawBonus() {
    if (!bonus) return;
    const pad = 3, pulse = Math.sin(Date.now() / 150) * 2;
    ctx.shadowColor = COLORS.bonus; ctx.shadowBlur = 15 + pulse;
    drawRoundRect(bonus.x * CELL + pad, bonus.y * CELL + pad, CELL - pad * 2, CELL - pad * 2, 8, COLORS.bonus);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fff'; ctx.font = `bold ${CELL * 0.5}px Arial`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('★', bonus.x * CELL + CELL / 2, bonus.y * CELL + CELL / 2);
  }

  function drawSnake() {
    snake.forEach((seg, i) => {
      const pad = i === 0 ? 1 : 2;
      const color = i === 0 ? COLORS.head : COLORS.body[Math.min(i - 1, COLORS.body.length - 1)];
      if (i === 0) { ctx.shadowColor = COLORS.head; ctx.shadowBlur = 10; }
      drawRoundRect(seg.x * CELL + pad, seg.y * CELL + pad, CELL - pad * 2, CELL - pad * 2, i === 0 ? 8 : 5, color);
      ctx.shadowBlur = 0;
      if (i === 0) {
        ctx.fillStyle = '#000';
        const ex1 = seg.x * CELL + (dir.y !== 0 ? CELL * 0.35 : CELL * 0.65);
        const ey1 = seg.y * CELL + (dir.x !== 0 ? CELL * 0.35 : CELL * 0.65);
        const ex2 = seg.x * CELL + (dir.y !== 0 ? CELL * 0.65 : CELL * 0.65);
        const ey2 = seg.y * CELL + (dir.x !== 0 ? CELL * 0.35 : CELL * 0.35);
        ctx.beginPath(); ctx.arc(ex1, ey1, 2.5, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(ex2, ey2, 2.5, 0, Math.PI * 2); ctx.fill();
      }
    });
  }

  function step() {
    if (!running || paused) return;
    dir = { ...nextDir };
    const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
    if (head.x < 0 || head.x >= COLS || head.y < 0 || head.y >= ROWS) return gameOver();
    if (snake.some(s => s.x === head.x && s.y === head.y)) return gameOver();
    snake.unshift(head);
    // Eat food
    if (head.x === food.x && head.y === food.y) {
      score += level * 10;
      vibrate(30); // Short feedback
      if (score % 50 === 0 && !bonus) placeBonus();
      if (score % 100 === 0) { level++; speed = Math.max(60, speed - 10); restartLoop(); }
      placeFood();
    } else { snake.pop(); }
    // Eat bonus
    if (bonus && head.x === bonus.x && head.y === bonus.y) {
      score += level * 30;
      vibrate(60); // Stronger feedback
      bonus = null;
    }
    if (bonus) { bonus.timer--; if (bonus.timer <= 0) bonus = null; }
    updateScoreDisplay(); render();
  }

  function render() { drawGrid(); drawFood(); drawBonus(); drawSnake(); }
  function restartLoop() { clearInterval(loop); loop = setInterval(step, speed); }
  function startGame() { clearInterval(loop); resizeCanvas(); init(); loop = setInterval(step, speed); render(); }

  window.stopSnake = function () {
    running = false; clearInterval(loop);
    document.getElementById('snakeOverlay').style.display = 'flex';
    document.getElementById('overlayTitle').textContent = 'جاهز؟';
    document.getElementById('overlayMsg').textContent = 'استخدم الأسهم أو اسحب على الشاشة';
    document.getElementById('snakeStartBtn').textContent = 'ابدأ اللعبة';
  };

  // ---- Keyboard ----
  document.addEventListener('keydown', e => {
    if (!document.getElementById('snakeModal').classList.contains('active')) return;
    const map = {
      ArrowUp:{x:0,y:-1}, w:{x:0,y:-1}, W:{x:0,y:-1},
      ArrowDown:{x:0,y:1}, s:{x:0,y:1}, S:{x:0,y:1},
      ArrowLeft:{x:-1,y:0}, a:{x:-1,y:0}, A:{x:-1,y:0},
      ArrowRight:{x:1,y:0}, d:{x:1,y:0}, D:{x:1,y:0},
    };
    if (map[e.key]) { e.preventDefault(); const nd=map[e.key]; if(nd.x !== -dir.x || nd.y !== -dir.y) nextDir=nd; }
    if (e.key === 'p' || e.key === 'P') paused = !paused;
  });

  // ---- D-Pad: touchstart for instant response ----
  function applyDir(nd) { if (running && (nd.x !== -dir.x || nd.y !== -dir.y)) nextDir = nd; }
  const dpad = { dUp:{x:0,y:-1}, dDown:{x:0,y:1}, dLeft:{x:-1,y:0}, dRight:{x:1,y:0} };
  Object.entries(dpad).forEach(([id, nd]) => {
    const btn = document.getElementById(id);
    btn.addEventListener('touchstart', e => { e.preventDefault(); applyDir(nd); }, { passive: false });
    btn.addEventListener('click', () => applyDir(nd));
  });

  // ---- Swipe on canvas wrapper ----
  let swipeStartX = 0, swipeStartY = 0;
  const wrapper = document.querySelector('.canvas-wrapper');

  wrapper.addEventListener('touchstart', e => {
    if (running) e.preventDefault(); // Prevent scroll while playing
    swipeStartX = e.touches[0].clientX;
    swipeStartY = e.touches[0].clientY;
  }, { passive: false });

  wrapper.addEventListener('touchend', e => {
    if (!running) return;
    const dx = e.changedTouches[0].clientX - swipeStartX;
    const dy = e.changedTouches[0].clientY - swipeStartY;
    const absDx = Math.abs(dx), absDy = Math.abs(dy);
    if (Math.max(absDx, absDy) < 25) {
      // Short tap = pause/unpause
      if (running) paused = !paused;
      return;
    }
    if (absDx > absDy) applyDir(dx > 0 ? {x:1,y:0} : {x:-1,y:0});
    else               applyDir(dy > 0 ? {x:0,y:1} : {x:0,y:-1});
  }, { passive: true });

  document.getElementById('snakeStartBtn').addEventListener('click', startGame);
  drawGrid();
})();
