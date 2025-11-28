// 游戏配置
// 预加载水果图片
const fruitImages = {};
let imagesLoaded = 0;
const totalImages = 11; // 所有水果图片

function preloadImages() {
    console.log('开始预加载图片...');
    
    // 预加载所有水果图片
    for (let i = 1; i <= 11; i++) {
        // 为每个图片创建一个路径变体数组，图片现在放在pic文件夹下
        const possiblePaths = [
            `pic/${i}.png`,   // 小写扩展名
            `pic/${i}.PNG`    // 大写扩展名
        ];
        
        // 使用递归函数尝试所有路径变体
        tryPathVariants(i, possiblePaths, 0);
    }
}

// 递归尝试所有路径变体
function tryPathVariants(imgIndex, paths, currentIndex) {
    // 如果所有路径都尝试过了，返回失败
    if (currentIndex >= paths.length) {
        console.error(`图片 ${imgIndex} 所有路径尝试都失败，将使用圆形替代`);
        return;
    }
    
    const currentPath = paths[currentIndex];
    console.log(`尝试加载图片 ${imgIndex} (尝试 ${currentIndex + 1}/${paths.length}): ${currentPath}`);
    
    const fruitImg = new Image();
    fruitImg.src = currentPath;
    
    fruitImg.onload = function() {
        fruitImages[imgIndex] = fruitImg;
        imagesLoaded++;
        console.log(`水果图片 ${imgIndex} 加载成功，路径: ${currentPath}`);
        console.log(`已加载 ${imagesLoaded}/${totalImages} 张图片`);
        
        // 所有图片加载完成后，显示加载成功提示
        if (imagesLoaded === totalImages) {
            console.log('所有图片加载完成！游戏可以开始了。');
        }
    };
    
    fruitImg.onerror = function() {
        console.error(`图片 ${imgIndex} 加载失败，路径: ${currentPath}`);
        // 尝试下一个路径变体
        tryPathVariants(imgIndex, paths, currentIndex + 1);
    };
}



const gameConfig = {
    canvasWidth: 500,
    canvasHeight: 700,
    fruitTypes: [
        { name: '樱桃', color: '#ff5252', radius: 23, nextSize: 1, imageIndex: 1 },
        { name: '草莓', color: '#ff4081', radius: 30, nextSize: 2, imageIndex: 2 },
        { name: '蓝莓', color: '#3f51b5', radius: 38, nextSize: 3, imageIndex: 3 },
        { name: '葡萄', color: '#9c27b0', radius: 46, nextSize: 4, imageIndex: 4 },
        { name: '橘子', color: '#ff9800', radius: 54, nextSize: 5, imageIndex: 5 },
        { name: '柠檬', color: '#ffeb3b', radius: 62, nextSize: 6, imageIndex: 6 },
        { name: '猕猴桃', color: '#8bc34a', radius: 69, nextSize: 7, imageIndex: 7 },
        { name: '梨', color: '#cddc39', radius: 77, nextSize: 8, imageIndex: 8 },
        { name: '番茄', color: '#f44336', radius: 85, nextSize: 9, imageIndex: 9 },
        { name: '椰子', color: '#795548', radius: 100, nextSize: 10, imageIndex: 10 },
        { name: '西瓜', color: '#4caf50', radius: 123, nextSize: -1, imageIndex: 11 }
    ],
    gravity: 0.4, // 增加重力，让水果下落更快
    initialSpeed: 2, // 增加初始速度
    maxSpeed: 15, // 增加最大速度
    fruitSpeed: 5, // 增加左右移动速度，增加操作难度
    initialMoveRange: 100, // 初始移动范围
    gameOverLine: 220 // 失败判定线高度，调整为更合理的位置，给玩家更多空间
};

// 游戏状态
const gameState = {
    fruits: [],
    currentFruit: null,
    nextFruit: null,
    score: 0,
    isGameOver: false,
    lastSpawnTime: 0,
    currentSpawnInterval: gameConfig.spawnInterval,
    touchOffset: 0, // 触摸位置与水果位置的偏移量
    isTouching: false // 是否正在触摸
};

// 获取DOM元素
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreElement = document.getElementById('score');
const gameOverElement = document.getElementById('gameOver');
const finalScoreElement = document.getElementById('finalScore');
const restartBtn = document.getElementById('restart-btn');
const playAgainBtn = document.getElementById('playAgainBtn');

// 设置画布尺寸
canvas.width = gameConfig.canvasWidth;
canvas.height = gameConfig.canvasHeight;

// 初始化游戏
function initGame() {
    gameState.fruits = [];
    gameState.score = 0;
    gameState.isGameOver = false;
    // 移除与自动生成相关的变量初始化
    
    // 创建第一个水果
    gameState.currentFruit = createNewFruit();
    gameState.nextFruit = createNewFruit();
    
    // 更新分数显示
    updateScore();
    
    // 隐藏游戏结束界面
    gameOverElement.style.display = 'none';
    
    // 开始游戏循环
    gameLoop();
}

// 创建新水果
function createNewFruit() {
    // 随机生成水果类型，小水果概率更大
    let rand;
    const random = Math.random();
    if (random < 0.3) rand = 0; // 樱桃概率30%
    else if (random < 0.55) rand = 1; // 草莓概率25%
    else if (random < 0.75) rand = 2; // 蓝莓概率20%
    else if (random < 0.9) rand = 3; // 葡萄概率15%
    else rand = Math.floor(Math.random() * 4); // 其他小概率
    
    const fruitType = gameConfig.fruitTypes[rand];
    
    return {
        type: rand,
        x: canvas.width / 2,
        y: 50,
        radius: fruitType.radius,
        color: fruitType.color,
        dy: gameConfig.initialSpeed,
        dx: 0,
        isFalling: false,
        merged: false,
        isStable: false, // 新增：标记水果是否稳定（不再移动）
        stableFrames: 0 // 新增：稳定的帧数
    };
}

// 绘制水果
function drawFruit(fruit) {
    const fruitType = gameConfig.fruitTypes[fruit.type];
    const imageIndex = fruitType.imageIndex;
    
    // 检查是否有对应的图片可以使用
    if (fruitImages[imageIndex]) {
        // 使用图片绘制水果
        const img = fruitImages[imageIndex];
        // 计算绘制尺寸，保持图片比例
        const imgRatio = img.width / img.height;
        const displayWidth = fruit.radius * 2;
        const displayHeight = displayWidth / imgRatio;
        
        ctx.drawImage(
            img,
            fruit.x - displayWidth / 2,
            fruit.y - displayHeight / 2,
            displayWidth,
            displayHeight
        );
    } else {
        // 如果图片加载失败，使用圆形绘制
        ctx.beginPath();
        ctx.arc(fruit.x, fruit.y, fruit.radius, 0, Math.PI * 2);
        ctx.fillStyle = fruit.color;
        ctx.fill();
        ctx.closePath();
        
        // 绘制高光效果
        ctx.beginPath();
        ctx.arc(fruit.x - fruit.radius / 3, fruit.y - fruit.radius / 3, fruit.radius / 5, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
        ctx.fill();
        ctx.closePath();
    }
}

// 更新水果位置
function updateFruits() {
    // 更新当前掉落的水果
    if (gameState.currentFruit && !gameState.currentFruit.isFalling) {
        // 左右移动
        gameState.currentFruit.x += gameState.currentFruit.dx;
        
        // 边界检测
        if (gameState.currentFruit.x - gameState.currentFruit.radius < 0) {
            gameState.currentFruit.x = gameState.currentFruit.radius;
        }
        if (gameState.currentFruit.x + gameState.currentFruit.radius > canvas.width) {
            gameState.currentFruit.x = canvas.width - gameState.currentFruit.radius;
        }
    }
    
    // 更新所有已落下的水果
    gameState.fruits.forEach(fruit => {
        // 应用重力
        fruit.dy += gameConfig.gravity;
        if (fruit.dy > gameConfig.maxSpeed) fruit.dy = gameConfig.maxSpeed;
        
        // 更新位置
        fruit.y += fruit.dy;
        fruit.x += fruit.dx;
        
        // 边界检测
        if (fruit.x - fruit.radius < 0) {
            fruit.x = fruit.radius;
            fruit.dx *= -0.8; // 反弹
        }
        if (fruit.x + fruit.radius > canvas.width) {
            fruit.x = canvas.width - fruit.radius;
            fruit.dx *= -0.8; // 反弹
        }
        
        // 地面检测
        if (fruit.y + fruit.radius > canvas.height) {
            fruit.y = canvas.height - fruit.radius;
            fruit.dy = 0;
            fruit.dx *= 0.9; // 摩擦减速
        }
        
        // 判断水果是否稳定（速度接近零）
        if (Math.abs(fruit.dx) < 0.1 && Math.abs(fruit.dy) < 0.1) {
            fruit.stableFrames++;
            if (fruit.stableFrames > 30) { // 稳定30帧（约0.5秒）后标记为稳定
                fruit.isStable = true;
                fruit.dx = 0;
                fruit.dy = 0;
            }
        } else {
            fruit.stableFrames = 0;
            fruit.isStable = false;
        }
        
        // 改进的失败判定机制：当水果顶部完全超过失败线且稳定时才判定失败
        // 这样可以避免短暂接触失败线就判定失败的问题，让游戏更流畅
        // 1. 水果稳定后，如果其顶部完全超过失败线
        if (fruit.isStable && fruit.y - fruit.radius <= gameConfig.gameOverLine - 10) { // 留出10像素的缓冲
            endGame();
        }
        
        // 2. 对于正在从下向上移动的水果，如果其大部分超过了失败线
        // 只有当水果中心也超过失败线时才判定失败，给玩家更多反应时间
        if (!fruit.isStable && fruit.dy < 0 && fruit.y <= gameConfig.gameOverLine) {
            endGame();
        }
    });
    
    // 检测碰撞
    detectCollisions();
}

// 检测碰撞
function detectCollisions() {
    for (let i = 0; i < gameState.fruits.length; i++) {
        for (let j = i + 1; j < gameState.fruits.length; j++) {
            if (gameState.fruits[i].merged || gameState.fruits[j].merged) continue;
            
            const dx = gameState.fruits[i].x - gameState.fruits[j].x;
            const dy = gameState.fruits[i].y - gameState.fruits[j].y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            const minDistance = gameState.fruits[i].radius + gameState.fruits[j].radius;
            
            // 检测碰撞
            if (distance < minDistance) {
                // 相同类型的水果可以合并
                if (gameState.fruits[i].type === gameState.fruits[j].type) {
                    mergeFruits(i, j);
                } else {
                    // 不同类型的水果碰撞后反弹
                    handleCollision(gameState.fruits[i], gameState.fruits[j], dx, dy, distance, minDistance);
                }
            }
        }
    }
}

// 处理碰撞
function handleCollision(fruit1, fruit2, dx, dy, distance, minDistance) {
    // 计算碰撞后的位置
    const overlap = (minDistance - distance) / 2;
    
    fruit1.x += (dx / distance) * overlap;
    fruit1.y += (dy / distance) * overlap;
    fruit2.x -= (dx / distance) * overlap;
    fruit2.y -= (dy / distance) * overlap;
    
    // 计算碰撞后的速度
    const angle = Math.atan2(dy, dx);
    const sin = Math.sin(angle);
    const cos = Math.cos(angle);
    
    // 旋转坐标系
    const vx1 = cos * fruit1.dx + sin * fruit1.dy;
    const vy1 = -sin * fruit1.dx + cos * fruit1.dy;
    const vx2 = cos * fruit2.dx + sin * fruit2.dy;
    const vy2 = -sin * fruit2.dx + cos * fruit2.dy;
    
    // 交换速度
    const temp = vx1;
    fruit1.dx = cos * vx2 - sin * vy1;
    fruit1.dy = sin * vx2 + cos * vy1;
    fruit2.dx = cos * temp - sin * vy2;
    fruit2.dy = sin * temp + cos * vy2;
    
    // 添加能量损失
    fruit1.dx *= 0.8;
    fruit1.dy *= 0.8;
    fruit2.dx *= 0.8;
    fruit2.dy *= 0.8;
}

// 合并水果
function mergeFruits(i, j) {
    const fruit1 = gameState.fruits[i];
    const fruit2 = gameState.fruits[j];
    
    // 标记为已合并
    fruit1.merged = true;
    fruit2.merged = true;
    
    // 计算新水果的位置（两个水果的中心）
    const newX = (fruit1.x + fruit2.x) / 2;
    const newY = (fruit1.y + fruit2.y) / 2;
    
    // 检查是否可以升级到下一个类型
    if (fruit1.type < gameConfig.fruitTypes.length - 1) {
        const newType = fruit1.type + 1;
        const newFruitType = gameConfig.fruitTypes[newType];
        
        // 添加新水果
        gameState.fruits.push({
            type: newType,
            x: newX,
            y: newY,
            radius: newFruitType.radius,
            color: newFruitType.color,
            dy: 0,
            dx: 0,
            isFalling: true,
            merged: false,
            isStable: false,
            stableFrames: 0
        });
        
        // 增加分数
        const points = Math.pow(2, newType) * 10;
        gameState.score += points;
        updateScore();
        
        // 更新生成速度
        gameState.currentSpawnInterval = Math.max(
            gameConfig.minSpawnInterval,
            gameState.currentSpawnInterval - gameConfig.spawnSpeedIncrement
        );
    }
    
    // 移除已合并的水果
    gameState.fruits = gameState.fruits.filter(fruit => !fruit.merged);
}

// 掉落水果
function dropFruit() {
    if (!gameState.currentFruit) return;
    
    gameState.currentFruit.isFalling = true;
    gameState.fruits.push(gameState.currentFruit);
    
    // 生成下一个水果
    gameState.currentFruit = gameState.nextFruit;
    gameState.nextFruit = createNewFruit();
    
    // 移除重置生成时间的逻辑，因为不再自动掉落
}

// 更新分数显示
function updateScore() {
    scoreElement.textContent = gameState.score;
}

// 结束游戏
function endGame() {
    gameState.isGameOver = true;
    finalScoreElement.textContent = gameState.score;
    gameOverElement.style.display = 'flex';
}

// 绘制游戏画面
function draw() {
    // 清空画布
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // 绘制失败线区域（视觉增强）
    // 先绘制背景区域提示
    ctx.fillStyle = 'rgba(255, 200, 200, 0.3)'; // 淡红色背景作为警告区域
    ctx.fillRect(0, 0, canvas.width, gameConfig.gameOverLine);
    
    // 绘制失败线
    ctx.beginPath();
    ctx.moveTo(0, gameConfig.gameOverLine);
    ctx.lineTo(canvas.width, gameConfig.gameOverLine);
    ctx.strokeStyle = 'rgba(255, 0, 0, 0.9)'; // 更醒目的红色
    ctx.lineWidth = 4; // 加粗线条
    ctx.setLineDash([10, 5]); // 明显的虚线样式
    ctx.stroke();
    ctx.setLineDash([]); // 重置为实线
    
    // 在失败线旁绘制更清晰的提示文字
    ctx.font = 'bold 24px Arial';
    ctx.fillStyle = 'rgba(255, 0, 0, 1)';
    ctx.fillText('失败线', 10, gameConfig.gameOverLine - 8);
    
    // 添加一个缓冲区的视觉提示
    ctx.font = '14px Arial';
    ctx.fillStyle = 'rgba(255, 69, 0, 0.8)';
    ctx.fillText('保持水果在此线下方!', 120, gameConfig.gameOverLine - 8);
    
    // 绘制所有已落下的水果
    gameState.fruits.forEach(fruit => {
        drawFruit(fruit);
    });
    
    // 绘制当前水果
    if (gameState.currentFruit) {
        drawFruit(gameState.currentFruit);
    }
    
    // 绘制下一个水果预览
    if (gameState.nextFruit) {
        ctx.save();
        ctx.globalAlpha = 0.5;
        ctx.translate(canvas.width - 60, 50);
        drawFruit(gameState.nextFruit);
        ctx.restore();
    }
}

// 游戏主循环
let frameCount = 0;
function gameLoop() {
    if (gameState.isGameOver) return;
    
    // 移除自动掉落水果的逻辑，完全由玩家手动控制
    
    // 更新水果位置
    updateFruits();
    
    // 绘制游戏画面
    draw();
    
    // 继续游戏循环
    requestAnimationFrame(gameLoop);
}

// 处理鼠标/触摸移动
function handleMove(e) {
    if (!gameState.currentFruit || gameState.currentFruit.isFalling || gameState.isGameOver) return;
    
    let clientX;
    if (e.type.includes('mouse')) {
        clientX = e.clientX;
    } else {
        clientX = e.touches[0].clientX;
    }
    
    const rect = canvas.getBoundingClientRect();
    const relativeX = clientX - rect.left;
    
    // 设置水果的水平位置
    gameState.currentFruit.x = relativeX;
    
    // 改进的边界检测，允许水果完全到达边缘
    if (gameState.currentFruit.x < 0) {
        gameState.currentFruit.x = 0;
    }
    if (gameState.currentFruit.x > canvas.width) {
        gameState.currentFruit.x = canvas.width;
    }
}

// 处理点击/触摸事件
function handleClick() {
    if (!gameState.currentFruit || gameState.currentFruit.isFalling || gameState.isGameOver) return;
    
    // 让水果开始掉落
    dropFruit();
}

// 添加事件监听器
function addEventListeners() {
    // 鼠标事件
    canvas.addEventListener('mousemove', handleMove);
    canvas.addEventListener('click', handleClick);
    
    // 触摸事件
    canvas.addEventListener('touchstart', (e) => {
        e.preventDefault(); // 防止触发鼠标事件和页面滚动
        gameState.isTouching = true;
        handleMove(e); // 触摸开始时更新位置
    }, { passive: false });
    canvas.addEventListener('touchmove', (e) => {
        e.preventDefault(); // 防止页面滚动
        if (gameState.isTouching) {
            handleMove(e);
        }
    }, { passive: false });
    canvas.addEventListener('touchend', (e) => {
        e.preventDefault(); // 防止触发鼠标事件
        gameState.isTouching = false;
        handleClick(); // 只有在触摸结束时才让水果掉落
    }, { passive: false });
    // 添加触摸取消事件处理
    canvas.addEventListener('touchcancel', (e) => {
        e.preventDefault();
        gameState.isTouching = false;
    }, { passive: false });
    
    // 重新开始按钮
    restartBtn.addEventListener('click', initGame);
    playAgainBtn.addEventListener('click', initGame);
    
    // 键盘控制
    window.addEventListener('keydown', (e) => {
        if (!gameState.currentFruit || gameState.currentFruit.isFalling || gameState.isGameOver) return;
        
        if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
            gameState.currentFruit.dx = -gameConfig.fruitSpeed;
        } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
            gameState.currentFruit.dx = gameConfig.fruitSpeed;
        } else if (e.key === ' ' || e.key === 'Enter') {
            handleClick();
        }
    });
    
    window.addEventListener('keyup', (e) => {
        if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A' ||
            e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
            gameState.currentFruit.dx = 0;
        }
    });
}

// 启动游戏
function startGame() {
    console.log('游戏开始启动...');
    preloadImages();
    addEventListeners();
    
    // 等待一小段时间，让图片开始加载
    setTimeout(() => {
        initGame();
    }, 100);
}

// 当页面加载完成后启动游戏
window.addEventListener('load', startGame);