let game = { nick: "PLAYER", money: 1000, awards: 0, world: 1, ownedCars: [0], activeCarID: 0, gfx: 'medium', tickets: {w2:false} };
const WORLD_CARS = { 1: genCars(1, 50), 2: genCars(2, 40) };

function genCars(w, c) {
    return Array.from({length: c}, (_, i) => ({
        id: i, name: `UNIT #${i+1}`, rarity: i < 5 ? 'LEGEND' : 'COMMON', 
        color: Math.random() * 0xffffff, speed: 1.2 + (Math.random() * w)
    }));
}

let scene, camera, renderer, playerObj, curve, isRacing = false, currentSpeed = 0, keys = {};

function initEngine() {
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(75, window.innerWidth/window.innerHeight, 0.1, 2000);
    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(window.devicePixelRatio > 1.5 ? 1.5 : 1); // Оптимизация для мобилок
    document.body.appendChild(renderer.domElement);
    
    scene.add(new THREE.AmbientLight(0xffffff, 1.5));
    const pts = [new THREE.Vector3(0,0,0), new THREE.Vector3(400,0,400), new THREE.Vector3(800,0,0), new THREE.Vector3(0,0,0)];
    curve = new THREE.CatmullRomCurve3(pts, true);
    
    const roadMat = new THREE.MeshPhongMaterial({color: 0x111111});
    for(let i=0; i<100; i++) {
        const road = new THREE.Mesh(new THREE.BoxGeometry(70, 1, 25), roadMat);
        road.position.copy(curve.getPoint(i/100));
        road.lookAt(curve.getPoint((i+1)%100/100));
        scene.add(road);
    }
    setupTouch();
}

// МОБИЛЬНОЕ УПРАВЛЕНИЕ
function setupTouch() {
    const bind = (id, key) => {
        const el = document.getElementById(id);
        el.addEventListener('touchstart', (e) => { e.preventDefault(); keys[key] = true; });
        el.addEventListener('touchend', () => { keys[key] = false; });
    };
    bind('btn-left', 'a'); bind('btn-right', 'd'); bind('btn-gas', 'w');
}

function confirmNickname() {
    game.nick = document.getElementById('nickname-input').value || "RACER";
    document.getElementById('login-screen').style.display = 'none';
    document.getElementById('main-menu').style.display = 'flex';
    initEngine(); animate(); renderGarage();
}

function renderGarage() {
    document.getElementById('money-display').innerText = Math.floor(game.money);
    const grid = document.getElementById('cars-grid');
    grid.innerHTML = "";
    WORLD_CARS[game.world].forEach(car => {
        const owned = game.ownedCars.includes(car.id);
        const card = document.createElement('div');
        card.className = `car-card ${owned ? '' : 'locked'} ${game.activeCarID === car.id ? 'active' : ''}`;
        card.innerHTML = `${car.name}`;
        if(owned) card.onclick = () => { game.activeCarID = car.id; renderGarage(); };
        grid.appendChild(card);
    });
}

function startGame() {
    isRacing = true;
    document.getElementById('main-menu').style.display = 'none';
    document.getElementById('ui').style.display = 'block';
    
    if(playerObj) scene.remove(playerObj);
    const car = WORLD_CARS[game.world].find(c => c.id === game.activeCarID);
    let res = game.gfx === 'low' ? 1 : 8;
    playerObj = new THREE.Mesh(new THREE.BoxGeometry(5,2,10, res, res, res), new THREE.MeshPhongMaterial({color: car.color}));
    scene.add(playerObj);
}

function animate() {
    requestAnimationFrame(animate);
    if(isRacing) {
        let maxS = WORLD_CARS[game.world].find(c => c.id === game.activeCarID).speed;
        if(keys.w) currentSpeed = Math.min(currentSpeed + 0.03, maxS);
        else currentSpeed *= 0.98;
        
        if(keys.a) playerObj.rotation.y += 0.05;
        if(keys.d) playerObj.rotation.y -= 0.05;
        
        playerObj.position.x += Math.sin(playerObj.rotation.y) * currentSpeed;
        playerObj.position.z += Math.cos(playerObj.rotation.y) * currentSpeed;
        
        camera.position.set(playerObj.position.x - Math.sin(playerObj.rotation.y)*60, 40, playerObj.position.z - Math.cos(playerObj.rotation.y)*60);
        camera.lookAt(playerObj.position);
        
        document.getElementById('race-speed').innerText = `${Math.floor(currentSpeed * 70)} KM/H`;
    }
    renderer.render(scene, camera);
}

// Обновление размеров при повороте экрана
window.addEventListener('resize', () => {
    if(renderer) {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
    }
});