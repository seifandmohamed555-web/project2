const SUPABASE_URL = 'https://mlemxfzxmjqiktgfksch.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1sZW14Znp4bWpxaWt0Z2Zrc2NoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzc4ODQwMzAsImV4cCI6MjA5MzQ2MDAzMH0.6FOI5Yi5lKf0ZzvRe4pXSJOFhxxppIoKEFoZbR4nHYQ';
let supabaseClient = null;

if (SUPABASE_URL && SUPABASE_URL !== 'YOUR_SUPABASE_URL') {
  supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
}

// ========== HELPERS ==========
function vibrate(ms = 50) {
  if (navigator.vibrate) navigator.vibrate(ms);
}

// ========== PARTICLES ==========
(function createParticles() {
  const container = document.getElementById('bgParticles');
  const colors = ['#00ff88', '#a855f7', '#3b82f6', '#f59e0b'];
  for (let i = 0; i < 30; i++) {
    const p = document.createElement('div');
    p.className = 'particle';
    const size = Math.random() * 6 + 2;
    p.style.cssText = `
      width:${size}px; height:${size}px;
      left:${Math.random() * 100}%;
      background:${colors[Math.floor(Math.random() * colors.length)]};
      animation-duration:${Math.random() * 15 + 8}s;
      animation-delay:${Math.random() * 10}s;
    `;
    container.appendChild(p);
  }
})();

// ========== MODAL HELPERS ==========
function openModal(id) {
  document.getElementById(id).classList.add('active');
  document.body.style.overflow = 'hidden';
}
function closeModal(id) {
  document.getElementById(id).classList.remove('active');
  document.body.style.overflow = '';
}

// Close on overlay click
document.querySelectorAll('.modal-overlay').forEach(overlay => {
  overlay.addEventListener('click', e => {
    if (e.target === overlay) {
      if (overlay.id === 'nameModal') return; // Don't close name modal by clicking outside
      overlay.classList.remove('active');
      document.body.style.overflow = '';
      if (overlay.id === 'snakeModal') stopSnake();
    }
  });
});

// ========== SNAKE MODAL ==========
document.getElementById('openSnake').addEventListener('click', () => openModal('snakeModal'));
document.getElementById('closeSnake').addEventListener('click', () => {
  stopSnake();
  closeModal('snakeModal');
});

// ========== XO MODAL ==========
document.getElementById('openXO').addEventListener('click', () => openModal('xoModal'));
document.getElementById('closeXO').addEventListener('click', () => closeModal('xoModal'));

// ========== LEADERBOARD ==========
async function getLeaderboard() {
  if (supabaseClient) {
    try {
      const { data, error } = await supabaseClient
        .from('leaderboard')
        .select('*')
        .order('score', { ascending: false })
        .limit(10);
      if (error) throw error;
      return data;
    } catch (err) {
      console.warn('Supabase fetch failed, using local storage:', err);
    }
  }
  return JSON.parse(localStorage.getItem('gz_leaderboard') || '[]');
}

async function saveLeaderboardEntry(name, score) {
  // المنطق: إذا الاسم موجود، حدثه فقط إذا كانت النتيجة الجديدة أعلى
  if (supabaseClient) {
    try {
      const { data: existing, error: checkError } = await supabaseClient
        .from('leaderboard')
        .select('id, score')
        .eq('name', name)
        .maybeSingle();

      if (checkError) throw checkError;

      if (existing) {
        if (score > existing.score) {
          const { error: updError } = await supabaseClient
            .from('leaderboard')
            .update({ score: score })
            .eq('id', existing.id);
          if (updError) throw updError;
          return true;
        } else {
          alert(`لديك نتيجة أفضل بالفعل (${existing.score}). حاول تحطيم رقمك القياسي!`);
          return false;
        }
      }

      const { error } = await supabaseClient
        .from('leaderboard')
        .insert([{ name, score }]);
      if (error) throw error;
      return true;
    } catch (err) {
      console.error('Supabase operation failed:', err);
    }
  }

  // Local Fallback Logic
  let data = JSON.parse(localStorage.getItem('gz_leaderboard') || '[]');
  const existingIdx = data.findIndex(e => e.name.toLowerCase() === name.toLowerCase());

  if (existingIdx !== -1) {
    if (score > data[existingIdx].score) {
      data[existingIdx].score = score;
    } else {
      alert(`لديك نتيجة أفضل مخزنة محلياً (${data[existingIdx].score})!`);
      return false;
    }
  } else {
    data.push({ name, score });
  }

  data.sort((a, b) => b.score - a.score);
  localStorage.setItem('gz_leaderboard', JSON.stringify(data));
  return true;
}

async function renderLeaderboard() {
  const data = await getLeaderboard();
  const body = document.getElementById('lbBody');
  const medals = ['🥇', '🥈', '🥉'];
  if (!data || !data.length) {
    body.innerHTML = '<div class="lb-empty">لا توجد نتائج بعد. العب وسجّل اسمك!</div>';
    return;
  }
  body.innerHTML = data.slice(0, 10).map((e, i) => `
    <div class="lb-row">
      <span class="lb-rank">${medals[i] || (i + 1)}</span>
      <span class="lb-name">${e.name}</span>
      <span class="lb-score">${e.score}</span>
    </div>`).join('');

  // Update high score card on home
  const best = data[0]?.score || 0;
  document.getElementById('snakeHighScore').textContent = best;
}

window.addToLeaderboard = async function (name, score) {
  await saveLeaderboardEntry(name, score);
  renderLeaderboard();
};

// ========== NAME MODAL ==========
window.showNameModal = function (score) {
  document.getElementById('nameModalScore').textContent = `نقاطك: ${score}`;
  document.getElementById('playerNameInput').value = '';
  openModal('nameModal');
  document.getElementById('playerNameInput').focus();
};
document.getElementById('saveScoreBtn').addEventListener('click', () => {
  const name = document.getElementById('playerNameInput').value.trim() || 'لاعب';
  const score = parseInt(document.getElementById('snakeScore').textContent) || 0;
  addToLeaderboard(name, score);
  closeModal('nameModal');
});
document.getElementById('playerNameInput').addEventListener('keydown', e => {
  if (e.key === 'Enter') document.getElementById('saveScoreBtn').click();
});

// ========== XO STATS ==========
window.updateXOStats = function (wins, losses) {
  document.getElementById('xoWins').textContent = wins;
  document.getElementById('xoLosses').textContent = losses;
};

// Init
renderLeaderboard();
// Restore snake high score
const lb = getLeaderboard();
if (lb.length) document.getElementById('snakeHighScore').textContent = lb[0].score;
