
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

// ============================================
// JUNGLE RUN ULTIMATE 5.0
// Smooth Speed Increase + Running Animation
// No Attack
// ============================================

const $ = id => document.getElementById(id);
const container = $("game-container");

let scene, camera, renderer, clock;
let player, playerVisual, monster;

let roadTiles = [], trees = [], scenery = [];
let coins = [], obstacles = [], powerups = [], particles = [], rain = [];

let running = false;
let paused = false;
let lane = 1;

let score = 0;
let coinCount = 0;
let distance = 0;
let speed = 19;
let speedLevel = 0;
let runPhase = 0;

let bestScore = Number(localStorage.getItem("jungleRunBestScore") || 0);

let jumpTime = 0;
let slideTime = 0;
let monsterDistance = 12.5;

let isJumping = false;
let isSliding = false;

let shieldActive = false;
let magnetActive = false;
let doubleCoinsActive = false;

let shieldTimer = 0;
let magnetTimer = 0;
let doubleTimer = 0;

let coinTimer = 0;
let obstacleTimer = 0;
let powerupTimer = 0;
let monsterTimer = 0;
let weatherTimer = 0;
let lightningTimer = 0;

let soundEnabled = true;
let audioContext = null;
let night = false;

const lanes = [-2.5, 0, 2.5];
const materials = {};

let hudExtra, mobileControls, bestText, levelText;
let monsterBar, rainGroup, sunLight, ambientLight;

const menu = $("menu");
const pauseMenu = $("pauseMenu");
const settingsMenu = $("settingsMenu");
const gameOver = $("gameOver");

const scoreText = $("score");
const coinsText = $("coins");
const finalScore = $("finalScore");

// ============================================
// MATERIALS
// ============================================

function mat(color, roughness = 0.9, metalness = 0) {
    return new THREE.MeshStandardMaterial({
        color, roughness, metalness
    });
}

function box(w, h, d, material, x = 0, y = 0, z = 0) {
    const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, d), material
    );
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
}

function sphere(radius, material, x = 0, y = 0, z = 0) {
    const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(radius, 16, 12), material
    );
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    return mesh;
}

function cylinder(rt, rb, h, material, x = 0, y = 0, z = 0) {
    const mesh = new THREE.Mesh(
        new THREE.CylinderGeometry(rt, rb, h, 14), material
    );
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    return mesh;
}

function createMaterials() {
    materials.grass = mat(0x426b2c);
    materials.stone = mat(0x77766c);
    materials.stoneLight = mat(0x9a9585);
    materials.stoneDark = mat(0x45453e);
    materials.wood = mat(0x49301d);
    materials.leaf = mat(0x24572a);
    materials.leafLight = mat(0x3d7734);
    materials.red = mat(0xc92e20);
    materials.blue = mat(0x176b9a);
    materials.skin = mat(0xc58a62);
    materials.pants = mat(0x202b39);

    materials.gold = new THREE.MeshStandardMaterial({
        color: 0xffc928,
        metalness: 0.8,
        roughness: 0.22,
        emissive: 0x6d3500,
        emissiveIntensity: 0.4
    });

    materials.water = new THREE.MeshStandardMaterial({
        color: 0x21bde8,
        transparent: true,
        opacity: 0.72
    });
}

// ============================================
// INITIALIZE
// ============================================

function init() {
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x91c8df);
    scene.fog = new THREE.Fog(0x91c8df, 35, 125);

    camera = new THREE.PerspectiveCamera(
        65, window.innerWidth / window.innerHeight, 0.1, 300
    );

    camera.position.set(0, 5.2, 11);
    camera.lookAt(0, 2, -8);

    renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: "high-performance"
    });

    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.7));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;

    container.appendChild(renderer.domElement);
    clock = new THREE.Clock();

    ambientLight = new THREE.HemisphereLight(0xc9edff, 0x354321, 2.1);
    scene.add(ambientLight);

    sunLight = new THREE.DirectionalLight(0xffedc3, 2.5);
    sunLight.position.set(-12, 22, 12);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(1024, 1024);
    scene.add(sunLight);

    createMaterials();
    createWorld();
    createPlayer();
    createMonster();
    createRain();
    createHUD();
    createMobileControls();
    setupEvents();

    $("loading").classList.add("hidden");
    menu.classList.remove("hidden");

    animate();
}

// ============================================
// WORLD
// ============================================

function createWorld() {
    const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(250, 300), materials.grass
    );

    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, -0.12, -70);
    ground.receiveShadow = true;
    scene.add(ground);

    for (let row = 0; row < 45; row++) {
        for (let col = 0; col < 5; col++) {
            const tile = box(
                1.48, 0.23, 2.1,
                Math.random() > 0.5 ? materials.stone : materials.stoneLight,
                (col - 2) * 1.48, 0, -row * 2.1
            );

            tile.position.x += (Math.random() - 0.5) * 0.08;
            scene.add(tile);
            roadTiles.push(tile);
        }
    }

    for (let i = 0; i < 45; i++) {
        for (const side of [-1, 1]) {
            const edge = box(
                0.45, 0.55, 1.7, materials.stoneDark,
                side * 4, 0.12, -i * 2.1
            );
            scene.add(edge);
            roadTiles.push(edge);
        }
    }

    for (let i = 0; i < 55; i++) {
        createTree(-1, -i * 4 - 5);
        createTree(1, -i * 4 - 7);
    }

    for (let i = 0; i < 6; i++) createTemple(-i * 45 - 35);

    createWaterfall(-1, -45);
    createWaterfall(1, -85);

    for (let i = 0; i < 16; i++) {
        createHouse(-1, -i * 19 - 20);
        createHouse(1, -i * 21 - 30);
    }
}

function createTree(side, z) {
    const group = new THREE.Group();
    const x = side * (7 + Math.random() * 7);

    group.add(
        cylinder(0.35, 0.5, 4.5, materials.wood, 0, 2.2, 0),
        sphere(2, materials.leaf, 0, 4.8, 0),
        sphere(1.45, materials.leafLight, 0.8, 5.7, 0.2),
        sphere(1.4, materials.leaf, -0.8, 5.5, -0.2)
    );

    group.position.set(x, 0, z);
    scene.add(group);
    trees.push(group);
}

function createTemple(z) {
    const group = new THREE.Group();

    group.add(
        box(0.8, 5, 0.9, materials.stoneDark, -4.2, 2.5, 0),
        box(0.8, 5, 0.9, materials.stoneDark, 4.2, 2.5, 0),
        box(9.2, 0.8, 1.2, materials.stoneLight, 0, 5, 0)
    );

    group.position.z = z;
    scene.add(group);
    scenery.push(group);
}

function createWaterfall(side, z) {
    const group = new THREE.Group();

    group.add(
        box(2.2, 8, 2.5, materials.stoneDark, 0, 4, 0),
        box(1.2, 6.5, 0.15, materials.water, 0, 4, 1.3),
        cylinder(1.5, 1.5, 0.2, materials.water, 0, 0.15, 1.8)
    );

    group.position.set(side * 13, 0, z);
    scene.add(group);
    scenery.push(group);
}

function createHouse(side, z) {
    const group = new THREE.Group();

    const wall = mat(0xb78b52);
    const roof = mat(0x63351d);
    const dark = mat(0x38251b);

    group.add(
        box(4, 2.7, 3.5, wall, 0, 1.35, 0),
        box(4.7, 0.35, 4.2, roof, 0, 2.95, 0),
        box(2.2, 1.5, 0.2, dark, 0, 3.65, 0),
        box(0.9, 1.7, 0.12, dark, 0, 0.85, 1.8),
        box(0.8, 0.8, 0.12, materials.blue, 1.25, 1.7, 1.82),
        cylinder(0.1, 0.1, 1.2, materials.wood, 0, 3.2, 0)
    );

    group.position.set(side * (9 + Math.random() * 3), 0, z);
    scene.add(group);
    scenery.push(group);
}

// ============================================
// PLAYER
// ============================================

function limb(length, radius, material) {
    return cylinder(radius, radius * 0.85, length, material);
}

function createPlayer() {
    player = new THREE.Group();
    player.position.set(0, 0, 3);

    playerVisual = new THREE.Group();
    playerVisual.position.y = 0.45;
    player.add(playerVisual);

    const shirt = materials.blue;
    const skin = materials.skin;
    const pants = materials.pants;
    const shoes = mat(0x171717);
    const hair = mat(0x21180f);

    playerVisual.add(
        box(0.78, 1.05, 0.43, shirt, 0, 1.45, 0),
        sphere(0.34, skin, 0, 2.55, 0),
        sphere(0.345, hair, 0, 2.76, -0.02),
        cylinder(0.14, 0.14, 0.23, skin, 0, 2.15, 0),
        box(0.8, 0.13, 0.46, mat(0x3a2618), 0, 0.91, 0)
    );

    const arms = [];
    const legs = [];

    for (const side of [-1, 1]) {
        const arm = new THREE.Group();
        arm.position.set(side * 0.48, 1.85, 0);

        arm.add(
            limb(0.55, 0.13, shirt).translateY(-0.28),
            limb(0.48, 0.105, skin).translateY(-0.82),
            sphere(0.13, skin, 0, -1.08, 0)
        );

        playerVisual.add(arm);
        arms.push(arm);

        const leg = new THREE.Group();
        leg.position.set(side * 0.22, 0.88, 0);

        leg.add(
            limb(0.58, 0.17, pants).translateY(-0.28),
            limb(0.52, 0.12, pants).translateY(-0.84),
            box(0.32, 0.17, 0.48, shoes, 0, -1.13, 0.12)
        );

        playerVisual.add(leg);
        legs.push(leg);
    }

    player.userData = { arms, legs };
    scene.add(player);
}

// ============================================
// MONSTER
// ============================================

function createMonster() {
    monster = new THREE.Group();

    const monsterMat = mat(0x426b22);
    const dark = mat(0x1c2614);

    const eyeMat = new THREE.MeshStandardMaterial({
        color: 0xff2020,
        emissive: 0xff0000,
        emissiveIntensity: 1.5
    });

    monster.add(
        sphere(0.85, monsterMat, 0, 1.7, 0),
        sphere(0.65, monsterMat, 0, 2.7, 0),
        sphere(0.16, eyeMat, -0.25, 2.8, 0.52),
        sphere(0.16, eyeMat, 0.25, 2.8, 0.52),
        box(0.65, 0.16, 0.2, dark, 0, 2.35, 0.55),
        cylinder(0.14, 0.18, 1.1, monsterMat, -0.45, 0.55, 0),
        cylinder(0.14, 0.18, 1.1, monsterMat, 0.45, 0.55, 0)
    );

    for (const side of [-1, 1]) {
        const horn = new THREE.Mesh(
            new THREE.ConeGeometry(0.18, 0.65, 8), dark
        );
        horn.position.set(side * 0.38, 3.3, 0);
        monster.add(horn);
    }

    monster.position.set(0, 0, player.position.z + monsterDistance);
    scene.add(monster);
}

function updateMonster(dt) {
    if (!monster) return;

    monsterTimer += dt;

    monster.position.x = THREE.MathUtils.damp(
        monster.position.x, player.position.x, 2.5, dt
    );

    monster.position.z = player.position.z + monsterDistance;
    monster.position.y = Math.abs(Math.sin(performance.now() * 0.008)) * 0.15;
    monster.rotation.x = Math.sin(performance.now() * 0.006) * 0.04;

    if (monsterTimer > 5) {
        monsterDistance -= 0.08;
        monsterTimer = 0;
    }

    monsterDistance = Math.max(2.5, monsterDistance);

    if (monsterDistance <= 2.5) endGame();
}

// ============================================
// COINS AND OBSTACLES
// ============================================

function spawnCoinLine() {
    const selectedLane = Math.floor(Math.random() * 3);

    for (let i = 0; i < 5; i++) {
        const group = new THREE.Group();

        const ring = new THREE.Mesh(
            new THREE.TorusGeometry(0.34, 0.105, 10, 22),
            materials.gold
        );

        group.add(ring, sphere(0.19, materials.gold));
        group.position.set(lanes[selectedLane], 1.45, -75 - i * 2.2);

        scene.add(group);
        coins.push(group);
    }
}

function spawnObstacle() {
    const obstacle = new THREE.Group();

    const selectedLane = Math.floor(Math.random() * 3);
    const type = Math.random();

    if (type < 0.34) {
        const rock = new THREE.Mesh(
            new THREE.DodecahedronGeometry(0.75, 1),
            materials.stoneDark
        );
        rock.scale.set(1.1, 0.85, 0.8);
        rock.position.y = 0.65;
        obstacle.add(rock);
        obstacle.userData.type = "rock";

    } else if (type < 0.68) {
        const log = cylinder(0.28, 0.28, 2.3, materials.wood);
        log.rotation.z = Math.PI / 2;
        log.position.y = 0.7;
        obstacle.add(log);
        obstacle.userData.type = "log";

    } else {
        obstacle.add(
            box(0.2, 1.4, 0.2, materials.wood, -0.95, 0.7, 0),
            box(0.2, 1.4, 0.2, materials.wood, 0.95, 0.7, 0),
            box(2.1, 0.35, 0.3, materials.red, 0, 0.9, 0)
        );
        obstacle.userData.type = "barrier";
    }

    obstacle.position.set(lanes[selectedLane], 0, -90);
    scene.add(obstacle);
    obstacles.push(obstacle);
}

// ============================================
// POWERUPS
// ============================================

function spawnPowerup() {
    const types = ["shield", "magnet", "double"];
    const type = types[Math.floor(Math.random() * types.length)];

    const group = new THREE.Group();

    const colors = {
        shield: 0x20aaff,
        magnet: 0xff3333,
        double: 0xffc928
    };

    const color = colors[type];

    const orbMat = new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.8
    });

    group.add(
        sphere(0.42, orbMat),
        new THREE.Mesh(
            new THREE.TorusGeometry(0.58, 0.07, 10, 24), orbMat
        )
    );

    group.position.set(lanes[Math.floor(Math.random() * 3)], 1.5, -95);
    group.userData.type = type;

    scene.add(group);
    powerups.push(group);
}

function activatePowerup(type) {
    if (type === "shield") {
        shieldActive = true;
        shieldTimer = 8;
    }

    if (type === "magnet") {
        magnetActive = true;
        magnetTimer = 10;
    }

    if (type === "double") {
        doubleCoinsActive = true;
        doubleTimer = 10;
    }

    playSound(850, 0.15);
}

function updatePowerups(dt) {
    if (shieldActive && (shieldTimer -= dt) <= 0) shieldActive = false;
    if (magnetActive && (magnetTimer -= dt) <= 0) magnetActive = false;
    if (doubleCoinsActive && (doubleTimer -= dt) <= 0) doubleCoinsActive = false;

    hudExtra.textContent = [
        shieldActive ? "🛡️ SHIELD" : "",
        magnetActive ? "🧲 MAGNET" : "",
        doubleCoinsActive ? "✨ DOUBLE" : ""
    ].filter(Boolean).join("  ");
}

// ============================================
// RAIN AND THUNDER
// ============================================

function createRain() {
    rainGroup = new THREE.Group();

    const rainMaterial = new THREE.LineBasicMaterial({
        color: 0xaadfff,
        transparent: true,
        opacity: 0.5
    });

    for (let i = 0; i < 300; i++) {
        const geometry = new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(0, 0, 0),
            new THREE.Vector3(0, -0.8, 0)
        ]);

        const line = new THREE.Line(geometry, rainMaterial);

        line.position.set(
            (Math.random() - 0.5) * 45,
            Math.random() * 25,
            -Math.random() * 100
        );

        rainGroup.add(line);
        rain.push(line);
    }

    rainGroup.visible = false;
    scene.add(rainGroup);
}

function updateWeather(dt) {
    weatherTimer += dt;
    lightningTimer += dt;

    if (weatherTimer > 35) {
        rainGroup.visible = !rainGroup.visible;
        weatherTimer = 0;
    }

    if (rainGroup.visible) {
        for (const drop of rain) {
            drop.position.y -= 28 * dt;
            drop.position.z += speed * dt;

            if (drop.position.y < 0) {
                drop.position.y = 22;
                drop.position.x = (Math.random() - 0.5) * 45;
            }

            if (drop.position.z > 15) drop.position.z = -100;
        }
    }

    if (lightningTimer > 12) {
        sunLight.intensity = 5;
        scene.background.set(0xc7d9e8);
        lightningTimer = -0.15;
        playSound(75, 0.3);
    } else if (lightningTimer > 0) {
        sunLight.intensity = night ? 0.6 : 2.5;
        scene.background.set(night ? 0x071426 : 0x91c8df);
    }

    night = Math.floor(distance / 250) % 2 === 1;

    if (night) {
        ambientLight.intensity = 0.55;
        sunLight.intensity = 0.8;
        scene.background.set(0x071426);
        scene.fog.color.set(0x071426);
    } else {
        ambientLight.intensity = 2.1;
        if (lightningTimer >= 0) sunLight.intensity = 2.5;
        scene.background.set(0x91c8df);
        scene.fog.color.set(0x91c8df);
    }
}

// ============================================
// HUD
// ============================================

function createHUD() {
    hudExtra = document.createElement("div");
    hudExtra.style.cssText = `
        position:absolute;top:65px;left:50%;
        transform:translateX(-50%);color:white;
        font:bold 15px Arial;text-shadow:0 2px 5px black;
        z-index:20;pointer-events:none;text-align:center;
    `;
    container.appendChild(hudExtra);

    bestText = document.createElement("div");
    bestText.style.cssText = `
        position:absolute;top:95px;left:15px;
        color:#ffd447;font:bold 15px Arial;
        text-shadow:0 2px 4px black;z-index:20;
        pointer-events:none;
    `;
    container.appendChild(bestText);

    levelText = document.createElement("div");
    levelText.style.cssText = `
        position:absolute;top:125px;left:15px;
        color:white;font:bold 15px Arial;
        text-shadow:0 2px 4px black;z-index:20;
        pointer-events:none;
    `;
    container.appendChild(levelText);

    monsterBar = document.createElement("div");
    monsterBar.style.cssText = `
        position:absolute;bottom:20px;left:50%;
        transform:translateX(-50%);color:#ffaaaa;
        font:bold 14px Arial;text-shadow:0 2px 5px black;
        z-index:20;pointer-events:none;
    `;
    container.appendChild(monsterBar);

    updateHUD();
}

function updateHUD() {
    bestText.textContent = "🏆 BEST: " + bestScore;
    levelText.textContent = "LEVEL: " + (speedLevel + 1);
    monsterBar.textContent =
        "👹 MONSTER DISTANCE: " + Math.max(0, monsterDistance).toFixed(1);
}

function createMobileControls() {
    mobileControls = document.createElement("div");

    mobileControls.style.cssText = `
        position:absolute;bottom:65px;left:0;width:100%;
        display:flex;justify-content:space-around;
        align-items:center;z-index:50;pointer-events:none;
    `;

    const buttons = [
        ["⬅ LEFT", moveLeft],
        ["⬆ JUMP", jump],
        ["⬇ SLIDE", slide],
        ["RIGHT ➡", moveRight]
    ];

    for (const [label, action] of buttons) {
        const button = document.createElement("button");
        button.textContent = label;

        button.style.cssText = `
            pointer-events:auto;background:#152c20dd;
            color:white;border:2px solid #e6b84a;
            border-radius:12px;padding:12px 9px;
            font-weight:bold;font-size:12px;touch-action:none;
        `;

        button.addEventListener("pointerdown", event => {
            event.preventDefault();
            action();
        });

        mobileControls.appendChild(button);
    }

    container.appendChild(mobileControls);
}

// ============================================
// PARTICLES
// ============================================

function createCoinParticles(position) {
    for (let i = 0; i < 7; i++) {
        const particle = sphere(0.07, materials.gold);
        particle.position.copy(position);

        particle.userData.velocity = new THREE.Vector3(
            (Math.random() - 0.5) * 3,
            Math.random() * 3,
            (Math.random() - 0.5) * 2
        );

        scene.add(particle);
        particles.push(particle);
    }
}

function updateParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];

        p.position.addScaledVector(p.userData.velocity, dt);
        p.userData.velocity.y -= 5 * dt;
        p.scale.multiplyScalar(0.97);

        if (p.scale.x < 0.02) {
            scene.remove(p);
            particles.splice(i, 1);
        }
    }
}

// ============================================
// MOVEMENT
// ============================================

function moveLeft() {
    if (!running || paused) return;
    lane = Math.max(0, lane - 1);
    playSound(300, 0.05);
}

function moveRight() {
    if (!running || paused) return;
    lane = Math.min(2, lane + 1);
    playSound(350, 0.05);
}

function jump() {
    if (!running || paused || isJumping || isSliding) return;
    isJumping = true;
    jumpTime = 0;
    playSound(500, 0.08);
}

function slide() {
    if (!running || paused || isJumping || isSliding) return;
    isSliding = true;
    slideTime = 0;
    playSound(220, 0.08);
}

// Improved running animation
function updatePlayer(dt) {
    player.position.x = THREE.MathUtils.damp(
        player.position.x, lanes[lane], 12, dt
    );

    if (isJumping) {
        jumpTime += dt;
        const t = Math.min(jumpTime / 0.85, 1);
        player.position.y = Math.sin(t * Math.PI) * 2.5;

        if (t >= 1) {
            isJumping = false;
            player.position.y = 0;
        }
    }

    if (isSliding) {
        slideTime += dt;

        playerVisual.scale.y = THREE.MathUtils.damp(
            playerVisual.scale.y, 0.52, 18, dt
        );

        playerVisual.position.y = THREE.MathUtils.damp(
            playerVisual.position.y, 0.32, 18, dt
        );

        if (slideTime > 0.85) isSliding = false;
    }

    runPhase += dt * (8 + speed * 0.12);

    const swing = Math.sin(runPhase);

    if (!isSliding) {
        playerVisual.scale.y = THREE.MathUtils.damp(
            playerVisual.scale.y, 1, 14, dt
        );

        playerVisual.position.y =
            0.45 + Math.abs(Math.sin(runPhase * 2)) * 0.09;

        player.userData.legs[0].rotation.x = swing * 0.9;
        player.userData.legs[1].rotation.x = -swing * 0.9;

        player.userData.arms[0].rotation.x = -swing * 0.85;
        player.userData.arms[1].rotation.x = swing * 0.85;

        playerVisual.rotation.z = swing * 0.025;
    } else {
        player.userData.legs.forEach(leg => {
            leg.rotation.x = -1.1;
        });

        player.userData.arms.forEach(arm => {
            arm.rotation.x = 1.2;
        });
    }
}

// ============================================
// OBJECT UPDATES
// ============================================

function updateObjects(dt) {
    const movement = speed * dt;

    for (const tile of roadTiles) {
        tile.position.z += movement;
        if (tile.position.z > 13) tile.position.z -= 94.5;
    }

    for (const tree of trees) {
        tree.position.z += movement * 0.85;
        if (tree.position.z > 15) tree.position.z -= 220;
    }

    for (const item of scenery) {
        item.position.z += movement * 0.85;
        if (item.position.z > 25) item.position.z -= 300;
    }

    for (let i = coins.length - 1; i >= 0; i--) {
        const coin = coins[i];

        coin.position.z += movement;
        coin.rotation.y += dt * 3.5;
        coin.position.y = 1.45 + Math.sin(performance.now() * 0.005 + i) * 0.12;

        if (magnetActive && coin.position.z > -12) {
            coin.position.x = THREE.MathUtils.damp(
                coin.position.x, player.position.x, 5, dt
            );
            coin.position.z = THREE.MathUtils.damp(
                coin.position.z, player.position.z, 5, dt
            );
        }

        const dx = Math.abs(coin.position.x - player.position.x);
        const dz = Math.abs(coin.position.z - player.position.z);

        if (dx < 0.85 && dz < 1.1 && player.position.y < 1.1) {
            scene.remove(coin);
            coins.splice(i, 1);

            coinCount += doubleCoinsActive ? 2 : 1;
            playSound(750, 0.07);
            createCoinParticles(coin.position);

        } else if (coin.position.z > 12) {
            scene.remove(coin);
            coins.splice(i, 1);
        }
    }

    for (let i = obstacles.length - 1; i >= 0; i--) {
        const obstacle = obstacles[i];
        obstacle.position.z += movement;

        const dx = Math.abs(obstacle.position.x - player.position.x);
        const dz = Math.abs(obstacle.position.z - player.position.z);

        if (dx < 1 && dz < 1) {
            const type = obstacle.userData.type;

            const safe =
                (type === "rock" && isJumping) ||
                (type === "log" && isSliding);

            if (!safe) {
                if (shieldActive) {
                    shieldActive = false;
                    scene.remove(obstacle);
                    obstacles.splice(i, 1);
                    continue;
                }

                endGame();
                return;
            }
        }

        if (obstacle.position.z > 12) {
            scene.remove(obstacle);
            obstacles.splice(i, 1);
        }
    }

    for (let i = powerups.length - 1; i >= 0; i--) {
        const item = powerups[i];
        item.position.z += movement;
        item.rotation.y += dt * 2.5;

        if (
            Math.abs(item.position.x - player.position.x) < 0.9 &&
            Math.abs(item.position.z - player.position.z) < 1.1
        ) {
            activatePowerup(item.userData.type);
            createCoinParticles(item.position);
            scene.remove(item);
            powerups.splice(i, 1);

        } else if (item.position.z > 12) {
            scene.remove(item);
            powerups.splice(i, 1);
        }
    }

    coinTimer += dt;
    obstacleTimer += dt;
    powerupTimer += dt;

    if (coinTimer > 2.2 && coins.length < 18) {
        spawnCoinLine();
        coinTimer = 0;
    }

    if (obstacleTimer > Math.max(0.85, 1.7 - distance / 1800)) {
        spawnObstacle();
        obstacleTimer = 0;
    }

    if (powerupTimer > 8 && powerups.length < 2) {
        spawnPowerup();
        powerupTimer = 0;
    }
}

// ============================================
// SCORE AND GRADUAL SPEED
// ============================================

function updateScore(dt) {
    distance += speed * dt * 0.5;
    score = Math.floor(distance) + coinCount * 10;

    // Speed increases every 500 score
    speedLevel = Math.floor(score / 500);

    const targetSpeed = Math.min(32, 19 + speedLevel * 1.5);

    speed = THREE.MathUtils.damp(
        speed, targetSpeed, 0.8, dt
    );

    if (score > bestScore) {
        bestScore = score;
        localStorage.setItem("jungleRunBestScore", bestScore);
    }

    scoreText.textContent = score;
    coinsText.textContent = coinCount;

    updateHUD();
}

// ============================================
// CAMERA
// ============================================

function updateCamera(dt) {
    camera.position.x = THREE.MathUtils.damp(
        camera.position.x, player.position.x * 0.22, 3, dt
    );

    camera.lookAt(
        player.position.x * 0.15,
        1.8 + player.position.y * 0.12,
        -8
    );
}

// ============================================
// SOUND
// ============================================

function playSound(frequency = 440, duration = 0.1) {
    if (!soundEnabled) return;

    try {
        if (!audioContext) {
            audioContext = new (
                window.AudioContext || window.webkitAudioContext
            )();
        }

        if (audioContext.state === "suspended") audioContext.resume();

        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();

        oscillator.type = "sine";
        oscillator.frequency.value = frequency;

        gain.gain.setValueAtTime(0.08, audioContext.currentTime);
        gain.gain.exponentialRampToValueAtTime(
            0.001, audioContext.currentTime + duration
        );

        oscillator.connect(gain);
        gain.connect(audioContext.destination);

        oscillator.start();
        oscillator.stop(audioContext.currentTime + duration);

    } catch (error) {
        console.warn("Sound unavailable:", error);
    }
}

// ============================================
// RESET AND GAME CONTROL
// ============================================

function clearObjects(array) {
    for (const object of array) scene.remove(object);
    array.length = 0;
}

function resetGame() {
    clearObjects(coins);
    clearObjects(obstacles);
    clearObjects(powerups);
    clearObjects(particles);

    score = 0;
    coinCount = 0;
    distance = 0;
    speed = 19;
    speedLevel = 0;
    runPhase = 0;
    lane = 1;

    monsterDistance = 12.5;
    monsterTimer = 0;

    jumpTime = 0;
    slideTime = 0;

    isJumping = false;
    isSliding = false;

    shieldActive = false;
    magnetActive = false;
    doubleCoinsActive = false;

    shieldTimer = 0;
    magnetTimer = 0;
    doubleTimer = 0;

    coinTimer = 0;
    obstacleTimer = 0;
    powerupTimer = 0;

    player.position.set(0, 0, 3);
    player.rotation.set(0, 0, 0);

    playerVisual.position.set(0, 0.45, 0);
    playerVisual.rotation.set(0, 0, 0);
    playerVisual.scale.set(1, 1, 1);

    player.userData.arms.forEach(arm => arm.rotation.set(0, 0, 0));
    player.userData.legs.forEach(leg => leg.rotation.set(0, 0, 0));

    monster.position.set(0, 0, player.position.z + monsterDistance);

    scoreText.textContent = "0";
    coinsText.textContent = "0";
    finalScore.textContent = "0";

    camera.position.set(0, 5.2, 11);
    updateHUD();
}

function startGame() {
    resetGame();

    menu.classList.add("hidden");
    pauseMenu.classList.add("hidden");
    settingsMenu.classList.add("hidden");
    gameOver.classList.add("hidden");

    running = true;
    paused = false;

    clock.getDelta();
    clock.start();

    spawnCoinLine();
    spawnObstacle();
    spawnPowerup();
}

function endGame() {
    if (!running) return;

    running = false;
    paused = false;

    if (score > bestScore) {
        bestScore = score;
        localStorage.setItem("jungleRunBestScore", bestScore);
    }

    finalScore.textContent = score;
    updateHUD();

    gameOver.classList.remove("hidden");
    playSound(110, 0.35);
}

function pauseGame() {
    if (!running) return;
    paused = true;
    pauseMenu.classList.remove("hidden");
}

function resumeGame() {
    paused = false;
    pauseMenu.classList.add("hidden");
    clock.getDelta();
}

function openSettings() {
    menu.classList.add("hidden");
    settingsMenu.classList.remove("hidden");
}

function closeSettings() {
    settingsMenu.classList.add("hidden");
    menu.classList.remove("hidden");
}

function changeQuality() {
    const quality = $("quality").value;

    const ratio = quality === "low"
        ? 1
        : quality === "high"
            ? Math.min(devicePixelRatio, 2)
            : Math.min(devicePixelRatio, 1.5);

    renderer.setPixelRatio(ratio);
    renderer.shadowMap.enabled = quality !== "low";
}

// ============================================
// EVENTS
// ============================================

function setupEvents() {
    window.addEventListener("keydown", event => {
        if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", " "].includes(event.key)) {
            event.preventDefault();
        }

        const key = event.key.toLowerCase();

        if (event.key === "ArrowLeft" || key === "a") moveLeft();
        if (event.key === "ArrowRight" || key === "d") moveRight();

        if (event.key === "ArrowUp" || event.key === " " || key === "w") jump();
        if (event.key === "ArrowDown" || key === "s") slide();

        if (event.key === "Escape") {
            if (paused) resumeGame();
            else pauseGame();
        }
    });

    let touchStartX = 0;
    let touchStartY = 0;

    container.addEventListener("touchstart", event => {
        const touch = event.changedTouches[0];
        touchStartX = touch.clientX;
        touchStartY = touch.clientY;
    }, { passive: true });

    container.addEventListener("touchend", event => {
        const touch = event.changedTouches[0];
        const dx = touch.clientX - touchStartX;
        const dy = touch.clientY - touchStartY;

        if (Math.max(Math.abs(dx), Math.abs(dy)) < 30) return;

        if (Math.abs(dx) > Math.abs(dy)) {
            if (dx > 0) moveRight();
            else moveLeft();
        } else {
            if (dy < 0) jump();
            else slide();
        }
    }, { passive: true });

    $("startBtn").addEventListener("click", startGame);
    $("pauseBtn").addEventListener("click", pauseGame);
    $("resumeBtn").addEventListener("click", resumeGame);
    $("restartBtn").addEventListener("click", startGame);
    $("playAgainBtn").addEventListener("click", startGame);

    $("quitBtn").addEventListener("click", () => {
        running = false;
        paused = false;
        pauseMenu.classList.add("hidden");
        menu.classList.remove("hidden");
    });

    $("homeBtn").addEventListener("click", () => {
        running = false;
        paused = false;
        gameOver.classList.add("hidden");
        menu.classList.remove("hidden");
    });

    $("settingsBtn").addEventListener("click", openSettings);
    $("backBtn").addEventListener("click", closeSettings);
    $("quality").addEventListener("change", changeQuality);

    $("soundToggle").addEventListener("change", event => {
        soundEnabled = event.target.checked;
    });

    window.addEventListener("resize", () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
    });
}

// ============================================
// MAIN GAME LOOP
// ============================================

function animate() {
    requestAnimationFrame(animate);

    const dt = Math.min(clock.getDelta(), 0.05);

    if (running && !paused) {
        updatePlayer(dt);
        updateObjects(dt);
        updateParticles(dt);
        updatePowerups(dt);
        updateMonster(dt);
        updateWeather(dt);
        updateCamera(dt);
        updateScore(dt);
    }

    renderer.render(scene, camera);
}

// ============================================
// START
// ============================================

try {
    init();
} catch (error) {
    console.error("Jungle Run Error:", error);
    $("loading").textContent = "Game loading error. Check the browser console.";
}
