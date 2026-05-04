// ========== XO GAME ==========
(function () {
  let board, current, gameActive, vsAI, scores, draws;

  scores = { X: 0, O: 0 };
  draws = 0;

  const WIN_COMBOS = [
    [0,1,2],[3,4,5],[6,7,8],
    [0,3,6],[1,4,7],[2,5,8],
    [0,4,8],[2,4,6]
  ];

  function initBoard() {
    board = Array(9).fill('');
    current = 'X';
    gameActive = true;
    document.getElementById('xoResultBanner').style.display = 'none';
    document.getElementById('xoTurnMsg').textContent = 'دور اللاعب X';
    document.querySelectorAll('.xo-cell').forEach(cell => {
      cell.textContent = '';
      cell.className = 'xo-cell';
    });
    highlightActivePlayer();
    if (vsAI && current === 'O') setTimeout(aiMove, 500);
  }

  function highlightActivePlayer() {
    document.getElementById('xoP1Panel').style.opacity = current === 'X' ? '1' : '0.5';
    document.getElementById('xoP2Panel').style.opacity = current === 'O' ? '1' : '0.5';
  }

  function checkWinner() {
    for (const [a, b, c] of WIN_COMBOS) {
      if (board[a] && board[a] === board[b] && board[b] === board[c]) {
        return { winner: board[a], combo: [a, b, c] };
      }
    }
    if (board.every(c => c)) return { winner: 'draw' };
    return null;
  }

  function makeMove(idx) {
    if (!gameActive || board[idx]) return;
    vibrate(25); // Subtle tap feedback
    board[idx] = current;
    const cell = document.querySelector(`.xo-cell[data-index="${idx}"]`);
    cell.textContent = current;
    cell.classList.add(current.toLowerCase(), 'taken');

    const result = checkWinner();
    if (result) {
      gameActive = false;
      if (result.winner === 'draw') {
        draws++;
        document.getElementById('xoDraws').textContent = draws;
        vibrate([50, 30, 50]);
        showResult('🤝 تعادل!');
        document.getElementById('xoTurnMsg').textContent = '';
      } else {
        result.combo.forEach(i => document.querySelector(`.xo-cell[data-index="${i}"]`).classList.add('win'));
        scores[result.winner]++;
        vibrate([100, 50, 100]); // Victory pattern
        document.getElementById(`xoP${result.winner === 'X' ? 1 : 2}Score`).textContent = scores[result.winner];
        const isAIWin = vsAI && result.winner === 'O';
        showResult(isAIWin ? '🤖 فاز الذكاء الاصطناعي!' : `🎉 فاز اللاعب ${result.winner}!`);
        document.getElementById('xoTurnMsg').textContent = '';
        // update stats for main page
        if (vsAI) {
          const wins = parseInt(document.getElementById('xoWins').textContent) || 0;
          const losses = parseInt(document.getElementById('xoLosses').textContent) || 0;
          if (result.winner === 'X') updateXOStats(wins + 1, losses);
          else updateXOStats(wins, losses + 1);
        }
      }
      return;
    }

    current = current === 'X' ? 'O' : 'X';
    const p2name = document.getElementById('xoP2Name').textContent;
    document.getElementById('xoTurnMsg').textContent = `دور اللاعب ${current} (${current === 'X' ? 'أنت' : p2name})`;
    highlightActivePlayer();

    if (vsAI && current === 'O' && gameActive) setTimeout(aiMove, 400);
  }

  function showResult(msg) {
    const banner = document.getElementById('xoResultBanner');
    document.getElementById('xoResultText').textContent = msg;
    banner.style.display = 'block';
  }

  // ---- AI (Minimax) ----
  function aiMove() {
    if (!gameActive) return;
    const best = minimax(board, 'O');
    makeMove(best.idx);
  }

  function minimax(b, player) {
    const result = checkWinnerFor(b);
    if (result === 'O') return { score: 10 };
    if (result === 'X') return { score: -10 };
    if (b.every(c => c)) return { score: 0 };

    const moves = [];
    b.forEach((cell, i) => {
      if (!cell) {
        const newB = [...b];
        newB[i] = player;
        const res = minimax(newB, player === 'O' ? 'X' : 'O');
        moves.push({ idx: i, score: res.score });
      }
    });

    if (player === 'O') {
      const best = moves.reduce((a, b) => b.score > a.score ? b : a);
      return best;
    } else {
      const best = moves.reduce((a, b) => b.score < a.score ? b : a);
      return best;
    }
  }

  function checkWinnerFor(b) {
    for (const [a, c, d] of WIN_COMBOS) {
      if (b[a] && b[a] === b[c] && b[c] === b[d]) return b[a];
    }
    return null;
  }

  // ---- Mode Selection ----
  document.getElementById('modeVsAI').addEventListener('click', () => {
    vsAI = true;
    document.getElementById('xoP1Name').textContent = 'أنت';
    document.getElementById('xoP2Name').textContent = 'AI 🤖';
    startXO();
  });

  document.getElementById('modeVsPlayer').addEventListener('click', () => {
    vsAI = false;
    document.getElementById('xoP1Name').textContent = 'لاعب 1';
    document.getElementById('xoP2Name').textContent = 'لاعب 2';
    startXO();
  });

  function startXO() {
    scores = { X: 0, O: 0 };
    draws = 0;
    document.getElementById('xoP1Score').textContent = '0';
    document.getElementById('xoP2Score').textContent = '0';
    document.getElementById('xoDraws').textContent = '0';
    document.getElementById('xoModeSelect').style.display = 'none';
    document.getElementById('xoGameArea').style.display = 'block';
    initBoard();
  }

  document.getElementById('xoRestart').addEventListener('click', initBoard);

  document.getElementById('xoBack').addEventListener('click', () => {
    document.getElementById('xoModeSelect').style.display = 'block';
    document.getElementById('xoGameArea').style.display = 'none';
  });

  // Cell clicks
  document.querySelectorAll('.xo-cell').forEach(cell => {
    cell.addEventListener('click', () => makeMove(parseInt(cell.dataset.index)));
  });

  // Reset mode when XO modal closes
  document.getElementById('closeXO').addEventListener('click', () => {
    document.getElementById('xoModeSelect').style.display = 'block';
    document.getElementById('xoGameArea').style.display = 'none';
  });
})();
