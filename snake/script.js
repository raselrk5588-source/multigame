const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const box = 15; // Smaller size for snake block
let snake = [];
snake[0] = { x: 9 * box, y: 10 * box }; // Initial position

let food = {
    x: Math.floor(Math.random() * 19 + 1) * box,
    y: Math.floor(Math.random() * 19 + 1) * box
};

let score = 0;
let highScore = localStorage.getItem('snakeHighScore') || 0;
document.getElementById('high-score').innerText = highScore;

let d; // Direction

document.addEventListener('keydown', direction);

function direction(event) {
    let key = event.keyCode;
    if (key == 37 && d != 'RIGHT') d = 'LEFT';
    else if (key == 38 && d != 'DOWN') d = 'UP';
    else if (key == 39 && d != 'LEFT') d = 'RIGHT';
    else if (key == 40 && d != 'UP') d = 'DOWN';
}

// Touch controls
document.getElementById('left-btn').addEventListener('click', () => { if(d != 'RIGHT') d = 'LEFT'; });
document.getElementById('up-btn').addEventListener('click', () => { if(d != 'DOWN') d = 'UP'; });
document.getElementById('right-btn').addEventListener('click', () => { if(d != 'LEFT') d = 'RIGHT'; });
document.getElementById('down-btn').addEventListener('click', () => { if(d != 'UP') d = 'DOWN'; });

function collision(head, array) {
    for (let i = 0; i < array.length; i++) {
        if (head.x == array[i].x && head.y == array[i].y) return true;
    }
    return false;
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    let flickTimer = new Date().getTime() % 1000;
    let showTongue = flickTimer < 300;

    for (let i = 0; i < snake.length; i++) {
        let isHead = (i === 0);
        let x = snake[i].x + box/2;
        let y = snake[i].y + box/2;
        let radius = isHead ? box/2 : box/2 - 1.5;

        // body color
        ctx.fillStyle = isHead ? '#e94560' : '#2ecc71';
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();

        if (isHead) {
            // Eyes
            ctx.fillStyle = "white";
            let eyeOffset = box / 5;
            let eye1x = x, eye1y = y, eye2x = x, eye2y = y;

            if (d == 'UP' || d == 'DOWN') {
                eye1x -= eyeOffset; eye2x += eyeOffset;
                eye1y += (d == 'UP' ? -eyeOffset : eyeOffset);
                eye2y = eye1y;
            } else if (d == 'LEFT' || d == 'RIGHT') {
                eye1y -= eyeOffset; eye2y += eyeOffset;
                eye1x += (d == 'LEFT' ? -eyeOffset : eyeOffset);
                eye2x = eye1x;
            } else {
                // Initial direction (stationary)
                eye1y -= eyeOffset; eye2y += eyeOffset;
                eye1x += eyeOffset; eye2x = eye1x;
            }
            
            ctx.beginPath(); ctx.arc(eye1x, eye1y, 2, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(eye2x, eye2y, 2, 0, Math.PI * 2); ctx.fill();
            
            ctx.fillStyle = "black";
            ctx.beginPath(); ctx.arc(eye1x, eye1y, 1, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(eye2x, eye2y, 1, 0, Math.PI * 2); ctx.fill();

            // Tongue
            if (showTongue && d) {
                ctx.strokeStyle = "#ff4757";
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                if (d == 'UP') { ctx.moveTo(x, y - radius); ctx.lineTo(x, y - radius - 5); }
                else if (d == 'DOWN') { ctx.moveTo(x, y + radius); ctx.lineTo(x, y + radius + 5); }
                else if (d == 'LEFT') { ctx.moveTo(x - radius, y); ctx.lineTo(x - radius - 5, y); }
                else if (d == 'RIGHT') { ctx.moveTo(x + radius, y); ctx.lineTo(x + radius + 5, y); }
                ctx.stroke();
            }
        }
    }

    // Food (Apple)
    ctx.fillStyle = '#ff4757';
    ctx.beginPath();
    ctx.arc(food.x + box/2, food.y + box/2, box/2 - 1, 0, Math.PI * 2);
    ctx.fill();
    // Leaf
    ctx.fillStyle = '#2ed573';
    ctx.beginPath();
    ctx.arc(food.x + box/2 + 2, food.y + box/2 - 4, 3, 0, Math.PI * 2);
    ctx.fill();

    let snakeX = snake[0].x;
    let snakeY = snake[0].y;

    if (d == 'LEFT') snakeX -= box;
    if (d == 'UP') snakeY -= box;
    if (d == 'RIGHT') snakeX += box;
    if (d == 'DOWN') snakeY += box;

    if (snakeX == food.x && snakeY == food.y) {
        score++;
        document.getElementById('score').innerText = score;
        if (speed > 60) speed -= 10; // Increase speed by reducing delay
        food = {
            x: Math.floor(Math.random() * 19 + 1) * box,
            y: Math.floor(Math.random() * 19 + 1) * box
        };
    } else {
        snake.pop();
    }

    let newHead = { x: snakeX, y: snakeY };

    if (snakeX < 0 || snakeX >= canvas.width || snakeY < 0 || snakeY >= canvas.height || collision(newHead, snake)) {
        clearTimeout(game);
        if (score > highScore) {
            localStorage.setItem('snakeHighScore', score);
        }
        
        // Draw Game Over Modal with Animation
        let overFrames = 0;
        let gameOverReq;

        function drawGameOver() {
            ctx.fillStyle = "rgba(0, 0, 0, 0.7)";
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            
            ctx.fillStyle = "#1e272e";
            ctx.beginPath();
            if(ctx.roundRect) ctx.roundRect(canvas.width/2 - 110, canvas.height/2 - 80, 220, 160, 15);
            else ctx.rect(canvas.width/2 - 110, canvas.height/2 - 80, 220, 160);
            ctx.fill();
            ctx.lineWidth = 3;
            ctx.strokeStyle = "#e94560";
            ctx.stroke();

            ctx.fillStyle = "#ff4757";
            ctx.font = "bold 24px Poppins, sans-serif";
            ctx.textAlign = "center";
            ctx.fillText("গেম ওভার!", canvas.width/2, canvas.height/2 - 40);

            ctx.fillStyle = "#f1f2f6";
            ctx.font = "16px Poppins, sans-serif";
            ctx.fillText("আপনার স্কোর: " + score, canvas.width/2, canvas.height/2 - 10);

            ctx.fillStyle = "#eccc68";
            ctx.font = "14px Poppins, sans-serif";
            ctx.fillText("আবার খেলতে ক্লিক করুন", canvas.width/2, canvas.height/2 + 65);

            // ANIMATION (3D Snake head + Flying Bird)
            let cx = canvas.width / 2;
            let cy = canvas.height / 2 + 25; 
            
            ctx.save();
            ctx.translate(cx, cy);
            
            // Snake shadow (3D effect)
            ctx.shadowColor = "rgba(0,0,0,0.8)";
            ctx.shadowBlur = 8;
            ctx.shadowOffsetY = 4;
            
            // Snake Head
            ctx.fillStyle = '#e94560';
            ctx.beginPath();
            ctx.arc(0, 0, 16, 0, Math.PI * 2);
            ctx.fill();
            
            // Snake eyes
            ctx.shadowColor = "transparent"; // Remove shadow for details
            ctx.fillStyle = "white";
            ctx.beginPath(); ctx.arc(-6, -4, 4, 0, Math.PI*2); ctx.fill();
            ctx.beginPath(); ctx.arc(6, -4, 4, 0, Math.PI*2); ctx.fill();
            ctx.fillStyle = "black";
            ctx.beginPath(); ctx.arc(-6, -4, 2, 0, Math.PI*2); ctx.fill();
            ctx.beginPath(); ctx.arc(6, -4, 2, 0, Math.PI*2); ctx.fill();

            // Flicking Tongue
            if(Math.floor(overFrames / 15) % 2 == 0) {
                ctx.strokeStyle = "#ff4757";
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(0, 16);
                ctx.lineTo(0, 24);
                ctx.stroke();
            }
            
            // Bird flying around the snake
            let angle = overFrames * 0.06;
            let bx = Math.cos(angle) * 45; // Elliptical X
            let by = Math.sin(angle) * 15 - 5; // Elliptical Y
            
            ctx.translate(bx, by);
            
            // Bird shadow
            ctx.shadowColor = "rgba(0,0,0,0.5)";
            ctx.shadowBlur = 5;
            ctx.shadowOffsetY = 3;
            
            // Bird body
            ctx.fillStyle = "#f1c40f";
            ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI*2); ctx.fill();
            
            ctx.shadowColor = "transparent";
            
            // Bird wing (flapping)
            ctx.fillStyle = "white";
            let wingY = (Math.floor(overFrames/4)%2==0) ? -4 : 4;
            ctx.beginPath(); ctx.arc(-2, wingY, 3, 0, Math.PI*2); ctx.fill();
            
            // Bird beak (pointing in direction of flight)
            ctx.fillStyle = "#e67e22";
            ctx.beginPath();
            if(Math.sin(angle) > 0) { // Flying right
                ctx.moveTo(5, 0); ctx.lineTo(10, -2); ctx.lineTo(10, 2);
            } else { // Flying left
                ctx.moveTo(-5, 0); ctx.lineTo(-10, -2); ctx.lineTo(-10, 2);
            }
            ctx.fill();
            
            ctx.restore();

            overFrames++;
            gameOverReq = requestAnimationFrame(drawGameOver);
        }

        drawGameOver();

        canvas.addEventListener('click', function restartGame() {
            cancelAnimationFrame(gameOverReq);
            canvas.removeEventListener('click', restartGame);
            location.reload();
        });

        return;
    }

    snake.unshift(newHead);
    game = setTimeout(draw, speed);
}

let speed = 250; // Initial slow speed
let game = setTimeout(draw, speed);
