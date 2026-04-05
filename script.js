/* =============================================
   AKROBAT - TERS İŞLEMLER OYUNU
   Game Engine (Vanilla JS)
   ============================================= */

// ---- State ----
let score = 0;
let questionCount = 0;
let mistakes = 0;
let currentQuestion = null;
let isProcessing = false;

// ---- DOM References ----
const screens = {
  start: document.getElementById('start-screen'),
  game: document.getElementById('game-screen'),
  gameover: document.getElementById('gameover-screen'),
};

const els = {
  scoreValue: document.getElementById('score-value'),
  questionNumber: document.getElementById('question-number'),
  ropeIndicator1: document.getElementById('rope-ind-1'),
  ropeIndicator2: document.getElementById('rope-ind-2'),
  ropeLeft: document.getElementById('rope-left'),
  ropeRight: document.getElementById('rope-right'),
  acrobatGroup: document.getElementById('acrobat-group'),
  mouth: document.getElementById('mouth'),
  qPart1: document.getElementById('q-part1'),
  qOperator: document.getElementById('q-operator'),
  qPart2: document.getElementById('q-part2'),
  qResult: document.getElementById('q-result'),
  feedback: document.getElementById('feedback'),
  feedbackText: document.getElementById('feedback-text'),
  options: [
    document.getElementById('opt-0'),
    document.getElementById('opt-1'),
    document.getElementById('opt-2'),
    document.getElementById('opt-3'),
  ],
  confettiContainer: document.getElementById('confetti-container'),
  finalScore: document.getElementById('final-score'),
  finalCorrect: document.getElementById('final-correct'),
};

// ---- Helpers ----
function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shuffleArray(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// ---- Screen Management ----
function showScreen(name) {
  Object.values(screens).forEach(s => s.classList.remove('active'));
  screens[name].classList.add('active');
}

// ---- Game Init ----
function startGame() {
  score = 0;
  questionCount = 0;
  mistakes = 0;
  isProcessing = false;

  els.scoreValue.textContent = '0';
  els.questionNumber.textContent = '1';

  // Reset rope indicators
  els.ropeIndicator1.classList.remove('broken');
  els.ropeIndicator2.classList.remove('broken');

  // Reset SVG ropes
  els.ropeLeft.classList.remove('snapped');
  els.ropeRight.classList.remove('snapped');
  els.ropeLeft.style.opacity = '1';
  els.ropeRight.style.opacity = '1';

  // Reset acrobat
  els.acrobatGroup.classList.remove('tilt-left', 'tilt-right', 'fall', 'swing');
  els.acrobatGroup.style.transform = '';
  els.acrobatGroup.style.opacity = '1';

  setMouth('happy');
  hideFeedback();

  showScreen('game');
  generateQuestion();
}

function restartGame() {
  startGame();
}

// ---- Question Generation ----
function generateQuestion() {
  questionCount++;
  els.questionNumber.textContent = questionCount;

  // Randomly choose: addition (+) or subtraction (−) question
  const isAddition = Math.random() < 0.5;

  let a, b, c, missing, correctText;

  if (isAddition) {
    // ---- ADDITION: a + ? = c ----
    // Example: 6 + ? = 10  →  missing = 4
    // Inverse answer: 10 − 6 = 4
    c = randomInt(5, 20);
    a = randomInt(1, c - 1);
    missing = c - a;

    // Display: a + ? = c
    els.qPart1.textContent = a;
    els.qPart1.classList.remove('q-blank');
    els.qOperator.textContent = '+';
    els.qPart2.textContent = '?';
    els.qPart2.classList.add('q-blank');
    els.qResult.textContent = c;

    // Correct inverse: c − a = missing
    correctText = `${c} − ${a} = ${missing}`;

  } else {
    // ---- SUBTRACTION: ? − b = c ----
    // Example: ? - 5 = 9  →  missing = 14
    // Inverse answer: 9 + 5 = 14
    b = randomInt(1, 10);
    c = randomInt(1, 15);
    missing = c + b; // the unknown first number

    // Display: ? − b = c
    els.qPart1.textContent = '?';
    els.qPart1.classList.add('q-blank');
    els.qOperator.textContent = '−';
    els.qPart2.textContent = b;
    els.qPart2.classList.remove('q-blank');
    els.qResult.textContent = c;

    // Correct inverse: c + b = missing
    correctText = `${c} + ${b} = ${missing}`;
  }

  // Build 3 wrong options with same inverse operator but wrong numbers
  const wrongSet = new Set();
  const offsets = [-4, -3, -2, -1, 1, 2, 3, 4, 5];

  while (wrongSet.size < 3) {
    const offset = offsets[Math.floor(Math.random() * offsets.length)];
    const wrongMissing = missing + offset;

    if (wrongMissing <= 0 || wrongMissing === missing) continue;

    let wrongText;
    if (isAddition) {
      // Inverse is −: vary the second operand
      const wrongA = c - wrongMissing;
      if (wrongA <= 0) continue;
      wrongText = `${c} − ${wrongA} = ${wrongMissing}`;
    } else {
      // Inverse is +: vary the second operand
      const wrongB = b + offset;
      if (wrongB <= 0) continue;
      wrongText = `${c} + ${wrongB} = ${c + wrongB}`;
    }

    if (wrongText !== correctText && !wrongSet.has(wrongText)) {
      wrongSet.add(wrongText);
    }
  }

  // Combine & shuffle
  const allOptions = [
    { text: correctText, isCorrect: true },
    ...Array.from(wrongSet).map(t => ({ text: t, isCorrect: false })),
  ];
  shuffleArray(allOptions);

  // Store
  currentQuestion = { options: allOptions };

  // Render option buttons
  allOptions.forEach((opt, i) => {
    els.options[i].textContent = opt.text;
    els.options[i].className = 'option-btn';
    els.options[i].disabled = false;
  });

  hideFeedback();
}

// ---- Answer Checking ----
function checkAnswer(index) {
  if (isProcessing) return;
  isProcessing = true;

  const selected = currentQuestion.options[index];
  const btn = els.options[index];

  // Disable all buttons
  els.options.forEach(b => (b.disabled = true));

  if (selected.isCorrect) {
    handleCorrect(btn);
  } else {
    handleWrong(btn);
  }
}

function handleCorrect(btn) {
  score++;
  els.scoreValue.textContent = score;
  btn.classList.add('correct-pick');

  showFeedback('🎉 Harika! Doğru cevap!', 'correct');
  setMouth('happy');

  // Swing acrobat
  els.acrobatGroup.classList.remove('swing');
  void els.acrobatGroup.offsetWidth; // reflow
  els.acrobatGroup.classList.add('swing');

  // Confetti
  spawnConfetti();

  // Next question after animation
  setTimeout(() => {
    els.acrobatGroup.classList.remove('swing');
    isProcessing = false;
    generateQuestion();
  }, 1800);
}

function handleWrong(btn) {
  mistakes++;
  btn.classList.add('wrong-pick');
  setMouth('sad');

  // Highlight correct option
  currentQuestion.options.forEach((opt, i) => {
    if (opt.isCorrect) {
      els.options[i].classList.add('correct-pick');
    }
  });

  if (mistakes === 1) {
    // ---- FIRST MISTAKE: snap left rope ----
    showFeedback('😟 Yanlış! Bir ip koptu!', 'wrong');

    // Snap the left rope
    els.ropeLeft.classList.add('snapped');
    els.ropeIndicator1.classList.add('broken');

    // Tilt acrobat to the right (pivot on right foot since left rope broke)
    setTimeout(() => {
      els.acrobatGroup.classList.add('tilt-right');
    }, 500);

    // Continue
    setTimeout(() => {
      isProcessing = false;
      generateQuestion();
    }, 2400);

  } else if (mistakes === 2) {
    // ---- SECOND MISTAKE: game over ----
    showFeedback('💔 İkinci ip de koptu!', 'wrong');

    // Snap the right rope
    els.ropeRight.classList.add('snapped');
    els.ropeIndicator2.classList.add('broken');

    // Acrobat falls
    setTimeout(() => {
      els.acrobatGroup.classList.remove('tilt-right', 'tilt-left');
      els.acrobatGroup.classList.add('fall');
    }, 700);

    // Show Game Over
    setTimeout(() => {
      showGameOver();
    }, 2600);
  }
}

// ---- Game Over ----
function showGameOver() {
  els.finalScore.textContent = score;
  els.finalCorrect.textContent = score;
  showScreen('gameover');
  isProcessing = false;
}

// ---- Feedback ----
function showFeedback(text, type) {
  els.feedbackText.textContent = text;
  els.feedback.className = `feedback ${type}`;
}

function hideFeedback() {
  els.feedback.className = 'feedback hidden';
}

// ---- Mouth Expression ----
function setMouth(expression) {
  if (expression === 'happy') {
    // Upside-down smile: curves UPWARD (∪ shape) near chin/top of head
    els.mouth.setAttribute('d', 'M 143 192 Q 150 184 157 192');
  } else {
    // Upside-down frown: curves DOWNWARD near chin/top of head
    els.mouth.setAttribute('d', 'M 143 189 Q 150 197 157 189');
  }
}

// ---- Confetti ----
function spawnConfetti() {
  const colors = ['#f7b731', '#e056a0', '#45e6b0', '#fc5c65', '#45aaf2', '#a55eea', '#26de81'];
  const container = els.confettiContainer;

  for (let i = 0; i < 30; i++) {
    const piece = document.createElement('div');
    piece.className = 'confetti-piece';
    piece.style.left = randomInt(5, 95) + '%';
    piece.style.backgroundColor = colors[randomInt(0, colors.length - 1)];
    piece.style.animationDelay = (Math.random() * 0.5) + 's';
    piece.style.animationDuration = (1 + Math.random() * 0.8) + 's';
    piece.style.width = randomInt(6, 12) + 'px';
    piece.style.height = randomInt(6, 12) + 'px';
    piece.style.borderRadius = Math.random() > 0.5 ? '50%' : '2px';
    container.appendChild(piece);

    setTimeout(() => piece.remove(), 2200);
  }
}
