// Main Game Loop and Initialization

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Game Constants
const GRAVITY = 0.6;
const MAX_FALL_SPEED = 15;
const FRICTION = 0.8; // Ground friction

// Stage definitions
const stage = {
    platforms: [
        { x: 240, y: 550, width: 800, height: 40 }, // Main platform
        { x: 340, y: 400, width: 150, height: 15 }, // Left soft platform
        { x: 790, y: 400, width: 150, height: 15 }, // Right soft platform
        { x: 565, y: 280, width: 150, height: 15 }  // Top soft platform
    ],
    boundaries: {
        minX: -500,
        maxX: 1780,
        minY: -500,
        maxY: 1200 // Blastzone bottom
    }
};

// Game State
let lastTime = 0;
let players = [];
let isGameOver = false;
let isCharacterSelect = true; // Start in menu
let matchTimeLeft = 180; // 3 minutes in seconds
let matchTimerInterval = null;

// Roster Array for selection
const roster = [Characters.Balanced, Characters.Heavy, Characters.Fast, Characters.Zoner];
let p1SelectIndex = 0;
let p2SelectIndex = 1;

function init() {
    // Setup Input Manager
    Input.init();

    // Init UI 
    updateCharacterSelectUI();

    requestAnimationFrame(gameLoop);
}

function startGame() {
    // Initialize players
    // P1: WASD for movement, Space to Jump, F/G for Attacks
    const p1Controls = { up: 'Space', down: 'KeyS', left: 'KeyA', right: 'KeyD', light: 'KeyF', heavy: 'KeyG' };
    players.push(new Fighter(400, 200, '#e74c3c', roster[p1SelectIndex], p1Controls));

    // P2: Arrows for movement, ArrowUp to Jump, Numpad1/2 or comma/period for Attacks
    const p2Controls = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', light: 'Numpad1', heavy: 'Numpad2' };
    players.push(new Fighter(880, 200, '#3498db', roster[p2SelectIndex], p2Controls));

    // UI Updates
    document.getElementById('p1-name').innerText = roster[p1SelectIndex].name;
    document.getElementById('p2-name').innerText = roster[p2SelectIndex].name;
    
    document.getElementById('character-select-screen').classList.add('hidden');
    document.getElementById('ui-layer').classList.remove('hidden');

    players.forEach(p => p.updateUI());

    startMatchTimer();
    
    isCharacterSelect = false;
    isGameOver = false;
    lastTime = performance.now();
}

function updateCharacterSelectUI() {
    document.getElementById('cs-p1-name').innerText = roster[p1SelectIndex].name;
    document.getElementById('cs-p2-name').innerText = roster[p2SelectIndex].name;
}

function handleCharacterSelectInput() {
    // P1 Selection (A / D)
    if (Input.isDown('KeyD') && !Input.wasKeyD) {
        p1SelectIndex = (p1SelectIndex + 1) % roster.length;
        updateCharacterSelectUI();
    } else if (Input.isDown('KeyA') && !Input.wasKeyA) {
        p1SelectIndex = (p1SelectIndex - 1 + roster.length) % roster.length;
        updateCharacterSelectUI();
    }
    
    // P2 Selection (Left / Right)
    if (Input.isDown('ArrowRight') && !Input.wasArrowRight) {
        p2SelectIndex = (p2SelectIndex + 1) % roster.length;
        updateCharacterSelectUI();
    } else if (Input.isDown('ArrowLeft') && !Input.wasArrowLeft) {
        p2SelectIndex = (p2SelectIndex - 1 + roster.length) % roster.length;
        updateCharacterSelectUI();
    }

    Input.wasKeyD = Input.isDown('KeyD');
    Input.wasKeyA = Input.isDown('KeyA');
    Input.wasArrowRight = Input.isDown('ArrowRight');
    Input.wasArrowLeft = Input.isDown('ArrowLeft');

    if (Input.isDown('Space') && !Input.wasSpace) {
        startGame();
    }
    Input.wasSpace = Input.isDown('Space');
}

function startMatchTimer() {
    matchTimeLeft = 180;
    updateTimerUI();
    
    if (matchTimerInterval) clearInterval(matchTimerInterval);
    matchTimerInterval = setInterval(() => {
        if (isGameOver) return;
        matchTimeLeft--;
        updateTimerUI();
        
        if (matchTimeLeft <= 0) {
            endGame("TIME'S UP!");
        }
    }, 1000);
}

function updateTimerUI() {
    const mins = Math.floor(matchTimeLeft / 60);
    let secs = matchTimeLeft % 60;
    if (secs < 10) secs = "0" + secs;
    document.getElementById('timer').innerText = `${mins}:${secs}`;
}

function update(deltaTime) {
    if (isGameOver) return;

    // Update players
    players.forEach(p => p.update(deltaTime));

    // Check Win/Loss conditions
    const p1 = players[0];
    const p2 = players[1];
    
    if (p1.stocks <= 0) {
        endGame("PLAYER 2 WINS!");
    } else if (p2.stocks <= 0) {
        endGame("PLAYER 1 WINS!");
    }

    // Collision checks: Hitboxes vs Hurtboxes
    // Loop through all players checking their active hitboxes
    for (let i = 0; i < players.length; i++) {
        const attacker = players[i];
        
        if (attacker.hitbox && !attacker.hasHitThisAttack) {
            // Check against all other players
            for (let j = 0; j < players.length; j++) {
                if (i === j) continue; // Don't hit self
                
                const defender = players[j];
                
                // If the defender is not dead or invulnerable
                if (defender.state !== 'DEAD' && defender.invulnerabilityTimer <= 0) {
                    // Check intersection
                    if (Physics.checkCollision(attacker.hitbox, defender)) {
                        // Register Hit
                        defender.takeDamage(attacker.currentAttack, attacker.facing);
                        attacker.hasHitThisAttack = true; // One hit per attack per target technically, but keeping it simple for 1v1
                        break;
                    }
                }
            }
        }
    }
}

function draw() {
    // Clear screen
    ctx.fillStyle = '#2c3e50'; // Background color
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw platforms
    ctx.fillStyle = '#7f8c8d'; // Platform neutral color
    stage.platforms.forEach(plat => {
        ctx.fillRect(plat.x, plat.y, plat.width, plat.height);
        
        // Edge highlights
        ctx.fillStyle = '#95a5a6';
        ctx.fillRect(plat.x, plat.y, plat.width, 5);
        ctx.fillStyle = '#7f8c8d';
    });

    // Draw players
    players.forEach(p => p.draw(ctx));
}

function endGame(message) {
    if (isGameOver) return;
    isGameOver = true;
    document.getElementById('winner-text').innerText = message;
    document.getElementById('game-over-screen').classList.remove('hidden');
}

function restartGame() {
    document.getElementById('game-over-screen').classList.add('hidden');
    document.getElementById('ui-layer').classList.add('hidden');
    document.getElementById('character-select-screen').classList.remove('hidden');
    
    // Reset players array to clear them
    players = [];
    isCharacterSelect = true;
    isGameOver = false;
    
    // Clear canvas
    ctx.fillStyle = '#2c3e50';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
}

function gameLoop(timestamp) {
    if (isCharacterSelect) {
        handleCharacterSelectInput();
        requestAnimationFrame(gameLoop);
        return;
    }

    // Game over input check
    if (isGameOver && (Input.isDown('Space') || Input.isDown('Enter'))) {
        restartGame();
    }

    const deltaTime = timestamp - lastTime;
    lastTime = timestamp;

    update(deltaTime);
    draw();

    requestAnimationFrame(gameLoop);
}

// Start the game when everything is loaded
window.onload = init;
