import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// ==========================================
// 1. SCENE
// ==========================================

const scene = new THREE.Scene();
scene.background = new THREE.Color('#dce8e4');
scene.fog = new THREE.Fog('#dce8e4', 38, 88);

const camera = new THREE.PerspectiveCamera(
    65,
    window.innerWidth / window.innerHeight,
    0.1,
    100
);
camera.position.set(0, 12, 20);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.9;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const storeElement = document.getElementById('store');

if (!storeElement) {
    throw new Error('FreshMart: the HTML element with id="store" was not found.');
}

storeElement.appendChild(renderer.domElement);

const environmentGenerator = new THREE.PMREMGenerator(renderer);
scene.environment = environmentGenerator.fromScene(
    new RoomEnvironment(),
    0.04
).texture;
scene.environmentIntensity = 0.68;
environmentGenerator.dispose();

scene.add(new THREE.HemisphereLight('#f6fbff', '#aaa68f', 1.05));

const sunlight = new THREE.DirectionalLight('#fff1dc', 1.55);
sunlight.position.set(-8, 16, 12);
sunlight.castShadow = true;
sunlight.shadow.mapSize.set(2048, 2048);
sunlight.shadow.camera.left = -18;
sunlight.shadow.camera.right = 18;
sunlight.shadow.camera.top = 20;
sunlight.shadow.camera.bottom = -18;
scene.add(sunlight);


// ==========================================
// 2. MATERIALS AND HELPERS
// ==========================================

const makeMaterial = (color, roughness = 0.65, metalness = 0) =>
    new THREE.MeshStandardMaterial({
        color,
        roughness,
        metalness
    });

const mat = {
    floor: makeMaterial('#c9c9bd', 0.9),
    floorTile: makeMaterial('#d8d6cc', 0.72),
    floorTileAlt: makeMaterial('#cccfc7', 0.76),
    wall: makeMaterial('#f5f3e9'),
    wood: makeMaterial('#b9946c'),
    shelf: makeMaterial('#e5e3da', 0.48, 0.14),
    metal: makeMaterial('#697a78', 0.32, 0.62),
    green: makeMaterial('#24764b'),
    darkGreen: makeMaterial('#183b2b'),
    white: makeMaterial('#faf8ef'),
    light: new THREE.MeshStandardMaterial({
        color: '#fff7e6',
        emissive: '#fff1ce',
        emissiveIntensity: 1.2,
        roughness: 0.35
    }),
    coolLight: new THREE.MeshStandardMaterial({
        color: '#e8fbff',
        emissive: '#b9ecff',
        emissiveIntensity: 1.3,
        roughness: 0.3
    }),
    red: makeMaterial('#c93636'),
    blue: makeMaterial('#367bb5'),
    yellow: makeMaterial('#e8c747'),
    black: makeMaterial('#343b37', 0.4),
    glass: new THREE.MeshStandardMaterial({
        color: '#b9d9d9',
        transparent: true,
        opacity: 0.14,
        roughness: 0.08,
        metalness: 0.1,
        depthWrite: false,
        side: THREE.DoubleSide
    })
};

function addBox(w, h, d, material, x, y, z, parent = scene) {
    const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, d),
        material
    );

    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);

    return mesh;
}

function addCylinder(rt, rb, h, material, x, y, z, parent = scene) {
    const mesh = new THREE.Mesh(
        new THREE.CylinderGeometry(rt, rb, h, 14),
        material
    );

    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);

    return mesh;
}

function makeSign(text, x, y, z, width = 3.2) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;

    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#183b2b';
    ctx.fillRect(0, 0, 512, 128);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 37px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(text).toUpperCase(), 256, 64, 490);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;

    const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(width, 0.72),
        new THREE.MeshBasicMaterial({
            map: texture,
            side: THREE.DoubleSide
        })
    );

    sign.position.set(x, y, z);
    scene.add(sign);

    return sign;
}

function addCeilingLight(x, z) {
    addBox(2.45, 0.055, 0.72, mat.light, x, 4.82, z);

    const light = new THREE.PointLight('#fff2da', 4.2, 9, 1.8);
    light.position.set(x, 4.55, z);
    scene.add(light);
}


// ==========================================
// 3. STORE BUILDING
// ==========================================

addBox(24, 0.3, 28, mat.floor, 0, -0.2, 0);

for (let x = -11; x <= 11; x += 2) {
    for (let z = -13; z <= 13; z += 2) {
        const tileMaterial = ((x + z) / 2) % 2 === 0
            ? mat.floorTile
            : mat.floorTileAlt;

        addBox(
            1.96, 0.045, 1.96,
            tileMaterial,
            x, -0.018, z
        );
    }
}

// Walls
addBox(24, 5, 0.3, mat.wall, 0, 2.3, -14);
addBox(0.3, 5, 28, mat.wall, -12, 2.3, 0);
addBox(0.3, 5, 28, mat.wall, 12, 2.3, 0);

// Ceiling
const ceiling = addBox(
    23.5, 0.15, 27.5,
    mat.white,
    0, 5, 0
);
ceiling.visible = false;

for (let x = -8; x <= 8; x += 4) {
    for (let z = -9; z <= 7; z += 6) {
        addCeilingLight(x, z);
    }
}

// Store branding
addBox(7, 1.15, 0.25, mat.green, 0, 4.15, -13.72);
makeSign('FreshMart', 0, 4.16, -13.57, 6.4);

// Glass shopfront
addBox(24, 0.38, 0.42, mat.metal, 0, 0.08, 13.82);
addBox(24, 0.34, 0.45, mat.green, 0, 4.22, 13.82);
addBox(8.5, 0.92, 0.48, mat.green, 0, 4.85, 13.8);

makeSign(
    'FreshMart  ·  Fresh every day',
    0, 4.86, 14.055, 7.9
);

const storefrontGlass = mat.glass.clone();
storefrontGlass.opacity = 0.12;

for (const [x, width] of [
    [-7.02, 9.72],
    [7.02, 9.72]
]) {
    addBox(
        width, 3.45, 0.045,
        storefrontGlass,
        x, 2.08, 13.82
    );
}

for (const x of [-11.8, -2.1, 2.1, 11.8]) {
    addBox(0.12, 3.55, 0.12, mat.metal, x, 2.08, 13.78);
}

addBox(24, 0.12, 0.16, mat.metal, 0, 3.86, 13.78);
addBox(24, 0.1, 0.16, mat.metal, 0, 0.31, 13.78);

// Automatic sliding doors
const automaticDoors = new THREE.Group();
scene.add(automaticDoors);

const leftDoor = new THREE.Group();
leftDoor.position.set(-1.025, 2.05, 13.78);
automaticDoors.add(leftDoor);

addBox(2.05, 3.2, 0.055, storefrontGlass, 0, 0, 0, leftDoor);
addBox(0.045, 2.95, 0.09, mat.metal, 0.96, 0, -0.045, leftDoor);
addBox(0.045, 0.62, 0.09, mat.metal, 0.72, 0, -0.045, leftDoor);

const rightDoor = new THREE.Group();
rightDoor.position.set(1.025, 2.05, 13.78);
automaticDoors.add(rightDoor);

addBox(2.05, 3.2, 0.055, storefrontGlass, 0, 0, 0, rightDoor);
addBox(0.045, 2.95, 0.09, mat.metal, -0.96, 0, -0.045, rightDoor);
addBox(0.045, 0.62, 0.09, mat.metal, -0.72, 0, -0.045, rightDoor);

// Exterior approach
addBox(
    28, 0.22, 4.5,
    makeMaterial('#b9b8ad', 0.92),
    0, -0.21, 16.15
);

addBox(4.8, 0.04, 1.4, mat.darkGreen, 0, -0.025, 12.45);

for (const x of [-3.2, 3.2]) {
    addCylinder(0.12, 0.16, 0.9, mat.metal, x, 0.45, 14.9);
}


// ==========================================
// 4. PRODUCT CATALOGUE
// ==========================================

const products = [
    // CHILLED DAIRY
    { id: 1, brand: 'Amul', name: 'Taaza Milk', price: 29, emoji: '🥛', color: '#2476b9', category: 'Chilled Dairy', type: 'carton' },
    { id: 2, brand: 'Amul', name: 'Butter', price: 58, emoji: '🧈', color: '#f1c94b', category: 'Chilled Dairy', type: 'box' },
    { id: 3, brand: 'Amul', name: 'Cheese Slices', price: 145, emoji: '🧀', color: '#e6ad34', category: 'Chilled Dairy', type: 'box' },
    { id: 4, brand: 'Amul', name: 'Plain Lassi', price: 25, emoji: '🥛', color: '#f0eee4', category: 'Chilled Dairy', type: 'bottle' },
    { id: 5, brand: 'Mother Dairy', name: 'Curd', price: 35, emoji: '🥣', color: '#e6e0ce', category: 'Chilled Dairy', type: 'tub' },
    { id: 6, brand: 'Milky Mist', name: 'Paneer', price: 95, emoji: '🧀', color: '#faf1d9', category: 'Chilled Dairy', type: 'box' },
    { id: 7, brand: 'Epigamia', name: 'Greek Yoghurt', price: 50, emoji: '🥣', color: '#9c4a85', category: 'Chilled Dairy', type: 'tub' },
    { id: 8, brand: 'Amul', name: 'Vanilla Ice Cream', price: 120, emoji: '🍨', color: '#b9d7ed', category: 'Frozen Foods', type: 'tub' },

    // SNACKS
    { id: 9, brand: "Lay's", name: 'Classic Chips', price: 20, emoji: '🥔', color: '#e9c43c', category: 'Snacks', type: 'packet' },
    { id: 10, brand: 'Kurkure', name: 'Masala Munch', price: 20, emoji: '🌶️', color: '#ef7c28', category: 'Snacks', type: 'packet' },
    { id: 11, brand: 'Bingo!', name: 'Mad Angles', price: 20, emoji: '🔺', color: '#d63a2e', category: 'Snacks', type: 'packet' },
    { id: 12, brand: 'Oreo', name: 'Chocolate Biscuits', price: 35, emoji: '🍪', color: '#2457a7', category: 'Snacks', type: 'packet' },
    { id: 13, brand: 'Sunfeast', name: 'Dark Fantasy', price: 40, emoji: '🍫', color: '#3e2634', category: 'Snacks', type: 'box' },
    { id: 14, brand: 'Parle', name: 'Hide & Seek', price: 30, emoji: '🍪', color: '#2856a0', category: 'Snacks', type: 'packet' },
    { id: 15, brand: 'Cadbury', name: 'Dairy Milk', price: 45, emoji: '🍫', color: '#673b8e', category: 'Snacks', type: 'packet' },
    { id: 16, brand: 'Nestlé', name: 'KitKat', price: 30, emoji: '🍫', color: '#cf332c', category: 'Snacks', type: 'packet' },

    // BEVERAGES
    { id: 17, brand: 'Coca-Cola', name: 'Coke', price: 40, emoji: '🥤', color: '#c92f2f', category: 'Beverages', type: 'can' },
    { id: 18, brand: 'Pepsi', name: 'Drink', price: 40, emoji: '🥤', color: '#234d9c', category: 'Beverages', type: 'can' },
    { id: 19, brand: 'Sprite', name: 'Lemon Drink', price: 40, emoji: '🍋', color: '#52a65a', category: 'Beverages', type: 'bottle' },
    { id: 20, brand: 'Fanta', name: 'Orange Drink', price: 40, emoji: '🍊', color: '#ef8a28', category: 'Beverages', type: 'bottle' },
    { id: 21, brand: 'Real', name: 'Mixed Fruit Juice', price: 110, emoji: '🧃', color: '#d77c33', category: 'Beverages', type: 'carton' },
    { id: 22, brand: 'Bisleri', name: 'Mineral Water', price: 20, emoji: '💧', color: '#58a8d7', category: 'Beverages', type: 'bottle' },

    // PANTRY
    { id: 23, brand: 'Aashirvaad', name: 'Whole Wheat Atta', price: 260, emoji: '🌾', color: '#d9a75a', category: 'Pantry', type: 'bag' },
    { id: 24, brand: 'India Gate', name: 'Basmati Rice', price: 180, emoji: '🍚', color: '#e6dfc9', category: 'Pantry', type: 'bag' },
    { id: 25, brand: 'Fortune', name: 'Sunflower Oil', price: 155, emoji: '🫙', color: '#e6bd38', category: 'Pantry', type: 'bottle' },
    { id: 26, brand: 'Tata', name: 'Salt', price: 28, emoji: '🧂', color: '#d9e6f4', category: 'Pantry', type: 'bag' },
    { id: 27, brand: 'Tata Sampann', name: 'Toor Dal', price: 115, emoji: '🫘', color: '#d2a34b', category: 'Pantry', type: 'bag' },
    { id: 28, brand: 'Maggi', name: 'Masala Noodles', price: 14, emoji: '🍜', color: '#e8bf35', category: 'Pantry', type: 'packet' },
    { id: 29, brand: 'Kissan', name: 'Tomato Ketchup', price: 115, emoji: '🍅', color: '#cb3c31', category: 'Pantry', type: 'bottle' },
    { id: 30, brand: 'Nescafé', name: 'Classic Coffee', price: 180, emoji: '☕', color: '#873d2d', category: 'Pantry', type: 'jar' },

    // PERSONAL CARE
    { id: 31, brand: 'Dove', name: 'Beauty Soap', price: 60, emoji: '🧼', color: '#e7e2d8', category: 'Personal Care', type: 'box' },
    { id: 32, brand: 'Lux', name: 'Rose Soap', price: 38, emoji: '🧼', color: '#d75b91', category: 'Personal Care', type: 'box' },
    { id: 33, brand: 'Sunsilk', name: 'Shampoo', price: 115, emoji: '🧴', color: '#8d50aa', category: 'Personal Care', type: 'bottle' },
    { id: 34, brand: 'Colgate', name: 'Toothpaste', price: 65, emoji: '🪥', color: '#dc443b', category: 'Personal Care', type: 'tube' },

    // HOUSEHOLD
    { id: 35, brand: 'Surf Excel', name: 'Detergent', price: 125, emoji: '🧺', color: '#2e75b8', category: 'Household', type: 'bag' },
    { id: 44, brand: 'Softouch', name: 'Toilet Paper Roll', price: 35, emoji: '🧻', color: '#eee9dc', category: 'Household', type: 'roll' },
    { id: 36, brand: 'Vim', name: 'Dishwash Bar', price: 25, emoji: '🧽', color: '#56a05c', category: 'Household', type: 'box' },

    // FROZEN FOODS
    { id: 37, brand: 'McCain', name: 'French Fries', price: 145, emoji: '🍟', color: '#e9c43c', category: 'Frozen Foods', type: 'bag' },
    { id: 38, brand: 'Safal', name: 'Green Peas', price: 80, emoji: '🫛', color: '#43884f', category: 'Frozen Foods', type: 'bag' },
    { id: 39, brand: 'ITC Master Chef', name: 'Sweet Corn', price: 75, emoji: '🌽', color: '#e5bd38', category: 'Frozen Foods', type: 'bag' },

    // BAKERY
    { id: 40, brand: 'Britannia', name: 'Whole Wheat Bread', price: 55, emoji: '🍞', color: '#c38a45', category: 'Bakery', type: 'bag' },
    { id: 41, brand: 'Modern', name: 'Brown Bread', price: 48, emoji: '🍞', color: '#b9854a', category: 'Bakery', type: 'bag' },

    // CEREALS
    { id: 42, brand: "Kellogg's", name: 'Corn Flakes', price: 190, emoji: '🥣', color: '#d29a35', category: 'Cereals', type: 'box' },
    { id: 43, brand: 'Quaker', name: 'Rolled Oats', price: 175, emoji: '🌾', color: '#60a3a1', category: 'Cereals', type: 'box' }
];

// ==========================================
// PRODUCT SIZE VARIANTS
// ==========================================

const sizeVariantDefinitions = [
    { baseId: 1, variants: [{ size: '500 ml', price: 29 }, { size: '1 L', price: 56 }] },
    { baseId: 4, variants: [{ size: '200 ml', price: 15 }, { size: '500 ml', price: 25 }] },
    { baseId: 17, variants: [{ size: '250 ml', price: 20 }, { size: '500 ml', price: 40 }] },
    { baseId: 18, variants: [{ size: '250 ml', price: 20 }, { size: '500 ml', price: 40 }] },
    { baseId: 19, variants: [{ size: '250 ml', price: 20 }, { size: '500 ml', price: 40 }, { size: '1.25 L', price: 65 }] },
    { baseId: 20, variants: [{ size: '250 ml', price: 20 }, { size: '500 ml', price: 40 }, { size: '1.25 L', price: 65 }] },
    { baseId: 22, variants: [{ size: '500 ml', price: 10 }, { size: '1 L', price: 20 }, { size: '2 L', price: 30 }] },
    { baseId: 25, variants: [{ size: '500 ml', price: 85 }, { size: '1 L', price: 155 }] },
    { baseId: 33, variants: [{ size: '180 ml', price: 75 }, { size: '340 ml', price: 115 }] }
];

for (const definition of sizeVariantDefinitions) {
    const baseIndex = products.findIndex(
        product => product.id === definition.baseId
    );

    if (baseIndex === -1) continue;

    const baseProduct = products[baseIndex];
    products.splice(baseIndex, 1);

    const variants = definition.variants.map((variant, index) => ({
        ...baseProduct,
        id: baseProduct.id * 100 + index + 1,
        name: `${baseProduct.name} (${variant.size})`,
        price: variant.price,
        size: variant.size,
        baseProductName: baseProduct.name
    }));

    products.push(...variants);
}

// ==========================================
// 5. BRANDED PACKAGE TEXTURES
// ==========================================

const packageMaterials = new Map();
const priceMaterials = new Map();
const shelfPriceGeometry = new THREE.PlaneGeometry(0.44, 0.16);

function createPackageMaterial(product) {
    if (packageMaterials.has(product.id)) {
        return packageMaterials.get(product.id);
    }

    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 640;

    const ctx = canvas.getContext('2d');

    ctx.fillStyle = product.color;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const isCoke = product.brand === 'Coca-Cola';
    const isCoffee = product.brand === 'Nescafé';
    const isChips = product.type === 'packet';
    const isJuice = product.brand === 'Real' || product.brand === 'Fanta';
    const darkInk = isCoke || isCoffee || isChips;

    ctx.fillStyle = isCoke ? '#a91520' : isCoffee ? '#f5e5cf' : '#fffdf4';
    ctx.fillRect(18, 24, 476, 112);

    ctx.fillStyle = darkInk
        ? (isCoffee ? '#4b241d' : '#ffffff')
        : '#202820';

    ctx.textAlign = 'center';
    ctx.font = 'bold 43px Arial';
    ctx.fillText(product.brand, 256, 91, 450);

    ctx.fillStyle = isJuice
        ? '#fff3d7'
        : isCoke
            ? '#f7d9d9'
            : '#ffffff';

    ctx.beginPath();
    ctx.roundRect(38, 188, 436, 270, 28);
    ctx.fill();

    ctx.textAlign = 'center';
    ctx.font = 'bold 112px Arial';
    ctx.fillText(product.emoji || '🛒', 256, 330);

    ctx.fillStyle = '#183b2b';
    ctx.fillRect(42, 474, 428, 4);

    const words = product.name.split(' ');
    let line = '';
    let y = 405;

    ctx.fillStyle = '#183b2b';
    ctx.font = 'bold 39px Arial';

    for (const word of words) {
        const next = line ? `${line} ${word}` : word;

        if (ctx.measureText(next).width > 428) {
            if (line) {
                ctx.fillText(line, 256, y, 438);
            }

            line = word;
            y += 52;
        } else {
            line = next;
        }
    }

    if (line) {
        ctx.fillText(line, 256, y, 438);
    }

    ctx.fillStyle = '#ffffffed';
    ctx.fillRect(42, 500, 428, 70);

    ctx.fillStyle = '#183b2b';
    ctx.textAlign = 'left';
    ctx.font = 'bold 24px Arial';
    ctx.fillText(product.category.toUpperCase(), 62, 529);

    ctx.font = '20px Arial';
    ctx.fillText(product.size || 'FRESHMART SELECT', 62, 555);

    ctx.fillStyle = '#26332b';

    for (let index = 0; index < 18; index++) {
        const barWidth = index % 3 === 0 ? 5 : 2;

        ctx.fillRect(
            365 + index * 5,
            588,
            barWidth,
            index % 2 === 0 ? 28 : 20
        );
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;

    const material = new THREE.MeshPhysicalMaterial({
        map: texture,
        roughness: product.type === 'bag' || product.type === 'packet'
            ? 0.78
            : 0.42,
        clearcoat: product.type === 'packet' ? 0.22 : 0.08,
        clearcoatRoughness: 0.55
    });

    packageMaterials.set(product.id, material);

    return material;
}


function createPriceMaterial(product) {
    if (priceMaterials.has(product.id)) {
        return priceMaterials.get(product.id);
    }

    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 48;

    const context = canvas.getContext('2d');

    context.fillStyle = '#fffdf4';
    context.fillRect(0, 0, canvas.width, canvas.height);

    context.strokeStyle = '#b7c3b7';
    context.lineWidth = 3;
    context.strokeRect(2, 2, 124, 44);

    context.fillStyle = '#183b2b';
    context.font = 'bold 25px Arial';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(`₹${product.price}`, 64, 24, 116);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;

    const material = new THREE.MeshBasicMaterial({
        map: texture,
        side: THREE.DoubleSide
    });

    priceMaterials.set(product.id, material);

    return material;
}


// ==========================================
// 6. PRODUCT MODELS
// ==========================================

const selectableMeshes = [];

function createProduct(product, x, y, z, rotation = 0) {
    const group = new THREE.Group();

    group.position.set(x, y, z);
    group.rotation.y = rotation;

    scene.add(group);

    const packageMat = createPackageMaterial(product);

    const capMat = makeMaterial(
        product.type === 'bottle' &&
        product.category === 'Personal Care'
            ? '#353535'
            : '#f3f0e6',
        0.32
    );

    let body;

    // ALUMINIUM CAN
    if (product.type === 'can') {

    const canMaterial = packageMat;

    const silverMaterial = new THREE.MeshStandardMaterial({
        color: '#c5c9cc',
        metalness: 0.85,
        roughness: 0.23
    });

    // Smaller standard 330 ml can
    const canBody = new THREE.Mesh(
        new THREE.CylinderGeometry(0.135, 0.135, 0.52, 40),
        canMaterial
    );

    canBody.position.y = 0.26;
    canBody.castShadow = true;
    canBody.receiveShadow = true;
    group.add(canBody);

    // Silver top rim
    addCylinder(
        0.14, 0.14, 0.025,
        silverMaterial,
        0, 0.522, 0, group
    );

    // Silver bottom rim
    addCylinder(
        0.135, 0.135, 0.02,
        silverMaterial,
        0, 0.01, 0, group
    );

    // Can top
    addCylinder(
        0.12, 0.12, 0.01,
        silverMaterial,
        0, 0.54, 0, group
    );

    // Pull tab
    const tab = new THREE.Mesh(
        new THREE.TorusGeometry(0.026, 0.007, 8, 20),
        new THREE.MeshStandardMaterial({
            color: '#777d80',
            metalness: 0.9,
            roughness: 0.2
        })
    );

    tab.rotation.x = Math.PI / 2;
    tab.position.set(0, 0.548, 0);
    group.add(tab);
}


    // TOILET PAPER ROLL
    else if (product.type === 'roll') {
        const paperMat = makeMaterial('#f3f0e8', 0.92);
        const coreMat = makeMaterial('#b58b61', 0.9);

        const roll = new THREE.Mesh(
            new THREE.CylinderGeometry(
                0.205, 0.205, 0.34, 32, 1, true
            ),
            paperMat
        );

        roll.rotation.z = Math.PI / 2;
        roll.castShadow = true;
        group.add(roll);

        const core = new THREE.Mesh(
            new THREE.CylinderGeometry(
                0.075, 0.075, 0.355, 24, 1, true
            ),
            coreMat
        );

        core.rotation.z = Math.PI / 2;
        group.add(core);

        const endMat = makeMaterial('#e8e3d8', 0.95);

        for (const side of [-0.174, 0.174]) {
            const end = new THREE.Mesh(
                new THREE.RingGeometry(0.078, 0.205, 32),
                endMat
            );

            end.position.x = side;
            end.rotation.y = Math.PI / 2;
            group.add(end);
        }
    }


// ==========================================
// REALISTIC CANS, BOTTLES AND GLASS JARS
// ==========================================

// ALUMINIUM CANS
else if (product.type === 'can') {

    // Branded can texture
    const canMaterial = packageMat;

    const silverMaterial = new THREE.MeshStandardMaterial({
        color: '#c5c9cc',
        metalness: 0.85,
        roughness: 0.23
    });

    // Main can body
    body = new THREE.Mesh(
        new THREE.CylinderGeometry(0.19, 0.19, 0.72, 48),
        canMaterial
    );

    body.position.y = 0.36;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    // Top silver rim
    addCylinder(
        0.195, 0.195, 0.035,
        silverMaterial,
        0, 0.725, 0, group
    );

    // Bottom silver rim
    addCylinder(
        0.19, 0.19, 0.025,
        silverMaterial,
        0, 0.025, 0, group
    );

    // Can top
    addCylinder(
        0.17, 0.17, 0.012,
        silverMaterial,
        0, 0.747, 0, group
    );

    // Pull tab
    const tab = new THREE.Mesh(
        new THREE.TorusGeometry(0.035, 0.009, 8, 24),
        new THREE.MeshStandardMaterial({
            color: '#777d80',
            metalness: 0.9,
            roughness: 0.2
        })
    );

    tab.rotation.x = Math.PI / 2;
    tab.position.set(0, 0.757, 0);
    group.add(tab);
}


// BOTTLES AND JARS
else if (product.type === 'bottle' || product.type === 'jar') {

    const isJar = product.type === 'jar';

    const bottleText = `
        ${product.name || ''}
        ${product.brand || ''}
        ${product.description || ''}
        ${product.category || ''}
    `.toLowerCase();

    // Identify personal-care products.
    const isPersonalCare =
        /shampoo|conditioner|body wash|face wash|lotion|hand wash|sanitizer/.test(bottleText);

    // ======================================
    // LIQUID COLOUR DETECTION
    // ======================================

    function getLiquidStyle() {

        if (/water|mineral|aqua|drinking water/.test(bottleText)) {
            return { color: '#83d9f5', opacity: 0.88 };
        }

        if (/orange|juice|mango|tropicana|fruit drink/.test(bottleText)) {
            return { color: '#f58b22', opacity: 0.96 };
        }

        if (/oil|sunflower|cooking oil|groundnut|olive oil/.test(bottleText)) {
            return { color: '#e8bd36', opacity: 0.96 };
        }

        if (/milk|dairy/.test(bottleText)) {
            return { color: '#f4f1df', opacity: 0.97 };
        }

        if (/cola|coke|pepsi/.test(bottleText)) {
            return { color: '#542719', opacity: 0.97 };
        }

        if (/coffee/.test(bottleText)) {
            return { color: '#542719', opacity: 0.97 };
        }

        if (/soda|lemon|lime/.test(bottleText)) {
            return { color: '#d9e88a', opacity: 0.90 };
        }

        return {
            color: product.color || '#b7dce8',
            opacity: 0.92
        };
    }


    // ======================================
    // BOTTLE SHAPE
    // ======================================

    const r = isJar ? 0.18 : 0.14;

    const points = isJar
        ? [
            [r * 0.82, -0.34],
            [r, -0.30],
            [r, 0.16],
            [r * 0.92, 0.21],
            [r * 0.70, 0.25],
            [r * 0.70, 0.34]
        ]
        : [
            [r * 0.72, -0.36],
            [r, -0.32],
            [r, 0.04],
            [r * 0.94, 0.13],
            [r * 0.72, 0.19],
            [r * 0.43, 0.27],
            [r * 0.40, 0.36]
        ];

    const bottleGeometry = new THREE.LatheGeometry(
        points.map(([radius, height]) =>
            new THREE.Vector2(radius, height)
        ),
        48
    );


    // ======================================
    // OPAQUE SHAMPOO / PERSONAL CARE BOTTLES
    // ======================================

    if (isPersonalCare) {

        const opaqueMaterial = new THREE.MeshStandardMaterial({
            color: product.color || '#d6b66e',
            roughness: 0.34,
            metalness: 0.02
        });

        body = new THREE.Mesh(
            bottleGeometry,
            opaqueMaterial
        );

        body.castShadow = true;
        body.receiveShadow = true;

        group.add(body);

        // Curved individual front label.
        const label = new THREE.Mesh(
            new THREE.CylinderGeometry(
                0.144,
                0.144,
                0.22,
                40,
                1,
                true,
                -0.85,
                1.7
            ),
            packageMat
        );

        label.position.y = -0.025;
        label.renderOrder = 2;
        group.add(label);
    }


    // ======================================
    // TRANSPARENT GLASS / PLASTIC BOTTLES
    // ======================================

    else if (!isJar) {

        const glassMaterial = new THREE.MeshPhysicalMaterial({
            color: '#e8f8ff',
            transparent: true,
            opacity: 0.24,
            roughness: 0.10,
            metalness: 0,
            transmission: 0.82,
            thickness: 0.25,
            side: THREE.DoubleSide,
            depthWrite: false
        });

        body = new THREE.Mesh(
            bottleGeometry,
            glassMaterial
        );

        body.castShadow = true;
        body.receiveShadow = true;
        body.renderOrder = 2;

        group.add(body);


        // ==================================
        // COLOURED LIQUID INSIDE THE BOTTLE
        // ==================================

        const liquidStyle = getLiquidStyle();

        const liquidMaterial = new THREE.MeshPhysicalMaterial({
            color: liquidStyle.color,
            roughness: 0.16,
            metalness: 0,
            transparent: true,
            opacity: liquidStyle.opacity,
            clearcoat: 0.7,
            clearcoatRoughness: 0.12,
            side: THREE.DoubleSide
        });

        // Liquid shape follows the lower bottle body.
        // The top creates a visible liquid level.
        const liquidPoints = [
            new THREE.Vector2(0, -0.30),
            new THREE.Vector2(0.105, -0.30),
            new THREE.Vector2(0.116, -0.27),
            new THREE.Vector2(0.116, 0.035),
            new THREE.Vector2(0.105, 0.095),
            new THREE.Vector2(0.078, 0.145),
            new THREE.Vector2(0, 0.145)
        ];

        const liquid = new THREE.Mesh(
            new THREE.LatheGeometry(liquidPoints, 48),
            liquidMaterial
        );

        liquid.renderOrder = 1;
        liquid.castShadow = false;
        liquid.receiveShadow = false;

        group.add(liquid);


        // Curved front label, leaving the liquid visible.
        const frontLabel = new THREE.Mesh(
            new THREE.CylinderGeometry(
                0.143,
                0.143,
                0.17,
                40,
                1,
                true,
                -0.75,
                1.5
            ),
            packageMat
        );

        frontLabel.position.y = -0.045;
        frontLabel.renderOrder = 3;
        group.add(frontLabel);
    }


    // ======================================
    // COFFEE / GLASS JAR
    // ======================================

    else {

        const jarMaterial = new THREE.MeshPhysicalMaterial({
            color: '#d9c5a7',
            roughness: 0.22,
            metalness: 0,
            transmission: 0.12,
            thickness: 0.2
        });

        body = new THREE.Mesh(
            bottleGeometry,
            jarMaterial
        );

        body.castShadow = true;
        body.receiveShadow = true;

        group.add(body);

        // Curved jar label.
        const jarLabel = new THREE.Mesh(
            new THREE.CylinderGeometry(
                0.184,
                0.184,
                0.27,
                40,
                1,
                true,
                -Math.PI,
                Math.PI * 2
            ),
            packageMat
        );

        jarLabel.position.y = -0.035;
        group.add(jarLabel);
    }


    // ======================================
    // CAPS AND LIDS
    // ======================================

    const capRadius = isJar ? 0.145 : 0.065;

    addCylinder(
        capRadius,
        capRadius,
        isJar ? 0.07 : 0.095,
        capMat,
        0,
        isJar ? 0.375 : 0.405,
        0,
        group
    );

    // Bottle neck ring.
    if (!isJar) {

        addCylinder(
            0.06,
            0.06,
            0.035,
            makeMaterial('#dce9e8', 0.25),
            0,
            0.335,
            0,
            group
        );
    }
}


    // TUB
    else if (product.type === 'tub') {
        addCylinder(
            0.19, 0.155, 0.34,
            packageMat, 0, -0.015, 0, group
        );

        addCylinder(
            0.205, 0.205, 0.045,
            capMat, 0, 0.18, 0, group
        );
    }

    // TOOTHPASTE TUBE
    else if (product.type === 'tube') {
        body = new THREE.Mesh(
            new RoundedBoxGeometry(
                0.23, 0.46, 0.15, 4, 0.035
            ),
            packageMat
        );

        body.castShadow = true;
        body.receiveShadow = true;
        group.add(body);

        addCylinder(
            0.043, 0.043, 0.075,
            capMat, 0, -0.255, 0, group
        );
    }

    // MILK / JUICE CARTON
    else if (product.type === 'carton') {
        body = new THREE.Group();
        group.add(body);

        const cartonBody = new THREE.Mesh(
            new RoundedBoxGeometry(
                0.34, 0.47, 0.25, 3, 0.018
            ),
            packageMat
        );

        cartonBody.position.y = -0.035;
        cartonBody.castShadow = true;
        cartonBody.receiveShadow = true;
        body.add(cartonBody);

        const roof = new THREE.Mesh(
            new THREE.ConeGeometry(0.205, 0.13, 4),
            packageMat
        );

        roof.rotation.y = Math.PI / 4;
        roof.position.y = 0.265;
        roof.scale.set(1, 0.65, 0.75);
        roof.castShadow = true;
        body.add(roof);

        addCylinder(
            0.035, 0.035, 0.045,
            capMat, 0.065, 0.32, 0, body
        );
    }

    // BOX, BAG AND PACKET
    else {
        const isBag = product.type === 'bag';
        const isPacket = product.type === 'packet';

        const width = isBag ? 0.38 : 0.34;
        const height = isBag ? 0.47 : isPacket ? 0.44 : 0.46;
        const depth = isBag ? 0.28 : isPacket ? 0.17 : 0.25;

        body = new THREE.Mesh(
            new RoundedBoxGeometry(
                width, height, depth, 4, 0.025
            ),
            packageMat
        );

        body.castShadow = true;
        body.receiveShadow = true;
        group.add(body);

        if (isBag || isPacket) {
            const seamMat = makeMaterial(product.color, 0.72);

            addBox(
                width * 0.92,
                0.018,
                depth * 0.96,
                seamMat,
                0,
                height * 0.48,
                0,
                group
            );

            addBox(
                width * 0.92,
                0.018,
                depth * 0.96,
                seamMat,
                0,
                -height * 0.48,
                0,
                group
            );
        }
    }

    group.traverse(object => {
        if (object.isMesh) {
            object.userData.product = product;
            selectableMeshes.push(object);
        }
    });

    group.userData.product = product;

    return group;
}


// ==========================================
// 7. GENERAL AISLES — BRAND GROUPING
// ==========================================

const PRODUCT_WIDTH = {
    bottle: 0.30,
    jar: 0.36,
    tub: 0.42,
    tube: 0.27,
    carton: 0.38,
    can: 0.34,
    roll: 0.42,
    bag: 0.40,
    packet: 0.36,
    box: 0.38
};

function getProductWidth(product) {
    return PRODUCT_WIDTH[product.type] || 0.38;
}


// Group products by brand.
function groupProductsByBrand(productList) {
    const brandMap = new Map();

    for (const product of productList) {
        const key = String(product.brand || 'Other')
            .trim()
            .toLocaleLowerCase();

        if (!brandMap.has(key)) {
            brandMap.set(key, {
                key,
                brand: String(product.brand || 'Other').trim(),
                items: []
            });
        }

        brandMap.get(key).items.push(product);
    }

    return [...brandMap.values()]
        .map(group => ({
            ...group,
            items: [...group.items].sort(
                (a, b) => a.name.localeCompare(b.name)
            )
        }))
        .sort((a, b) => a.key.localeCompare(b.key));
}


// Allocate shelf positions to brands.
function buildBrandRow(brandGroups, capacity, rowIndex) {
    if (!brandGroups.length || capacity <= 0) {
        return [];
    }

    let activeGroups;

    if (brandGroups.length <= capacity) {
        activeGroups = [...brandGroups];
    } else {
        const start = (rowIndex * capacity) % brandGroups.length;

        activeGroups = [];

        for (let i = 0; i < capacity; i++) {
            activeGroups.push(
                brandGroups[(start + i) % brandGroups.length]
            );
        }
    }

    const allocations = activeGroups.map(group => ({
        group,
        slots: 1,
        remainder: 0
    }));

    let remaining = capacity - allocations.length;

    const totalWeight = activeGroups.reduce(
        (sum, group) => sum + group.items.length,
        0
    );

    if (remaining > 0 && totalWeight > 0) {
        let used = 0;

        for (const allocation of allocations) {
            const exact =
                remaining *
                allocation.group.items.length /
                totalWeight;

            const extra = Math.floor(exact);

            allocation.slots += extra;
            allocation.remainder = exact - extra;
            used += extra;
        }

        let left = remaining - used;

        const remainderOrder = [...allocations].sort(
            (a, b) => b.remainder - a.remainder
        );

        let index = 0;

        while (left > 0 && remainderOrder.length > 0) {
            remainderOrder[index % remainderOrder.length].slots++;
            index++;
            left--;
        }
    }

    const rowProducts = [];

    for (const allocation of allocations) {
        for (let i = 0; i < allocation.slots; i++) {
            const items = allocation.group.items;

            rowProducts.push(items[i % items.length]);
        }
    }

    return rowProducts.slice(0, capacity);
}


// Position products accurately on shelf surfaces.
function placeProductOnShelf(product, x, shelfLevel, z, rotation = 0) {
    const group = createProduct(product, x, 0, z, rotation);

    group.updateMatrixWorld(true);

    const bounds = new THREE.Box3().setFromObject(group);

    if (Number.isFinite(bounds.min.y)) {
        group.position.y += shelfLevel + 0.065 - bounds.min.y;
        group.updateMatrixWorld(true);
    } else {
        group.position.y = shelfLevel + 0.35;
    }

    return group;
}


// Create one complete shelf unit.
function createShelfUnit(x, z, category, productList, unitIndex = 0) {
    const width = 4.4;
    const depth = 1.3;
    const levels = [0.65, 1.55, 2.45];

    const columns = 7;
    const rows = 2;

    // Shelf backing.
    addBox(
        width, 2.9, 0.08,
        mat.wood,
        x, 1.85, z - depth / 2
    );

    // Top panel.
    addBox(
        width, 0.1, 2.8,
        mat.metal,
        x, 3.28, z
    );

    // Shelf levels.
    for (const level of levels) {
        addBox(
            width, 0.12, depth,
            mat.shelf,
            x, level, z
        );

        addBox(
            width, 0.11, 0.075,
            mat.green,
            x, level + 0.09, z + depth / 2
        );

        addBox(
            width, 0.035, 0.035,
            mat.white,
            x, level + 0.15, z + depth / 2
        );
    }

    // Uprights.
    for (const dx of [-2.1, 2.1]) {
        addBox(
            0.1, 3, 0.12,
            mat.metal,
            x + dx, 1.8, z
        );

        addBox(
            0.12, 0.09, 1.45,
            mat.metal,
            x + dx, 0.16, z
        );
    }

    makeSign(category, x, 3.75, z + 0.75, 3.8);

    if (!Array.isArray(productList) || productList.length === 0) {
        return;
    }

    const brandGroups = groupProductsByBrand(productList);

    const usableWidth = width - 0.36;
    const columnSpacing = usableWidth / (columns - 1);

    let rowIndex = 0;

    for (let levelIndex = 0; levelIndex < levels.length; levelIndex++) {
        const level = levels[levelIndex];

        for (let row = 0; row < rows; row++) {
            const rowProducts = buildBrandRow(
                brandGroups,
                columns,
                rowIndex
            );

            rowIndex++;

            for (let column = 0; column < columns; column++) {
                const product = rowProducts[column];

                if (!product) continue;

                const px =
                    x - usableWidth / 2 +
                    column * columnSpacing;

                const pz = z + (row === 0 ? 0.34 : -0.30);
                const rotation = row === 0 ? 0 : Math.PI;

                placeProductOnShelf(
                    product,
                    px,
                    level,
                    pz,
                    rotation
                );

                const tag = new THREE.Mesh(
                    shelfPriceGeometry,
                    createPriceMaterial(product)
                );

                tag.position.set(
                    px,
                    level + 0.105,
                    row === 0
                        ? z + depth / 2 + 0.045
                        : z - depth / 2 - 0.045
                );

                if (row === 1) {
                    tag.rotation.y = Math.PI;
                }

                scene.add(tag);
            }
        }
    }
}


// ==========================================
// CREATE ALL SHELVES
// ==========================================

const byCategory = category =>
    products.filter(product => product.category === category);

createShelfUnit(-3.4, -8, 'Snacks', byCategory('Snacks'));
createShelfUnit(2.7, -8, 'Beverages', byCategory('Beverages'));

// Divide pantry products between two shelves.
const pantryProducts = byCategory('Pantry');
const pantrySplit = Math.ceil(pantryProducts.length / 2);

createShelfUnit(
    -3.4,
    -2,
    'Pantry',
    pantryProducts.slice(0, pantrySplit),
    0
);

createShelfUnit(
    2.7,
    -2,
    'Pantry',
    pantryProducts.slice(pantrySplit),
    1
);

createShelfUnit(
    -3.4,
    4,
    'Personal Care',
    byCategory('Personal Care')
);

createShelfUnit(
    2.7,
    4,
    'Household',
    byCategory('Household')
);

createShelfUnit(
    -3.4,
    -11.3,
    'Bakery',
    byCategory('Bakery')
);

createShelfUnit(
    2.7,
    -11.3,
    'Cereals',
    byCategory('Cereals')
);

// ==========================================
// 8. TWO REFRIGERATED CABINETS
// ==========================================

function createColdCabinet(centerZ, length, title, productList, freezer = false) {
    const x = 9.55;
    const width = 2.35;
    const frontX = 8.35;
    const backX = 10.75;

    const cabinetMat = makeMaterial('#dce5e2', 0.38, 0.42);
    const innerMat = makeMaterial(
        freezer ? '#dcebf0' : '#e9f5ef',
        0.45,
        0.12
    );

    const glassMat = new THREE.MeshStandardMaterial({
        color: freezer ? '#b9dce9' : '#c7e6df',
        transparent: true,
        opacity: 0.19,
        roughness: 0.12,
        metalness: 0.1,
        depthWrite: false
    });

    // Cabinet floor and rear panel.
    addBox(width, 0.18, length, cabinetMat, x, 0.18, centerZ);
    addBox(0.14, 2.9, length, innerMat, backX, 1.62, centerZ);

    // Side panels and top.
    addBox(2.5, 2.9, 0.14, cabinetMat, x, 1.62, centerZ - length / 2);
    addBox(2.5, 2.9, 0.14, cabinetMat, x, 1.62, centerZ + length / 2);
    addBox(width, 0.16, length, cabinetMat, x, 3.05, centerZ);

    // Interior illumination.
    const light = new THREE.PointLight(
        freezer ? '#c6efff' : '#e3fff1',
        2.1,
        length + 3
    );

    light.position.set(frontX + 0.35, 2.75, centerZ);
    scene.add(light);

    const shelfLevels = [0.65, 1.48, 2.31];

    for (const level of shelfLevels) {
        addBox(
            2.12, 0.09, length - 0.38,
            mat.shelf, x, level, centerZ
        );

        addBox(
            0.08, 0.10, length - 0.42,
            mat.metal, frontX + 0.22, level + 0.04, centerZ
        );
    }

    // Transparent glass front.
    const glass = addBox(
        0.045, 2.72, length - 0.32,
        glassMat, frontX, 1.65, centerZ
    );

    glass.material.side = THREE.DoubleSide;

    // Vertical frame sections.
    for (const zOffset of [
        -length / 2 + 0.12,
        0,
        length / 2 - 0.12
    ]) {
        addBox(
            0.08, 2.8, 0.07,
            mat.metal,
            frontX - 0.035,
            1.62,
            centerZ + zOffset
        );
    }

    // Door handles.
    addBox(
        0.08, 0.7, 0.055,
        mat.metal, frontX - 0.08, 1.7, centerZ - 0.10
    );

    addBox(
        0.08, 0.7, 0.055,
        mat.metal, frontX - 0.08, 1.7, centerZ + 0.10
    );

    makeSign(
        title,
        x,
        3.42,
        centerZ,
        Math.min(length - 0.6, 5)
    );

    if (!Array.isArray(productList) || productList.length === 0) {
        return;
    }

    // Group refrigerated products by brand.
    const brandMap = new Map();

    for (const product of productList) {
        const brand = String(product.brand || 'Other')
            .trim()
            .toLocaleLowerCase();

        if (!brandMap.has(brand)) {
            brandMap.set(brand, []);
        }

        brandMap.get(brand).push(product);
    }

    const brandGroups = [...brandMap.entries()]
        .sort((a, b) => a[0].localeCompare(b[0]))
        .map(([brand, items]) => ({
            brand,
            items: items.sort((a, b) =>
                a.name.localeCompare(b.name)
            )
        }));

    const spacing = 0.68;

    const capacity = Math.max(
        1,
        Math.floor((length - 0.65) / spacing)
    );

    const totalPositions = capacity * shelfLevels.length;
    const orderedProducts = [];

    // Keep products from each brand together.
    for (const group of brandGroups) {
        const allocation = Math.max(
            group.items.length,
            Math.round(
                totalPositions *
                group.items.length /
                productList.length
            )
        );

        for (let i = 0; i < allocation; i++) {
            orderedProducts.push(
                group.items[i % group.items.length]
            );
        }
    }

    // Fill remaining spaces.
    let fillIndex = 0;

    while (
        orderedProducts.length < totalPositions &&
        brandGroups.length > 0
    ) {
        const group = brandGroups[
            fillIndex % brandGroups.length
        ];

        orderedProducts.push(
            group.items[
                Math.floor(fillIndex / brandGroups.length) %
                group.items.length
            ]
        );

        fillIndex++;
    }

    const finalProducts = orderedProducts.slice(
        0,
        totalPositions
    );

    for (
        let levelIndex = 0;
        levelIndex < shelfLevels.length;
        levelIndex++
    ) {
        const level = shelfLevels[levelIndex];

        for (let slot = 0; slot < capacity; slot++) {
            const productIndex = levelIndex * capacity + slot;
            const product = finalProducts[productIndex];

            if (!product) continue;

            const pz =
                centerZ -
                ((capacity - 1) * spacing) / 2 +
                slot * spacing;

            const group = createProduct(
                product,
                9.12,
                0,
                pz,
                -Math.PI / 2
            );

            group.updateMatrixWorld(true);

            const bounds = new THREE.Box3().setFromObject(group);

            group.position.y += level + 0.07 - bounds.min.y;
        }
    }
}


// Create both original refrigerators.
createColdCabinet(
    -3.8,
    13.2,
    'Fresh Dairy',
    byCategory('Chilled Dairy'),
    false
);

createColdCabinet(
    6.4,
    6.2,
    'Frozen Foods & Ice Cream',
    byCategory('Frozen Foods'),
    true
);


// ==========================================
// 9. FRUIT AND VEGETABLE DISPLAY
// ==========================================

const produce = [
    { name: 'Apples', emoji: '🍎', color: '#c93636', price: 120 },
    { name: 'Oranges', emoji: '🍊', color: '#ed8d2e', price: 80 },
    { name: 'Lemons', emoji: '🍋', color: '#e8c747', price: 60 },
    { name: 'Avocados', emoji: '🥑', color: '#43884f', price: 160 },
    { name: 'Tomatoes', emoji: '🍅', color: '#d43a32', price: 40 },
    { name: 'Potatoes', emoji: '🥔', color: '#bd9666', price: 35 }
];

function makeProduceCrate(x, z, item, index) {
    // Wooden produce crate.
    addBox(1.6, 0.45, 1.5, mat.wood, x, 0.3, z);

    const fruitMaterial = makeMaterial(item.color, 0.4);

    const itemProduct = {
        id: 10000 + index,
        brand: 'FreshMart Produce',
        name: item.name,
        price: item.price,
        emoji: item.emoji,
        description: 'Fresh produce · price shown per kg',
        category: 'Fruits & Vegetables'
    };

    for (let i = 0; i < 9; i++) {
        const fx = x - 0.5 + (i % 3) * 0.5;
        const fz = z - 0.45 + Math.floor(i / 3) * 0.45;

        const fruit = new THREE.Mesh(
            new THREE.SphereGeometry(0.19, 16, 12),
            fruitMaterial
        );

        fruit.position.set(
            fx,
            0.65 + (i % 2) * 0.04,
            fz
        );

        fruit.castShadow = true;
        fruit.receiveShadow = true;
        fruit.userData.product = itemProduct;

        scene.add(fruit);
        selectableMeshes.push(fruit);

        // Small stems on apples and oranges.
        if (item.name === 'Apples' || item.name === 'Oranges') {
            const stem = new THREE.Mesh(
                new THREE.CylinderGeometry(
                    0.012, 0.018, 0.075, 7
                ),
                makeMaterial('#725333', 0.9)
            );

            stem.position.set(fx, fruit.position.y + 0.19, fz);
            scene.add(stem);
        }

        // Leaves on avocados.
        if (item.name === 'Avocados') {
            const leaf = new THREE.Mesh(
                new THREE.SphereGeometry(0.055, 8, 6),
                makeMaterial('#285c34', 0.8)
            );

            leaf.scale.set(1.8, 0.35, 0.65);
            leaf.position.set(fx + 0.04, fruit.position.y + 0.17, fz);
            scene.add(leaf);
        }
    }
}

produce.forEach((item, index) => {
    makeProduceCrate(
        -8 + (index % 3) * 2,
        7 + Math.floor(index / 3) * 2,
        item,
        index
    );
});

makeSign(
    'Fresh Fruits & Vegetables',
    -6,
    2.1,
    6.2,
    4.5
);


// ==========================================
// 10. CHECKOUT COUNTERS AND SHOPPING CART
// ==========================================

function makeCheckout(x) {
    addBox(3.2, 1.05, 1.3, mat.green, x, 0.53, 10.5);
    addBox(3.28, 0.1, 1.38, mat.metal, x, 1.1, 10.5);

    addBox(1.5, 0.025, 1.14, mat.black, x - 0.68, 1.17, 10.5);
    addBox(0.55, 0.06, 0.4, mat.black, x - 0.62, 1.22, 10.25);
    addBox(0.58, 0.05, 0.4, mat.white, x + 0.72, 1.22, 10.25);

    addBox(0.38, 0.34, 0.22, mat.black, x + 1.05, 1.37, 10.32);
    addBox(0.04, 0.025, 0.16, mat.green, x + 1.05, 1.39, 10.2);
    addBox(0.09, 0.38, 0.08, mat.metal, x - 1.42, 1.36, 10.17);

    const checkoutSign = makeSign(
        `Checkout ${x < 0 ? '01' : '02'}`,
        x,
        2.05,
        9.83,
        1.65
    );

    checkoutSign.scale.y = 0.58;
}

makeCheckout(-7);
makeCheckout(7);


function addShoppingCart(x, z) {
    const cartModel = new THREE.Group();

    cartModel.position.set(x, 0, z);
    scene.add(cartModel);

    const wireMaterial = makeMaterial('#aebbb6', 0.28, 0.82);

    const basket = new THREE.Mesh(
        new THREE.BoxGeometry(0.82, 0.58, 1.05, 4, 3, 5),
        new THREE.MeshStandardMaterial({
            color: '#c4d0cb',
            roughness: 0.34,
            metalness: 0.72,
            wireframe: true
        })
    );

    basket.position.set(0, 0.88, -0.18);
    basket.castShadow = true;
    cartModel.add(basket);

    addBox(0.055, 0.68, 0.055, wireMaterial, -0.34, 0.58, -0.62, cartModel);
    addBox(0.055, 0.68, 0.055, wireMaterial, 0.34, 0.58, -0.62, cartModel);
    addBox(0.78, 0.055, 0.055, wireMaterial, 0, 1.2, -0.62, cartModel);
    addBox(0.72, 0.06, 0.06, mat.black, 0, 1.19, 0.56, cartModel);
    addBox(0.72, 0.06, 0.06, wireMaterial, 0, 0.39, -0.63, cartModel);

    for (const wheelX of [-0.31, 0.31]) {
        for (const wheelZ of [-0.52, 0.42]) {
            const wheel = new THREE.Mesh(
                new THREE.CylinderGeometry(0.09, 0.09, 0.07, 16),
                mat.black
            );

            wheel.rotation.z = Math.PI / 2;
            wheel.position.set(wheelX, 0.12, wheelZ);

            cartModel.add(wheel);
        }
    }
}

addShoppingCart(-10, 10.5);


// ==========================================
// 11. OVERVIEW AND WALKING CONTROLS
// ==========================================

const orbit = new OrbitControls(camera, renderer.domElement);

orbit.target.set(0, 1, 0);
orbit.enableDamping = true;
orbit.maxPolarAngle = Math.PI / 2.05;
orbit.minDistance = 5;
orbit.maxDistance = 35;

const walk = new PointerLockControls(camera, renderer.domElement);

let walking = false;
let resumeWalkingAfterPanel = false;

const overviewButton = document.getElementById('overviewButton');
const walkButton = document.getElementById('walkButton');
const hint = document.getElementById('hint');
const toast = document.getElementById('toast');
const crosshair = document.getElementById('crosshair');

const productPanel = document.getElementById('productPanel');
const productName = document.getElementById('productName');
const productEmoji = document.getElementById('productEmoji');
const productDescription = document.getElementById('productDescription');
const productPrice = document.getElementById('productPrice');
const addToCartButton = document.getElementById('addToCartButton');
const closeProduct = document.getElementById('closeProduct');

const cartPanel = document.getElementById('cartPanel');
const cartButton = document.getElementById('cartButton');
const closeCart = document.getElementById('closeCart');
const cartItems = document.getElementById('cartItems');
const cartCount = document.getElementById('cartCount');
const cartTotal = document.getElementById('cartTotal');
const checkoutButton = document.getElementById('checkoutButton');
const clearCartButton = document.getElementById('clearCartButton');

const checkoutModal = document.getElementById('checkoutModal');
const checkoutAmount = document.getElementById('checkoutAmount');
const qrCanvas = document.getElementById('qrCanvas');
const paymentDoneButton = document.getElementById('paymentDoneButton');
const cancelPaymentButton = document.getElementById('cancelPaymentButton');

const requiredElements = {
    overviewButton,
    walkButton,
    hint,
    toast,
    crosshair,
    productPanel,
    productName,
    productEmoji,
    productDescription,
    productPrice,
    addToCartButton,
    closeProduct,
    cartPanel,
    cartButton,
    closeCart,
    cartItems,
    cartCount,
    cartTotal,
    checkoutButton,
    clearCartButton,
    checkoutModal,
    checkoutAmount,
    qrCanvas,
    paymentDoneButton,
    cancelPaymentButton
};

for (const [name, element] of Object.entries(requiredElements)) {
    if (!element) {
        throw new Error(
            `FreshMart: required HTML element "${name}" was not found.`
        );
    }
}

let toastTimer;

function showToast(message) {
    toast.textContent = message;
    toast.classList.add('visible');

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {
        if (
            productPanel.classList.contains('hidden') &&
            cartPanel.classList.contains('hidden')
        ) {
            toast.textContent =
                'Explore FreshMart and discover your favourites.';
        }

        toast.classList.remove('visible');
    }, 2800);
}


const keys = {};

function clearMovementKeys() {
    for (const code of Object.keys(keys)) {
        keys[code] = false;
    }
}

function pauseWalkForPanel() {
    if (walking || document.pointerLockElement === renderer.domElement) {
        resumeWalkingAfterPanel = true;
        walk.unlock();
    }

    clearMovementKeys();
}

function resumeWalkAfterPanel() {
    if (
        !productPanel.classList.contains('hidden') ||
        !cartPanel.classList.contains('hidden') ||
        !resumeWalkingAfterPanel
    ) {
        return;
    }

    resumeWalkingAfterPanel = false;
    walk.lock();
}


// Walking started.
walk.addEventListener('lock', () => {
    walking = true;
    resumeWalkingAfterPanel = false;
    ceiling.visible = true;
    orbit.enabled = false;

    document.body.classList.add('walking');

    overviewButton.classList.remove('active');
    walkButton.classList.add('active');

    hint.textContent =
        'WASD / arrows to move · Aim + E to shop · C for cart · Esc to exit';

    showToast('Welcome inside FreshMart!');
});


// Walking stopped.
walk.addEventListener('unlock', () => {
    walking = false;
    clearMovementKeys();

    document.body.classList.remove('walking');
    crosshair.classList.remove('targeting');

    if (
        resumeWalkingAfterPanel &&
        (
            !productPanel.classList.contains('hidden') ||
            !cartPanel.classList.contains('hidden')
        )
    ) {
        orbit.enabled = false;
        overviewButton.classList.remove('active');
        walkButton.classList.add('active');

        hint.textContent =
            'Product selected · Close the panel to continue walking';

        return;
    }

        resumeWalkingAfterPanel = false;
    ceiling.visible = false;

    // Reset camera to the original front overview.
    camera.position.set(0, 12, 20);
    orbit.target.set(0, 1, 0);

    orbit.enabled = true;
    orbit.update();

    overviewButton.classList.add('active');
    walkButton.classList.remove('active');

    hint.textContent =
        'Drag to rotate · Scroll to zoom · Click a product to shop';
});

document.addEventListener('pointerlockerror', () => {
    walking = false;
    resumeWalkingAfterPanel = false;
    ceiling.visible = false;

    clearMovementKeys();

    document.body.classList.remove('walking');
    orbit.enabled = true;

    overviewButton.classList.add('active');
    walkButton.classList.remove('active');

    showToast(
        'Pointer lock is unavailable. Use Overview controls instead.'
    );
});


walkButton.addEventListener('click', () => {
    if (
        !walking &&
        productPanel.classList.contains('hidden') &&
        cartPanel.classList.contains('hidden')
    ) {
        resumeWalkingAfterPanel = false;
        camera.position.set(0, 1.7, 11);
        walk.lock();
    }
});


overviewButton.addEventListener('click', () => {
    resumeWalkingAfterPanel = false;
    ceiling.visible = false;

    if (
        walking ||
        document.pointerLockElement === renderer.domElement
    ) {
        walk.unlock();
    }

    camera.position.set(0, 12, 20);
    orbit.target.set(0, 1, 0);
    orbit.update();
});


// ==========================================
// 12. PRODUCT SELECTION
// ==========================================

const raycaster = new THREE.Raycaster();
const screenCentre = new THREE.Vector2(0, 0);

let selectedProduct = null;
let targetedProduct = null;


function openProduct(product) {
    if (!product) return;

    cartPanel.classList.add('hidden');
    cartPanel.setAttribute('aria-hidden', 'true');

    selectedProduct = product;

    productName.textContent =
        `${product.brand} ${product.name}`;

    productEmoji.textContent = product.emoji || '🛒';

    productDescription.textContent =
        `${product.category} · ${product.description || 'Everyday essential'}`;

    productPrice.textContent =
        `₹${Number(product.price).toFixed(2)}`;

    productPanel.classList.remove('hidden');
    productPanel.setAttribute('aria-hidden', 'false');

    pauseWalkForPanel();
}


function getTargetedProduct() {
    raycaster.setFromCamera(screenCentre, camera);

    const hits = raycaster.intersectObjects(
        selectableMeshes,
        false
    );

    const hit = hits.find(
        item => item.object.userData.product
    );

    return hit
        ? hit.object.userData.product
        : null;
}


// Click a product in overview mode.
renderer.domElement.addEventListener('click', event => {
    if (walking) return;

    const rect = renderer.domElement.getBoundingClientRect();

    const mouse = new THREE.Vector2(
        ((event.clientX - rect.left) / rect.width) * 2 - 1,
        -((event.clientY - rect.top) / rect.height) * 2 + 1
    );

    raycaster.setFromCamera(mouse, camera);

    const hits = raycaster.intersectObjects(
        selectableMeshes,
        false
    );

    const hit = hits.find(
        item => item.object.userData.product
    );

    if (hit) {
        openProduct(hit.object.userData.product);
    }
});


// Keyboard shortcuts.
window.addEventListener('keydown', event => {
    if (!walking || event.repeat) return;

    if (event.code === 'KeyC') {
        event.preventDefault();
        openCart();
    }

    if (event.code === 'KeyE') {
        event.preventDefault();

        if (targetedProduct) {
            openProduct(targetedProduct);
        } else {
            showToast('Aim the centre dot at a product first.');
        }
    }
});


closeProduct.addEventListener('click', () => {
    productPanel.classList.add('hidden');
    productPanel.setAttribute('aria-hidden', 'true');

    resumeWalkAfterPanel();
});


// ==========================================
// 13. SHOPPING CART
// ==========================================

const cart = new Map();


// ==========================================
// DATABASE CART CONNECTION
// ==========================================

async function cartRequest(url, method = 'GET', data = null) {
    const options = {
        method,
        headers: {
            'Content-Type': 'application/json'
        }
    };

    if (data !== null) {
        options.body = JSON.stringify(data);
    }

    const response = await fetch(url, options);
    const result = await response.json();

    if (!response.ok || !result.success) {
        throw new Error(result.message || 'Cart request failed.');
    }

    return result;
}


// Restore this user's saved cart from Flask.
async function restoreCart() {
    try {
        const response = await cartRequest("/api/cart");

        if (!response.success) {
            console.error("Could not restore cart");
            return;
        }

        cart.clear();

        // Exact emoji mapping for FreshMart produce
        const produceEmojis = {
            10000: "🍎", // Apples
            10001: "🍊", // Oranges
            10002: "🍋", // Lemons
            10003: "🥑", // Avocados
            10004: "🍅", // Tomatoes
            10005: "🥔"  // Potatoes
        };

        response.cart.forEach(savedItem => {
            const productId = Number(savedItem.sku);

            const originalProduct = products.find(
                product => Number(product.id) === productId
            );

            cart.set(productId, {
                ...savedItem,

                emoji: produceEmojis[productId] ||
                       originalProduct?.emoji ||
                       "🛒"
            });
        });

        renderCart();

    } catch (error) {
        console.error("Cart restoration error:", error);
    }
}


// Add product and save it in the database.
async function addProduct(product) {
    try {
        await cartRequest('/api/cart/items', 'POST', {
            sku: String(product.id),
            quantity: 1
        });

        const item = cart.get(product.id);

        if (item) {
            item.quantity++;
        } else {
            cart.set(product.id, {
                ...product,
                quantity: 1
            });
        }

        renderCart();

        productPanel.classList.add('hidden');
        productPanel.setAttribute('aria-hidden', 'true');

        showToast(`${product.name} added to cart.`);

        resumeWalkAfterPanel();

    } catch (error) {
        console.error('Could not add product:', error);
        showToast(error.message || 'Could not add product.');
    }
}


addToCartButton.addEventListener('click', () => {
    if (selectedProduct) {
        addProduct(selectedProduct);
    }
});


// Update quantity in the database and on screen.
async function changeQuantity(id, amount) {
    const item = cart.get(id);

    if (!item) return;

    const oldQuantity = item.quantity;
    const newQuantity = oldQuantity + amount;

    try {
        if (newQuantity <= 0) {
            await cartRequest(
                `/api/cart/items/${encodeURIComponent(String(id))}`,
                'DELETE'
            );

            cart.delete(id);

        } else {
            await cartRequest(
                `/api/cart/items/${encodeURIComponent(String(id))}`,
                'PUT',
                { quantity: newQuantity }
            );

            item.quantity = newQuantity;
        }

        renderCart();

    } catch (error) {
        console.error('Could not update cart:', error);
        showToast('Could not update quantity.');
    }
}


function renderCart() {
    const items = [...cart.values()];

    const count = items.reduce(
        (sum, item) => sum + item.quantity,
        0
    );

    const total = items.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0
    );

    cartCount.textContent = count;
    cartTotal.textContent = `₹${total.toFixed(2)}`;

    cartItems.replaceChildren();

    if (items.length === 0) {
        const empty = document.createElement('p');

        empty.className = 'empty-cart';
        empty.textContent =
            'Your basket is empty. Explore the aisles!';

        cartItems.appendChild(empty);
        return;
    }

    for (const item of items) {
        const row = document.createElement('div');
        row.className = 'cart-item';

        const emoji = document.createElement('div');
        emoji.className = 'cart-item-emoji';
        emoji.textContent = item.emoji || '🛒';

        const info = document.createElement('div');
        info.className = 'cart-item-info';

        const name = document.createElement('strong');
        name.textContent = `${item.brand} ${item.name}`;

        const price = document.createElement('small');

        price.textContent =
            `₹${item.price} each · ₹${item.price * item.quantity}`;

        info.append(name, price);

        const controls = document.createElement('div');
        controls.className = 'quantity-controls';

        const minus = document.createElement('button');
        minus.type = 'button';
        minus.textContent = '−';
        minus.setAttribute(
            'aria-label',
            `Remove one ${item.name}`
        );

        minus.addEventListener('click', () => {
            changeQuantity(item.id, -1);
        });

        const quantity = document.createElement('span');
        quantity.textContent = item.quantity;

        const plus = document.createElement('button');
        plus.type = 'button';
        plus.textContent = '+';
        plus.setAttribute(
            'aria-label',
            `Add one ${item.name}`
        );

        plus.addEventListener('click', () => {
            changeQuantity(item.id, 1);
        });

        controls.append(minus, quantity, plus);
        row.append(emoji, info, controls);

        cartItems.appendChild(row);
    }
}


function openCart() {
    cartPanel.classList.remove('hidden');
    cartPanel.setAttribute('aria-hidden', 'false');

    productPanel.classList.add('hidden');
    productPanel.setAttribute('aria-hidden', 'true');

    pauseWalkForPanel();
}


cartButton.addEventListener('click', openCart);


closeCart.addEventListener('click', () => {
    cartPanel.classList.add('hidden');
    cartPanel.setAttribute('aria-hidden', 'true');

    resumeWalkAfterPanel();
});



clearCartButton.addEventListener('click', async () => {
    try {
        await cartRequest('/api/cart', 'DELETE');

        cart.clear();
        renderCart();

        showToast('Basket cleared.');

    } catch (error) {
        console.error('Could not clear cart:', error);
        showToast('Could not clear basket.');
    }
});



function getCartTotal() {
    return [...cart.values()].reduce(
        (sum, item) => sum + item.price * item.quantity,
        0
    );
}


// ==========================================
// DEMO QR CHECKOUT
// ==========================================

function drawDemoQr() {
    // Decorative QR-style pattern only.
    // It is NOT a real UPI payment QR code.

    const ctx = qrCanvas.getContext('2d');

    const size = 29;
    const cell = qrCanvas.width / size;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, qrCanvas.width, qrCanvas.height);

    const reserved = Array.from(
        { length: size },
        () => Array(size).fill(false)
    );

    function finder(x, y) {
        for (let row = 0; row < 7; row++) {
            for (let col = 0; col < 7; col++) {
                reserved[y + row][x + col] = true;

                const edge =
                    row === 0 ||
                    row === 6 ||
                    col === 0 ||
                    col === 6;

                const centre =
                    row >= 2 &&
                    row <= 4 &&
                    col >= 2 &&
                    col <= 4;

                ctx.fillStyle =
                    edge || centre
                        ? '#183b2b'
                        : '#ffffff';

                ctx.fillRect(
                    (x + col) * cell,
                    (y + row) * cell,
                    cell,
                    cell
                );
            }
        }
    }

    finder(1, 1);
    finder(size - 8, 1);
    finder(1, size - 8);

    for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
            if (reserved[y][x]) continue;

            if (Math.random() > 0.53) {
                ctx.fillStyle = '#183b2b';

                ctx.fillRect(
                    x * cell,
                    y * cell,
                    cell,
                    cell
                );
            }
        }
    }
}


// ==========================================
// CHECKOUT BUTTON FIX
// ==========================================

checkoutButton.type = 'button';
checkoutButton.disabled = false;

function openCheckout(event) {
    // Prevent accidental form submission / page refresh.
    if (event) {
        event.preventDefault();
        event.stopPropagation();
    }

    if (cart.size === 0) {
        showToast('Your basket is empty.');
        return;
    }

    const total = getCartTotal();

    checkoutAmount.textContent = `₹${total.toFixed(2)}`;

    drawDemoQr();

    checkoutModal.classList.remove('hidden');
    checkoutModal.setAttribute('aria-hidden', 'false');

    // Keep the checkout modal above the cart panel.
    checkoutModal.style.display = 'flex';
    checkoutModal.style.zIndex = '9999';
}

checkoutButton.addEventListener('click', openCheckout);


cancelPaymentButton.type = 'button';

cancelPaymentButton.addEventListener('click', (event) => {
    event.preventDefault();

    checkoutModal.classList.add('hidden');
    checkoutModal.setAttribute('aria-hidden', 'true');
    checkoutModal.style.display = '';
});


// Simulated payment confirmation.

paymentDoneButton.addEventListener('click', async () => {
    if (cart.size === 0) return;

    try {
        // Clear the saved cart after demo checkout confirmation.
        await cartRequest('/api/cart', 'DELETE');

        cart.clear();
        renderCart();

        checkoutModal.classList.add('hidden');
        checkoutModal.setAttribute('aria-hidden', 'true');

        cartPanel.classList.add('hidden');
        cartPanel.setAttribute('aria-hidden', 'true');

        resumeWalkAfterPanel();

        showToast(
            'Demo payment confirmed. Thank you for shopping at FreshMart!'
        );

    } catch (error) {
        console.error('Checkout cart update failed:', error);
        showToast('Could not complete checkout. Please try again.');
    }
});



// ==========================================
// 14. WALKING AND ANIMATION
// ==========================================

window.addEventListener('keydown', event => {
    keys[event.code] = true;
});

window.addEventListener('keyup', event => {
    keys[event.code] = false;
});

window.addEventListener('blur', clearMovementKeys);

const clock = new THREE.Clock();

const direction = new THREE.Vector3();
const forward = new THREE.Vector3();
const right = new THREE.Vector3();


function animate() {
    requestAnimationFrame(animate);

    const delta = Math.min(clock.getDelta(), 0.05);

    // Automatic sliding doors.
    const doorsShouldOpen =
        walking &&
        camera.position.z > 9.4 &&
        camera.position.z < 15.5 &&
        Math.abs(camera.position.x) < 4.6;

    const doorOffset = doorsShouldOpen ? 1.925 : 0;

    leftDoor.position.x = THREE.MathUtils.damp(
        leftDoor.position.x,
        -1.025 - doorOffset,
        7,
        delta
    );

    rightDoor.position.x = THREE.MathUtils.damp(
        rightDoor.position.x,
        1.025 + doorOffset,
        7,
        delta
    );


    // Player movement.
    if (walking) {
        const speed = 4.5 * delta;

        camera.getWorldDirection(direction);

        forward.set(
            direction.x,
            0,
            direction.z
        ).normalize();

        right.crossVectors(
            forward,
            camera.up
        ).normalize();

        if (keys.KeyW || keys.ArrowUp) {
            camera.position.addScaledVector(forward, speed);
        }

        if (keys.KeyS || keys.ArrowDown) {
            camera.position.addScaledVector(forward, -speed);
        }

        if (keys.KeyA || keys.ArrowLeft) {
            camera.position.addScaledVector(right, -speed);
        }

        if (keys.KeyD || keys.ArrowRight) {
            camera.position.addScaledVector(right, speed);
        }

        camera.position.x = THREE.MathUtils.clamp(
            camera.position.x,
            -10.5,
            10.5
        );

        camera.position.z = THREE.MathUtils.clamp(
            camera.position.z,
            -12.5,
            12.5
        );

        camera.position.y = 1.7;

        targetedProduct = getTargetedProduct();

        crosshair.classList.toggle(
            'targeting',
            Boolean(targetedProduct)
        );
    } else if (orbit.enabled) {
        orbit.update();
    }

    renderer.render(scene, camera);
}

animate();


// ==========================================
// 15. WINDOW RESIZE
// ==========================================

window.addEventListener('resize', () => {
    camera.aspect =
        window.innerWidth / window.innerHeight;

    camera.updateProjectionMatrix();

    renderer.setSize(
        window.innerWidth,
        window.innerHeight
    );

    renderer.setPixelRatio(
        Math.min(window.devicePixelRatio, 2)
    );
});


// ==========================================
// SEND THE COMPLETE CATALOGUE TO FLASK
// ==========================================

async function seedFreshMartCatalogue() {
    const databaseCatalogue = [
        ...products.map(product => ({
            sku: String(product.id),
            name: product.name,
            brand: product.brand,
            price: product.price,
            category: product.category
        })),

        ...produce.map((item, index) => ({
            sku: String(10000 + index),
            name: item.name,
            brand: 'FreshMart Produce',
            price: item.price,
            category: 'Fruits & Vegetables'
        }))
    ];

    try {
        const response = await fetch('/api/catalogue/seed', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(databaseCatalogue)
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
            console.error('FreshMart catalogue:', result.message);
            return;
        }

        console.log('FreshMart catalogue:', result.message);
    } catch (error) {
        console.error('Could not connect catalogue to database:', error);
    }
}

seedFreshMartCatalogue().then(() => {
    restoreCart();
});