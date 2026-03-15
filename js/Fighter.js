// Fighter Base Class

class Fighter {
    constructor(x, y, color, config, playerControls) {
        this.x = x;
        this.y = y;
        this.width = 50; // Hitbox width
        this.height = 100; // Hitbox height
        this.color = color;
        this.config = config; // Stats (speed, weight, jumps)
        this.controls = playerControls; // What keys are mapped
        
        this.vx = 0;
        this.vy = 0;
        
        this.isGrounded = false;
        this.jumpsLeft = config.maxJumps || 2;
        this.damage = 0; // percentage
        this.stocks = 3; // Number of lives
        
        this.state = 'IDLE'; // IDLE, RUN, JUMP, FALL, ATTACK, HITSTUN, DEAD
        this.facing = 1; // 1 Right, -1 Left

        // Combat Timers
        this.attackTimer = 0;
        this.currentAttack = null;
        this.hitstunTimer = 0;
        this.invulnerabilityTimer = 0;
        
        // Active Hitbox (if attacking)
        this.hitbox = null; 

        // For platform collision history
        this.lastY = y;
        
        // Find which UI element we belong to based on color/index (hacky but works for 2 players)
        this.isPlayer1 = this.color === '#e74c3c';
    }

    update() {
        this.lastY = this.y;

        // Timers
        if (this.invulnerabilityTimer > 0) this.invulnerabilityTimer--;

        if (this.state === 'HITSTUN') {
            this.hitstunTimer--;
            if (this.hitstunTimer <= 0) {
                this.state = 'IDLE';
            }
        }

        if (this.state === 'ATTACK') {
            this.handleAttackState();
        } else if (this.state !== 'HITSTUN' && this.state !== 'DEAD') {
            this.handleInput();
        }

        this.applyPhysics();

        // Screen wrap or blastzone logic
        if (this.y > stage.boundaries.maxY || this.y < stage.boundaries.minY || this.x < stage.boundaries.minX || this.x > stage.boundaries.maxX) {
            this.die();
        }
    }

    die() {
        if (this.state === 'DEAD') return;
        this.state = 'DEAD';
        this.stocks--;
        this.updateUI();
        
        if (this.stocks <= 0) {
            // Player is completely eliminated, let main.js handle game over
            return;
        }

        // Simple respawn for now
        setTimeout(() => {
            this.y = 100;
            this.x = this.isPlayer1 ? 400 : 880;
            this.vy = 0;
            this.vx = 0;
            this.damage = 0;
            this.state = 'IDLE';
            this.invulnerabilityTimer = 120; // 2 seconds i-frames on respawn
            this.updateUI();
        }, 1000);
    }

    handleInput() {
        if (this.state === 'HITSTUN' || this.state === 'ATTACK') return; // Cannot move normally

        // Movement
        if (Input.isDown(this.controls.left)) {
            this.vx = -this.config.speed;
            this.facing = -1;
            if (this.isGrounded) this.state = 'RUN';
        } else if (Input.isDown(this.controls.right)) {
            this.vx = this.config.speed;
            this.facing = 1;
            if (this.isGrounded) this.state = 'RUN';
        } else {
            // Friction
            if (this.isGrounded) {
                this.vx *= FRICTION;
                if (Math.abs(this.vx) < 0.5) this.vx = 0;
            } else {
                 // Air friction (less)
                this.vx *= 0.95;
            }
            if (this.isGrounded && this.vx === 0) this.state = 'IDLE';
        }

        // Jumping
        if (Input.isDown(this.controls.up)) {
            // Fast polling for jump prevent holding
            if (!this.wasJumpDown) {
                this.jump();
            }
            this.wasJumpDown = true;
        } else {
            this.wasJumpDown = false;
        }

        // Fast Fall
        if (Input.isDown(this.controls.down) && !this.isGrounded && this.vy > 0) {
            this.vy += 2; // Fast fall accel
        }

        // Attacks
        if (Input.isDown(this.controls.light) && !this.wasLightDown) {
            this.startAttack('light');
        } else if (Input.isDown(this.controls.heavy) && !this.wasHeavyDown) {
            this.startAttack('heavy');
        }

        this.wasLightDown = Input.isDown(this.controls.light);
        this.wasHeavyDown = Input.isDown(this.controls.heavy);
    }

    startAttack(type) {
        if (!this.config.attacks[type]) return;
        this.state = 'ATTACK';
        this.currentAttack = this.config.attacks[type];
        this.attackTimer = 0;
        this.hitbox = null;
        this.hasHitThisAttack = false; // Prevent hitting multiple times
    }

    handleAttackState() {
        this.attackTimer++;
        const atk = this.currentAttack;

        // Apply friction even while attacking on ground
        if (this.isGrounded) {
             this.vx *= FRICTION;
        } else {
             this.vx *= 0.95;
        }

        const startupEnd = atk.startup;
        const activeEnd = atk.startup + atk.active;
        const totalDuration = atk.startup + atk.active + atk.recovery;

        // Active frames
        if (this.attackTimer > startupEnd && this.attackTimer <= activeEnd) {
            // Generate Hitbox relative to player
            const width = atk.reach;
            const height = 40;
            const xOffset = this.facing === 1 ? this.width : -width;
            
            this.hitbox = {
                x: this.x + xOffset,
                y: this.y + (this.height / 2) - (height / 2), // centered vertically
                width: width,
                height: height,
                owner: this
            };
        } else {
            this.hitbox = null; // deactivate hitbox
        }

        // Recovery finished
        if (this.attackTimer >= totalDuration) {
            this.state = this.isGrounded ? 'IDLE' : 'FALL';
            this.currentAttack = null;
        }
    }

    jump() {
        if (this.jumpsLeft > 0) {
            this.vy = -this.config.jumpForce;
            this.jumpsLeft--;
            this.isGrounded = false;
            this.state = 'JUMP';
        }
    }

    applyPhysics() {
        // Gravity
        this.vy += GRAVITY * this.config.weight;
        if (this.vy > MAX_FALL_SPEED) this.vy = MAX_FALL_SPEED;

        // Apply velocities
        this.x += this.vx;
        this.y += this.vy;

        // Stage Collision
        this.isGrounded = false;

        for (let i = 0; i < stage.platforms.length; i++) {
            const plat = stage.platforms[i];
            
            // Only land if moving down (vy >= 0) and we passed the top of the platform
            if (this.vy >= 0 && Physics.checkPlatformCollision(this, this.lastY, plat)) {
                
                // Allow dropping through soft platforms if pressing down
                if (i !== 0 && Input.isDown(this.controls.down)) {
                    continue; // Skip collision, drop down
                }

                this.isGrounded = true;
                this.jumpsLeft = this.config.maxJumps || 2;
                this.vy = 0;
                this.y = plat.y - this.height;
                if (this.state === 'JUMP' || this.state === 'FALL') {
                    this.state = 'IDLE';
                }
            }
        }

        if (!this.isGrounded && this.vy > 0 && this.state !== 'ATTACK' && this.state !== 'HITSTUN' && this.state !== 'DEAD') {
            this.state = 'FALL';
        }
    }

    takeDamage(attackInfo, attackerFacing) {
        if (this.invulnerabilityTimer > 0 || this.state === 'DEAD') return;

        this.damage += attackInfo.damage;
        
        // Calculate Knockback
        // Simple formula: BaseKB + (Damage * KBScaling * 0.1 / Weight)
        const totalKb = attackInfo.baseKb + ((this.damage * attackInfo.kbScaling * 0.1) / this.config.weight);
        
        // Apply velocity (Up and Away)
        this.vy = -totalKb * 0.6; // Vertical pop up
        this.vx = (attackerFacing) * totalKb * 0.8; // Horizontal distance

        this.state = 'HITSTUN';
        this.hitstunTimer = attackInfo.hitstun + Math.floor(totalKb * 0.5); // More Kb = more hitstun
        
        // Cancel attacks
        this.currentAttack = null;
        this.hitbox = null;

        this.updateUI();
        
        // Small hit effect/stop frames could go here
    }

    draw(ctx) {
        if (this.state === 'DEAD') return;

        // Flash if invulnerable
        if (this.invulnerabilityTimer > 0 && Math.floor(Date.now() / 100) % 2 === 0) {
            ctx.globalAlpha = 0.5;
        }

        // Draw hurtbox (Player body)
        // Change color based on state
        if (this.state === 'HITSTUN') {
            ctx.fillStyle = '#f1c40f'; // Yellow when hit
        } else {
            ctx.fillStyle = this.color;
        }
        
        ctx.fillRect(this.x, this.y, this.width, this.height);

        // Draw Facing Indicator (Head/Eyes)
        ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        ctx.fillRect(
            this.facing === 1 ? this.x + this.width - 15 : this.x + 5, 
            this.y + 10, 
            10, 
            10
        );

        ctx.globalAlpha = 1.0;

        // Draw attack Hitbox if active
        if (this.hitbox) {
            ctx.fillStyle = 'rgba(231, 76, 60, 0.6)'; // Semi-transparent Red
            ctx.fillRect(this.hitbox.x, this.hitbox.y, this.hitbox.width, this.hitbox.height);
        }

        // Debug state text
        ctx.fillStyle = 'white';
        ctx.font = "12px Arial";
        ctx.fillText(`${this.state} (${Math.floor(this.damage)}%)`, this.x, this.y - 10);
        
        // Draw stocks bubbles over head
        ctx.fillStyle = '#f39c12';
        for (let i = 0; i < this.stocks; i++) {
             ctx.beginPath();
             ctx.arc(this.x + 10 + (i * 15), this.y - 25, 5, 0, Math.PI * 2);
             ctx.fill();
        }
    }
    
    updateUI() {
        const id = this.isPlayer1 ? 'p1-damage' : 'p2-damage';
        const el = document.getElementById(id);
        if (el) {
            el.innerText = Math.floor(this.damage);
            // Change color as damage goes up
            if (this.damage > 100) el.style.color = '#e74c3c'; // Red
            else if (this.damage > 50) el.style.color = '#e67e22'; // Orange
            else el.style.color = '#fff';
        }
    }
}
