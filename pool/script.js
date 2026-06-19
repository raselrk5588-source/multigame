// Matter.js module aliases
const Engine = Matter.Engine,
      Render = Matter.Render,
      Runner = Matter.Runner,
      Bodies = Matter.Bodies,
      Composite = Matter.Composite,
      Mouse = Matter.Mouse,
      MouseConstraint = Matter.MouseConstraint,
      Events = Matter.Events,
      Vector = Matter.Vector;

// Game constants
const TABLE_WIDTH = 800;
const TABLE_HEIGHT = 400;
const BALL_RADIUS = 12;
const POCKET_RADIUS = 20;

// Create engine
const engine = Engine.create();
engine.gravity.y = 0; // Top-down view, no gravity

// Create renderer
const render = Render.create({
    element: document.getElementById('pool-table'),
    engine: engine,
    options: {
        width: TABLE_WIDTH,
        height: TABLE_HEIGHT,
        wireframes: false, // Set to false to see colors
        background: '#23733A' // Classic pool table green
    }
});

Render.run(render);

// Create runner
const runner = Runner.create();
Runner.run(runner, engine);

// --- Game Objects ---

const bodiesToKeep = [];

// 1. Table Cushions (Walls)
const wallOptions = { 
    isStatic: true, 
    render: { fillStyle: '#1b5c2d' }, // Darker green for cushions
    restitution: 0.9, // Very bouncy
    friction: 0.1
};

const thickness = 40;
const walls = [
    // Top
    Bodies.rectangle(TABLE_WIDTH / 2, -thickness/2, TABLE_WIDTH, thickness, wallOptions),
    // Bottom
    Bodies.rectangle(TABLE_WIDTH / 2, TABLE_HEIGHT + thickness/2, TABLE_WIDTH, thickness, wallOptions),
    // Left
    Bodies.rectangle(-thickness/2, TABLE_HEIGHT / 2, thickness, TABLE_HEIGHT, wallOptions),
    // Right
    Bodies.rectangle(TABLE_WIDTH + thickness/2, TABLE_HEIGHT / 2, thickness, TABLE_HEIGHT, wallOptions)
];
Composite.add(engine.world, walls);
bodiesToKeep.push(...walls);

// 2. Pockets (Sensors)
const pocketOptions = {
    isStatic: true,
    isSensor: true, // Balls pass through them, but trigger collisions
    render: { fillStyle: '#000000' },
    label: 'pocket'
};

// Positions for 6 pockets
const pocketPositions = [
    { x: 5, y: 5 }, // Top-left
    { x: TABLE_WIDTH / 2, y: 5 }, // Top-middle
    { x: TABLE_WIDTH - 5, y: 5 }, // Top-right
    { x: 5, y: TABLE_HEIGHT - 5 }, // Bottom-left
    { x: TABLE_WIDTH / 2, y: TABLE_HEIGHT - 5 }, // Bottom-middle
    { x: TABLE_WIDTH - 5, y: TABLE_HEIGHT - 5 } // Bottom-right
];

const pockets = pocketPositions.map(pos => 
    Bodies.circle(pos.x, pos.y, POCKET_RADIUS, pocketOptions)
);
Composite.add(engine.world, pockets);
bodiesToKeep.push(...pockets);

// 3. Balls Setup
let whiteBall;
let objectBalls = [];

// Common physics for balls
const ballOptions = {
    restitution: 0.9, // Bounciness
    frictionAir: 0.015, // Slows down over time like real felt
    friction: 0.001,
    density: 0.05,
    label: 'ball'
};

function setupBalls() {
    // Remove old balls if any
    if (whiteBall) Composite.remove(engine.world, whiteBall);
    objectBalls.forEach(b => Composite.remove(engine.world, b));
    objectBalls = [];

    // Create White Ball (Cue Ball)
    whiteBall = Bodies.circle(TABLE_WIDTH * 0.25, TABLE_HEIGHT / 2, BALL_RADIUS, {
        ...ballOptions,
        render: { fillStyle: '#FFFFFF' },
        label: 'whiteBall'
    });

    // Create 15 Object Balls (Triangle Formation)
    const startX = TABLE_WIDTH * 0.7;
    const startY = TABLE_HEIGHT / 2;
    const spacing = BALL_RADIUS * 2 + 1; // Slight gap

    let ballCount = 0;
    const colors = [
        '#F4D03F', // 1 Yellow
        '#2980B9', // 2 Blue
        '#E74C3C', // 3 Red
        '#8E44AD', // 4 Purple
        '#E67E22', // 5 Orange
        '#27AE60', // 6 Green
        '#7F8C8D', // 7 Brown (Grayish)
        '#000000', // 8 Black
        '#F1C40F', // 9 Yellow Striped (Using solid colors for simplicity)
        '#3498DB', // 10 Blue Striped
        '#C0392B', // 11 Red Striped
        '#9B59B6', // 12 Purple Striped
        '#D35400', // 13 Orange Striped
        '#2ECC71', // 14 Green Striped
        '#95A5A6'  // 15 Brown Striped
    ];

    for (let col = 0; col < 5; col++) {
        for (let row = 0; row <= col; row++) {
            let x = startX + col * (spacing * 0.866); // 0.866 is approx cos(30 deg)
            let y = startY - (col * spacing / 2) + (row * spacing);
            
            // Put the 8-ball in the middle of the 3rd row (index 4 in array)
            let colorIndex = ballCount;
            if (col === 2 && row === 1) {
                // Swap current ball with black ball (which is at index 7)
                let temp = colors[7];
                colors[7] = colors[colorIndex];
                colors[colorIndex] = temp;
            }

            let b = Bodies.circle(x, y, BALL_RADIUS, {
                ...ballOptions,
                render: { fillStyle: colors[colorIndex] },
                label: colorIndex === 7 ? 'eightBall' : 'objectBall'
            });
            objectBalls.push(b);
            ballCount++;
        }
    }

    Composite.add(engine.world, [whiteBall, ...objectBalls]);
}

setupBalls();

// --- Mouse Interaction ---
const mouse = Mouse.create(render.canvas);
const mouseConstraint = MouseConstraint.create(engine, {
    mouse: mouse,
    constraint: {
        stiffness: 0.1, // Elastic feel when pulling
        render: {
            visible: false // Hide default line, we will draw a cue stick!
        }
    }
});
Composite.add(engine.world, mouseConstraint);
render.mouse = mouse; // keep the mouse in sync with rendering

// Only allow dragging the white ball (Standard rules)
Events.on(mouseConstraint, 'mousedown', function(event) {
    let body = mouseConstraint.body;
    if (body && body.label !== 'whiteBall') {
        mouseConstraint.body = null; // Release if not white ball
    }
});

// Draw Cue Stick and Aiming Line
Events.on(render, 'afterRender', function() {
    const ctx = render.context;
    
    // Check if we are dragging the white ball
    if (mouseConstraint.body === whiteBall) {
        const mousePos = mouseConstraint.mouse.position;
        const ballPos = whiteBall.position;
        
        // Angle from ball to mouse (pull direction)
        const angle = Math.atan2(mousePos.y - ballPos.y, mousePos.x - ballPos.x);
        
        ctx.save();
        ctx.translate(ballPos.x, ballPos.y);
        ctx.rotate(angle);
        
        // Distance determines pull back
        const dist = Matter.Vector.magnitude(Matter.Vector.sub(mousePos, ballPos));
        const pullBack = Math.min(dist, 100); 
        
        const cueLength = 350;
        const cueThickness = 6;
        const offset = 15 + pullBack; // Distance from ball
        
        // --- Draw Aiming Line (Opposite direction) ---
        ctx.beginPath();
        ctx.moveTo(-15, 0); // start slightly outside the ball on the opposite side
        ctx.lineTo(-800, 0); // extend across table
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
        ctx.lineWidth = 2;
        ctx.setLineDash([10, 10]);
        ctx.stroke();
        ctx.setLineDash([]); // reset

        // --- Draw Cue Stick ---
        // Back half (Wood)
        ctx.fillStyle = '#C19A6B'; // Light brown wood
        ctx.fillRect(offset, -cueThickness/2, cueLength - 20, cueThickness);
        
        // Ferrule (White part before tip)
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(offset, -cueThickness/2, 10, cueThickness);
        
        // Tip (Blue)
        ctx.fillStyle = '#00BFFF';
        ctx.fillRect(offset - 5, -cueThickness/2, 5, cueThickness);
        
        // Back grip (Black)
        ctx.fillStyle = '#222222';
        ctx.fillRect(offset + cueLength - 120, -cueThickness/2 - 1, 120, cueThickness + 2);
        
        ctx.restore();
    }
});

// --- Game Logic: Pockets ---
Events.on(engine, 'collisionStart', function(event) {
    const pairs = event.pairs;

    for (let i = 0; i < pairs.length; i++) {
        const pair = pairs[i];
        
        let pocket = null;
        let ball = null;

        // Check if one body is a pocket and the other is a ball
        if (pair.bodyA.label === 'pocket' && (pair.bodyB.label === 'whiteBall' || pair.bodyB.label === 'objectBall' || pair.bodyB.label === 'eightBall')) {
            pocket = pair.bodyA;
            ball = pair.bodyB;
        } else if (pair.bodyB.label === 'pocket' && (pair.bodyA.label === 'whiteBall' || pair.bodyA.label === 'objectBall' || pair.bodyA.label === 'eightBall')) {
            pocket = pair.bodyB;
            ball = pair.bodyA;
        }

        if (pocket && ball) {
            // Ball entered pocket
            if (ball.label === 'whiteBall') {
                // Foul: White ball in pocket. Reset its position
                setTimeout(() => {
                    Matter.Body.setPosition(whiteBall, { x: TABLE_WIDTH * 0.25, y: TABLE_HEIGHT / 2 });
                    Matter.Body.setVelocity(whiteBall, { x: 0, y: 0 });
                }, 100); // Small delay to avoid physics glitches
            } else {
                // Object ball in pocket. Remove it!
                setTimeout(() => {
                    Composite.remove(engine.world, ball);
                }, 10);
                
                if (ball.label === 'eightBall') {
                    // Game Over Logic could go here
                    alert("8-Ball Pocketed!");
                }
            }
        }
    }
});

// Reset Button Logic
document.getElementById('reset-btn').addEventListener('click', () => {
    setupBalls();
});
