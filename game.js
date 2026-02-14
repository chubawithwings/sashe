// ===== КОНСТАНТЫ И НАСТРОЙКИ =====
const CONFIG = {
    CANVAS_WIDTH: 1000,
    CANVAS_HEIGHT: 600,
    GRAVITY: 0.5,
    JUMP_FORCE: -15,
    GAME_SPEED: 4,
    SPAWN_RATE: 120,
    PLAYER_WIDTH: 40,
    PLAYER_HEIGHT: 80,
    PLAYER_HEAD_SIZE: 60
};

// ===== КЛАСС ИГРЫ =====
class ValentineGame {
    constructor() {
        // DOM элементы
        this.canvas = document.getElementById('game-canvas');
        this.ctx = this.canvas.getContext('2d');
        
        // Настройка канваса
        this.canvas.width = CONFIG.CANVAS_WIDTH;
        this.canvas.height = CONFIG.CANVAS_HEIGHT;
        
        // Состояние игры
        this.gameState = {
            running: false,
            score: 0,
            flowers: 0,
            lives: 3,
            time: 0,
            combo: 0,
            pause: false,
            gameOver: false,
            win: false
        };
        
        // Игровые объекты
        this.player = {
            x: 150,
            y: CONFIG.CANVAS_HEIGHT - 100,
            width: CONFIG.PLAYER_WIDTH,
            height: CONFIG.PLAYER_HEIGHT,
            vy: 0,
            jumping: false,
            crouching: false,
            running: true,
            color: '#4A90E2'
        };
        
        this.obstacles = [];
        this.flowers = [];
        this.particles = [];
        this.effects = [];
        
        // Текстуры
        this.textures = {
            dirt: null,
            stone: null,
            poppy: null,
            sashaFace: null,
            youFace: null,
            bg: null
        };
        
        // Музыка
        this.musicFon = document.getElementById('bg-music-fon');
        this.musicPlay = document.getElementById('bg-music-play');
        
        // Флаг для отслеживания попытки воспроизведения
        this.musicAttempted = false;
        
        // Таймеры
        this.frameCount = 0;
        this.gameTimer = null;
        this.meetingTimer = null;
        
        // Загрузка ресурсов
        this.loadResources();
        this.setupEventListeners();

        this.animationFrameId = null;
        this.gameLoopRunning = false;
    }
    
        // ===== ЗАГРУЗКА РЕСУРСОВ =====
    async loadResources() {
        const loadingText = document.getElementById('loading-text');
        const loadingProgress = document.getElementById('loading-progress');
        const totalResources = 6;
        let loaded = 0;
        
        const updateProgress = () => {
            loaded++;
            const percent = (loaded / totalResources) * 100;
            loadingProgress.style.width = `${percent}%`;
            loadingText.textContent = `Загрузка текстур... ${Math.round(percent)}%`;
        };
        
        try {
            // Загрузка текстур блоков
            this.textures.dirt = await this.loadImage('textures/dirt.png').catch(() => null);
            updateProgress();
            
            this.textures.stone = await this.loadImage('textures/stone.png').catch(() => null);
            updateProgress();
            
            this.textures.poppy = await this.loadImage('textures/poppy.png').catch(() => null);
            updateProgress();
            
            // Загрузка лиц
            this.textures.sashaFace = await this.loadImage('faces/sasha.png').catch(() => null);
            updateProgress();
            
            this.textures.youFace = await this.loadImage('faces/you.png').catch(() => null);
            updateProgress();
            
            // Загрузка фото для альбома
            this.photos = [];
            const extensions = ['jpg', 'jpeg', 'png', 'gif'];
            
            for (let i = 1; i <= 4; i++) {
                let loaded = false;
                
                for (const ext of extensions) {
                    try {
                        const photo = await this.loadImage(`photos/${i}.${ext}`).catch(() => null);
                        if (photo) {
                            this.photos.push(photo);
                            loaded = true;
                            console.log(`Загружено фото ${i}.${ext}`);
                            break;
                        }
                    } catch (e) {}
                }
                
                if (!loaded) {
                    console.log(`Фото ${i} не загружено, используем заглушку`);
                    const canvas = document.createElement('canvas');
                    canvas.width = 200;
                    canvas.height = 200;
                    const ctx = canvas.getContext('2d');
                    
                    const gradient = ctx.createLinearGradient(0, 0, 200, 200);
                    gradient.addColorStop(0, '#ff6b8b');
                    gradient.addColorStop(1, '#ff8e53');
                    
                    ctx.fillStyle = gradient;
                    ctx.fillRect(0, 0, 200, 200);
                    
                    ctx.fillStyle = 'white';
                    ctx.font = 'bold 30px "Press Start 2P", Arial';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText(`❤️ ${i}`, 100, 100);
                    
                    const img = new Image();
                    img.src = canvas.toDataURL();
                    this.photos.push(img);
                }
            }
            updateProgress();
            
            // ===== ВАЖНО: НАСТРОЙКА МУЗЫКИ =====
            console.log("Настройка музыки...");
            
            if (this.musicFon) {
                this.musicFon.volume = 0.5;
                this.musicFon.load();
                console.log("✅ Музыка fon.mp3 загружена");
            } else {
                console.error("❌ Элемент bg-music-fon не найден в HTML");
            }
            
            if (this.musicPlay) {
                this.musicPlay.volume = 0.5;
                this.musicPlay.load();
                console.log("✅ Музыка play.mp3 загружена");
            } else {
                console.error("❌ Элемент bg-music-play не найден в HTML");
            }
            
            // Переход к меню
            setTimeout(() => {
                document.getElementById('loading-screen').classList.remove('active');
                document.getElementById('menu-screen').classList.add('active');
                
                // ===== ПРОБУЕМ ЗАПУСТИТЬ МУЗЫКУ =====
                console.log("Попытка запустить музыку...");
                this.playMusic('fon');
                
            }, 500);
            
        } catch (error) {
            console.error('Ошибка загрузки ресурсов:', error);
            loadingText.textContent = 'Ошибка загрузки. Проверьте файлы!';
        }
    }
    
    loadImage(src) {
        return new Promise((resolve, reject) => {
            const img = new Image();
            img.onload = () => resolve(img);
            img.onerror = () => reject(new Error(`Не удалось загрузить: ${src}`));
            img.src = src;
        });
    }
    
    // ===== УПРАВЛЕНИЕ МУЗЫКОЙ =====
    
    playMusic(type) {
        console.log(`Попытка воспроизведения музыки: ${type}`);
        
        // Останавливаем всю музыку
        if (this.musicFon) {
            this.musicFon.pause();
            this.musicFon.currentTime = 0;
        }
        
        if (this.musicPlay) {
            this.musicPlay.pause();
            this.musicPlay.currentTime = 0;
        }
        
        // Выбираем нужный трек
        const musicToPlay = type === 'fon' ? this.musicFon : this.musicPlay;
        
        if (!musicToPlay) {
            console.error(`❌ Музыка ${type}.mp3 не найдена`);
            return;
        }
        
        // Пробуем воспроизвести
        const playPromise = musicToPlay.play();
        
        if (playPromise !== undefined) {
            playPromise
                .then(() => {
                    console.log(`✅ Музыка ${type}.mp3 играет`);
                })
                .catch(error => {
                    console.log(`❌ Не удалось воспроизвести ${type}.mp3:`, error);
                    console.log("Браузер блокирует автовоспроизведение. Ждем клик...");
                    
                    // Запоминаем, что нужно запустить после клика
                    this.pendingMusic = type;
                    
                    // Если еще не добавляли обработчик клика
                    if (!this.musicClickHandlerAdded) {
                        this.musicClickHandlerAdded = true;
                        
                        const playOnClick = () => {
                            if (this.pendingMusic) {
                                const pendingType = this.pendingMusic;
                                const pendingMusic = pendingType === 'fon' ? this.musicFon : this.musicPlay;
                                
                                if (pendingMusic) {
                                    pendingMusic.play()
                                        .then(() => console.log(`✅ Музыка ${pendingType}.mp3 запустилась после клика`))
                                        .catch(e => console.log("❌ Всё еще не работает:", e));
                                }
                                this.pendingMusic = null;
                            }
                            document.removeEventListener('click', playOnClick);
                        };
                        
                        document.addEventListener('click', playOnClick, { once: true });
                    }
                });
        }
    }
    
    pauseMusic() {
        if (this.musicFon) this.musicFon.pause();
        if (this.musicPlay) this.musicPlay.pause();
    }
    
    resumeMusic() {
        if (document.getElementById('game-screen').classList.contains('active')) {
            this.playMusic('play');
        } else {
            this.playMusic('fon');
        }
    }
    
    // ===== НАСТРОЙКА СОБЫТИЙ =====
    setupEventListeners() {
        // Кнопки меню
        document.getElementById('start-game').addEventListener('click', () => {
            this.startGame();
        });
        
        document.getElementById('how-to-play').addEventListener('click', () => {
            document.getElementById('menu-screen').classList.remove('active');
            document.getElementById('rules-screen').classList.add('active');
        });
        
        document.getElementById('about-game').addEventListener('click', () => {
            alert("Этот подарок создан специально для Саши!\nСобрать все цветы и найти свою валентинку! ❤️");
        });
        
        document.getElementById('close-rules').addEventListener('click', () => {
            document.getElementById('rules-screen').classList.remove('active');
            document.getElementById('menu-screen').classList.add('active');
        });
        
        document.getElementById('start-from-rules').addEventListener('click', () => {
            this.startGame();
        });
        
        // Кнопки паузы
        document.getElementById('pause-btn').addEventListener('click', () => {
            this.togglePause();
        });
        
        document.getElementById('resume-btn').addEventListener('click', () => {
            this.togglePause();
        });
        
        document.getElementById('restart-btn').addEventListener('click', () => {
            this.startGame();
        });
        
        document.getElementById('menu-btn').addEventListener('click', () => {
            this.goToMenu();
        });
        
        // Кнопки диалога
        document.getElementById('option-yes').addEventListener('click', () => {
            this.showYesScreen();
        });
        
        document.getElementById('option-no').addEventListener('click', (e) => {
            this.handleNoButton(e);
        });
        
        // Кнопки экрана "ДА"
        document.getElementById('play-again-btn').addEventListener('click', () => {
            this.startGame();
        });
        
        document.getElementById('music-toggle').addEventListener('click', () => {
            this.toggleMusic();
        });
        
        document.getElementById('menu-from-yes').addEventListener('click', () => {
            this.goToMenu();
        });
        
        // Управление клавишами
        document.addEventListener('keydown', (e) => this.handleKeyDown(e));
        document.addEventListener('keyup', (e) => this.handleKeyUp(e));
        
        // Добавляем обработчик клика по документу для разблокировки музыки
        document.addEventListener('click', () => {
            if (!this.musicAttempted) {
                this.musicAttempted = true;
                this.resumeMusic();
            }
        }, { once: true });
    }
    
    // ===== УПРАВЛЕНИЕ ИГРОЙ =====
    startGame() {
        console.log("Запуск игры");
        
        // Остановить предыдущий игровой цикл если он работает
        if (this.gameLoopRunning) {
            cancelAnimationFrame(this.animationFrameId);
            this.gameLoopRunning = false;
        }
        
        // Сброс состояния
        this.gameState = {
            running: true,
            score: 0,
            flowers: 0,
            lives: 3,
            time: 0,
            combo: 0,
            pause: false,
            gameOver: false,
            win: false
        };
        
        this.player = {
            x: 150,
            y: CONFIG.CANVAS_HEIGHT - 100,
            width: CONFIG.PLAYER_WIDTH,
            height: CONFIG.PLAYER_HEIGHT,
            vy: 0,
            jumping: false,
            crouching: false,
            running: true,
            color: '#4A90E2'
        };
        
        this.obstacles = [];
        this.flowers = [];
        this.particles = [];
        this.effects = [];
        this.frameCount = 0;
        
        // Очистить все интервалы и таймеры
        clearInterval(this.gameTimer);
        clearInterval(this.meetingTimer);
        
        // Обновить UI
        this.updateUI();
        
        // Показать игровой экран
        document.querySelectorAll('.screen').forEach(screen => {
            screen.classList.remove('active');
        });
        document.getElementById('game-screen').classList.add('active');
        
        // Переключаем музыку на игровую
        this.playMusic('play');
        
        // Запустить таймер
        this.startTimer();
        
        // Запустить игровой цикл
        this.gameLoop();
    }
    
    togglePause() {
        this.gameState.pause = !this.gameState.pause;
        
        if (this.gameState.pause) {
            document.getElementById('pause-screen').classList.add('active');
            this.pauseTimer();
            this.pauseMusic();
            
            // Обновить статистику в паузе
            document.getElementById('pause-flowers').textContent = 
                `${this.gameState.flowers}/5`;
            document.getElementById('pause-score').textContent = 
                this.gameState.score;
            document.getElementById('pause-time').textContent = 
                this.formatTime(this.gameState.time);
        } else {
            document.getElementById('pause-screen').classList.remove('active');
            this.resumeTimer();
            this.resumeMusic();
        }
    }
    
    goToMenu() {
        console.log("Возврат в меню");
        
        this.gameState.running = false;
        
        // Остановить игровой цикл
        if (this.gameLoopRunning) {
            cancelAnimationFrame(this.animationFrameId);
            this.gameLoopRunning = false;
        }
        
        // Остановить таймеры
        clearInterval(this.gameTimer);
        clearInterval(this.meetingTimer);
        
        document.querySelectorAll('.screen').forEach(screen => {
            screen.classList.remove('active');
        });
        document.getElementById('menu-screen').classList.add('active');
        
        // Переключаем музыку на фоновую
        this.playMusic('fon');
    }
    
    // ===== ТАЙМЕР =====
    startTimer() {
        clearInterval(this.gameTimer);
        this.gameTimer = setInterval(() => {
            if (!this.gameState.pause && this.gameState.running) {
                this.gameState.time++;
                document.getElementById('time').textContent = 
                    this.formatTime(this.gameState.time);
            }
        }, 1000);
    }
    
    pauseTimer() {
        clearInterval(this.gameTimer);
    }
    
    resumeTimer() {
        this.startTimer();
    }
    
    formatTime(seconds) {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    
    // ===== ИГРОВОЙ ЦИКЛ =====
    gameLoop() {
        // Если игра не должна работать, остановить цикл
        if (!this.gameState.running || this.gameState.gameOver) {
            this.gameLoopRunning = false;
            cancelAnimationFrame(this.animationFrameId);
            return;
        }
        
        // Если игра на паузе, продолжить цикл но не обновлять
        if (this.gameState.pause) {
            this.animationFrameId = requestAnimationFrame(() => this.gameLoop());
            return;
        }
        
        // Обновление
        this.update();
        
        // Отрисовка
        this.draw();
        
        // Следующий кадр
        this.frameCount++;
        this.gameLoopRunning = true;
        this.animationFrameId = requestAnimationFrame(() => this.gameLoop());
    }
    
    update() {
        // Гравитация
        this.player.vy += CONFIG.GRAVITY;
        this.player.y += this.player.vy;
        
        // Земля
        const groundLevel = CONFIG.CANVAS_HEIGHT - 100;
        if (this.player.y > groundLevel) {
            this.player.y = groundLevel;
            this.player.vy = 0;
            this.player.jumping = false;
        }
        
        // Генерация препятствий
        if (this.frameCount % CONFIG.SPAWN_RATE === 0) {
            this.spawnObstacle();
        }
        
        // Генерация цветов (реже)
        if (this.frameCount % (CONFIG.SPAWN_RATE * 2) === 60) {
            this.spawnFlower();
        }
        
        // Обновление препятствий
        this.obstacles.forEach((obstacle, index) => {
            obstacle.x -= CONFIG.GAME_SPEED;
            
            // Столкновение
            if (this.checkCollision(this.player, obstacle)) {
                this.obstacles.splice(index, 1);
                this.gameState.lives--;
                this.gameState.combo = 0;
                this.updateUI();
                
                // Эффект удара
                this.createHitEffect(obstacle.x + obstacle.width / 2, obstacle.y + obstacle.height / 2);
                
                if (this.gameState.lives <= 0) {
                    this.gameOver();
                }
            }
            
            // Удаление
            if (obstacle.x + obstacle.width < 0) {
                this.obstacles.splice(index, 1);
                this.gameState.score += 10;
                this.gameState.combo++;
                this.updateUI();
                
                if (this.gameState.combo > 1) {
                    this.showCombo(this.gameState.combo);
                }
            }
        });
        
        // Обновление цветов
        this.flowers.forEach((flower, index) => {
            flower.x -= CONFIG.GAME_SPEED;
            
            // Анимация парения
            flower.y += Math.sin(this.frameCount * 0.1) * 0.5;
            
            // Сбор
            if (this.checkCollision(this.player, flower)) {
                this.flowers.splice(index, 1);
                this.gameState.flowers++;
                this.gameState.score += 50;
                this.gameState.combo += 2;
                this.updateUI();
                
                // Эффект сбора
                this.createFlowerEffect(flower.x + flower.width / 2, flower.y + flower.height / 2);
                this.showFlowerPopup();
                
                // Проверка победы
                if (this.gameState.flowers >= 5 && !this.gameState.win) {
                    this.win();
                }
            }
            
            // Удаление
            if (flower.x + flower.width < 0) {
                this.flowers.splice(index, 1);
            }
        });
        
        // Обновление частиц
        this.particles.forEach((particle, index) => {
            particle.x += particle.vx;
            particle.y += particle.vy;
            particle.vy += 0.1; // гравитация
            particle.life--;
            
            if (particle.life <= 0) {
                this.particles.splice(index, 1);
            }
        });
        
        // Обновление эффектов
        this.effects.forEach((effect, index) => {
            effect.duration--;
            
            if (effect.duration <= 0) {
                this.effects.splice(index, 1);
            }
        });
    }
    
    draw() {
        const ctx = this.ctx;
        
        // Очистка
        ctx.clearRect(0, 0, CONFIG.CANVAS_WIDTH, CONFIG.CANVAS_HEIGHT);
        
        // Фон
        this.drawBackground();
        
        // Земля
        this.drawGround();
        
        // Облака
        this.drawClouds();
        
        // Препятствия
        this.obstacles.forEach(obstacle => {
            this.drawObstacle(obstacle);
        });
        
        // Цветы
        this.flowers.forEach(flower => {
            this.drawFlower(flower);
        });
        
        // Частицы
        this.particles.forEach(particle => {
            this.drawParticle(particle);
        });
        
        // Игрок
        this.drawPlayer();
        
        // Эффекты
        this.effects.forEach(effect => {
            this.drawEffect(effect);
        });
    }
    
    // ===== ОТРИСОВКА =====
    drawBackground() {
        const ctx = this.ctx;
        
        // Градиентное небо
        const gradient = ctx.createLinearGradient(0, 0, 0, CONFIG.CANVAS_HEIGHT);
        gradient.addColorStop(0, '#a8d8ff');
        gradient.addColorStop(0.5, '#6ca5d9');
        gradient.addColorStop(1, '#2c5282');
        
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, CONFIG.CANVAS_WIDTH, CONFIG.CANVAS_HEIGHT);
        
        // Солнце (квадратное)
        ctx.fillStyle = '#FFD700';
        ctx.fillRect(CONFIG.CANVAS_WIDTH - 120, 40, 80, 80);
    }
    
    drawGround() {
        const ctx = this.ctx;
        const groundHeight = 60;
        const groundY = CONFIG.CANVAS_HEIGHT - groundHeight;
        
        // Земля
        ctx.fillStyle = '#8B4513';
        ctx.fillRect(0, groundY, CONFIG.CANVAS_WIDTH, groundHeight);
        
        // Текстура земли
        if (this.textures.dirt) {
            const pattern = ctx.createPattern(this.textures.dirt, 'repeat');
            ctx.fillStyle = pattern;
            ctx.fillRect(0, groundY, CONFIG.CANVAS_WIDTH, groundHeight);
        }
        
        // Трава
        ctx.fillStyle = '#7CFC00';
        ctx.fillRect(0, groundY, CONFIG.CANVAS_WIDTH, 10);
        
        for (let i = 0; i < CONFIG.CANVAS_WIDTH; i += 20) {
            ctx.fillStyle = '#228B22';
            ctx.fillRect(i, groundY, 10, 5);
            ctx.fillRect(i + 10, groundY + 2, 10, 5);
        }
    }
    
    drawClouds() {
        const ctx = this.ctx;
        
        const clouds = [
            {x: (this.frameCount * 0.45) % (CONFIG.CANVAS_WIDTH + 300) - 150, y: 50},
            {x: (this.frameCount * 0.36) % (CONFIG.CANVAS_WIDTH + 400) - 200, y: 100},
            {x: (this.frameCount * 0.3) % (CONFIG.CANVAS_WIDTH + 500) - 250, y: 30}
        ];
        
        clouds.forEach(cloud => {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
            ctx.fillRect(cloud.x, cloud.y, 60, 20);
            ctx.fillRect(cloud.x + 10, cloud.y - 10, 40, 10);
            ctx.fillRect(cloud.x + 20, cloud.y - 20, 20, 10);
            
            ctx.strokeStyle = 'rgba(200, 200, 200, 0.5)';
            ctx.lineWidth = 2;
            ctx.strokeRect(cloud.x, cloud.y, 60, 20);
            ctx.strokeRect(cloud.x + 10, cloud.y - 10, 40, 10);
            ctx.strokeRect(cloud.x + 20, cloud.y - 20, 20, 10);
        });
    }
    
    drawObstacle(obstacle) {
        const ctx = this.ctx;
        
        let texture = this.textures.dirt;
        if (obstacle.type === 'stone') {
            texture = this.textures.stone;
        }
        
        if (texture) {
            const pattern = ctx.createPattern(texture, 'repeat');
            ctx.fillStyle = pattern;
            ctx.fillRect(obstacle.x, obstacle.y, obstacle.width, obstacle.height);
        } else {
            ctx.fillStyle = obstacle.color;
            ctx.fillRect(obstacle.x, obstacle.y, obstacle.width, obstacle.height);
            
            ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
            for (let i = 0; i < obstacle.width; i += 10) {
                for (let j = 0; j < obstacle.height; j += 10) {
                    if ((i + j) % 20 === 0) {
                        ctx.fillRect(obstacle.x + i, obstacle.y + j, 5, 5);
                    }
                }
            }
        }
        
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 2;
        ctx.strokeRect(obstacle.x, obstacle.y, obstacle.width, obstacle.height);
        
        ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
        ctx.fillRect(obstacle.x, obstacle.y + obstacle.height, obstacle.width, 5);
    }
    
    drawFlower(flower) {
        const ctx = this.ctx;
        
        if (this.textures.poppy) {
            ctx.drawImage(this.textures.poppy, flower.x, flower.y, flower.width, flower.height);
        } else {
            // Стебель
            ctx.fillStyle = '#228B22';
            ctx.fillRect(flower.x + 14, flower.y + 25, 2, 20);
            
            // Цветок
            ctx.fillStyle = '#FF0000';
            ctx.beginPath();
            ctx.arc(flower.x + 15, flower.y + 15, 10, 0, Math.PI * 2);
            ctx.fill();
            
            // Центр
            ctx.fillStyle = '#000000';
            ctx.beginPath();
            ctx.arc(flower.x + 15, flower.y + 15, 3, 0, Math.PI * 2);
            ctx.fill();
        }
        
        if (this.frameCount % 10 < 5) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
            ctx.beginPath();
            ctx.arc(flower.x + 5, flower.y + 5, 2, 0, Math.PI * 2);
            ctx.fill();
        }
    }
    
    drawPlayer() {
        const ctx = this.ctx;
        const headSize = CONFIG.PLAYER_HEAD_SIZE;
        const headX = this.player.x - (headSize - this.player.width) / 2;
        const headY = this.player.y - headSize + 20;
        
        // Тень
        ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
        ctx.beginPath();
        ctx.ellipse(
            this.player.x + this.player.width / 2,
            CONFIG.CANVAS_HEIGHT - 95,
            this.player.width / 1.5,
            10,
            0, 0, Math.PI * 2
        );
        ctx.fill();
        
        // Тело
        ctx.fillStyle = this.player.color;
        ctx.fillRect(this.player.x, this.player.y, this.player.width, this.player.height);
        
        // Руки
        ctx.fillStyle = '#2C5282';
        ctx.fillRect(this.player.x - 15, this.player.y + 10, 15, 60);
        ctx.fillRect(this.player.x + this.player.width, this.player.y + 10, 15, 60);
        
        // Ноги
        if (this.player.jumping) {
            ctx.fillStyle = '#1a365d';
            ctx.fillRect(this.player.x, this.player.y + this.player.height, 15, 30);
            ctx.fillRect(this.player.x + 25, this.player.y + this.player.height, 15, 30);
        }
        
        // Голова
        if (this.textures.sashaFace) {
            ctx.fillStyle = '#000000';
            ctx.fillRect(headX - 3, headY - 3, headSize + 6, headSize + 6);
            
            ctx.drawImage(
                this.textures.sashaFace,
                headX,
                headY,
                headSize,
                headSize
            );
        } else {
            ctx.fillStyle = '#FFB6C1';
            ctx.fillRect(headX, headY, headSize, headSize);
            
            ctx.fillStyle = '#4A90E2';
            ctx.fillRect(headX + 15, headY + 25, 10, 10);
            ctx.fillRect(headX + 35, headY + 25, 10, 10);
            
            ctx.strokeStyle = '#FF6B8B';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(headX + headSize/2, headY + 50, 15, 0.2, Math.PI - 0.2);
            ctx.stroke();
        }
        
        // Имя
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 18px "Press Start 2P"';
        ctx.textAlign = 'center';
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 3;
        ctx.strokeText('САША', this.player.x + this.player.width / 2, headY - 10);
        ctx.fillText('САША', this.player.x + this.player.width / 2, headY - 10);
    }
    
    drawParticle(particle) {
        const ctx = this.ctx;
        ctx.fillStyle = particle.color;
        ctx.globalAlpha = particle.life / 100;
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
    }
    
    drawEffect(effect) {
        const ctx = this.ctx;
        ctx.fillStyle = effect.color;
        ctx.font = `${effect.size}px "Press Start 2P"`;
        ctx.textAlign = 'center';
        ctx.fillText(effect.text, effect.x, effect.y);
    }
    
    // ===== ГЕНЕРАЦИЯ ОБЪЕКТОВ =====
    spawnObstacle() {
        const types = ['dirt', 'stone'];
        const type = types[Math.floor(Math.random() * types.length)];
        const heights = [40, 60, 80, 100];
        const height = heights[Math.floor(Math.random() * heights.length)];
        const widths = [50, 60];
        const width = widths[Math.floor(Math.random() * widths.length)];
        
        let color;
        switch(type) {
            case 'dirt': color = '#8B4513'; break;
            case 'stone': color = '#808080'; break;
            default: color = '#A0522D';
        }
        
        this.obstacles.push({
            x: CONFIG.CANVAS_WIDTH,
            y: CONFIG.CANVAS_HEIGHT - 60 - height,
            width: width,
            height: height,
            type: type,
            color: color
        });
    }
    
    spawnFlower() {
        this.flowers.push({
            x: CONFIG.CANVAS_WIDTH,
            y: CONFIG.CANVAS_HEIGHT - 100 + Math.sin(this.frameCount * 0.1) * 20,
            width: 32,
            height: 32
        });
    }
    
    // ===== ЭФФЕКТЫ =====
    createHitEffect(x, y) {
        for (let i = 0; i < 10; i++) {
            this.particles.push({
                x: x,
                y: y,
                vx: Math.random() * 8 - 4,
                vy: Math.random() * -8 - 2,
                size: Math.random() * 4 + 2,
                color: '#FF5555',
                life: 50
            });
        }
    }
    
    createFlowerEffect(x, y) {
        for (let i = 0; i < 8; i++) {
            this.particles.push({
                x: x,
                y: y,
                vx: Math.random() * 6 - 3,
                vy: Math.random() * -6 - 3,
                size: Math.random() * 3 + 2,
                color: '#FF69B4',
                life: 70
            });
        }
    }
    
    showCombo(combo) {
        const x = this.player.x + this.player.width / 2;
        const y = this.player.y - 50;
        
        this.effects.push({
            x: x,
            y: y,
            text: `x${combo} COMBO!`,
            color: '#FFD700',
            size: 24,
            duration: 60
        });
    }
    
    showFlowerPopup() {
        const display = document.getElementById('flower-popup');
        display.textContent = '+1 🌹';
        display.style.left = `${this.player.x + 50}px`;
        display.style.top = `${this.player.y - 30}px`;
        display.style.opacity = '1';
        
        setTimeout(() => {
            display.style.opacity = '0';
        }, 1000);
    }
    
    // ===== КОНЕЦ ИГРЫ =====
    gameOver() {
        this.gameState.running = false;
        this.gameState.gameOver = true;
        
        if (this.gameLoopRunning) {
            cancelAnimationFrame(this.animationFrameId);
            this.gameLoopRunning = false;
        }
        
        clearInterval(this.gameTimer);
        this.pauseMusic();
        
        setTimeout(() => {
            if (confirm(`Игра окончена!\n\nСчёт: ${this.gameState.score}\nСобрано цветов: ${this.gameState.flowers}\nВремя: ${this.formatTime(this.gameState.time)}\n\nНачать заново?`)) {
                this.startGame();
            } else {
                this.goToMenu();
            }
        }, 500);
    }
    
    win() {
        this.gameState.win = true;
        this.gameState.running = false;
        
        if (this.gameLoopRunning) {
            cancelAnimationFrame(this.animationFrameId);
            this.gameLoopRunning = false;
        }
        
        clearInterval(this.gameTimer);
        
        this.obstacles = [];
        this.flowers = [];
        
        this.player.running = true;
        
        const animateRun = () => {
            this.player.x += 5;
            this.draw();
            
            if (this.player.x < CONFIG.CANVAS_WIDTH - 300) {
                requestAnimationFrame(animateRun);
            } else {
                setTimeout(() => {
                    this.showMeetingScreen();
                }, 1000);
            }
        };
        
        animateRun();
    }
    
    showMeetingScreen() {
        const youFace = document.getElementById('you-face');
        
        if (this.textures.youFace) {
            youFace.src = this.textures.youFace.src;
        }
        
        const yourName = document.getElementById('your-name');
        yourName.textContent = 'Алина';
        
        document.querySelectorAll('.screen').forEach(screen => {
            screen.classList.remove('active');
        });
        document.getElementById('meet-screen').classList.add('active');
        
        this.playMusic('fon');
    }
    
    showYesScreen() {
        this.createPhotoAlbum();
        this.createLoveLetter();
        
        document.querySelectorAll('.screen').forEach(screen => {
            screen.classList.remove('active');
        });
        document.getElementById('yes-screen').classList.add('active');
        
        this.playMusic('fon');
        
        setTimeout(() => {
            this.startFireworks(3000);
        }, 500);
    }
    
    createPhotoAlbum() {
        console.log("Создание фотоальбома, фото:", this.photos.length);
        
        // Обновляем фото в письме
        const loveGrid = document.getElementById('love-photos-grid');
        if (loveGrid) {
            loveGrid.innerHTML = '';
            
            this.photos.forEach((photo, index) => {
                const img = document.createElement('img');
                img.src = photo.src || photo.toDataURL();
                img.alt = `Фоточка ${index + 1}`;
                img.title = `Фоточка ${index + 1} ❤️`;
                
                img.onclick = () => this.showPhotoModal(photo);
                
                loveGrid.appendChild(img);
                console.log(`Добавлено фото ${index + 1} в альбом`);
            });
            
            // Если фото меньше 4, добавляем заглушки
            const needed = 4 - this.photos.length;
            for (let i = 0; i < needed; i++) {
                const placeholder = document.createElement('div');
                placeholder.innerHTML = `
                    <div style="width:100%;height:180px;background:linear-gradient(45deg,#ff6b8b,#ff8e53);
                              border-radius:15px;display:flex;align-items:center;justify-content:center;
                              color:white;font-size:40px;border:5px solid white;">
                        ❤️
                    </div>
                `;
                loveGrid.appendChild(placeholder);
            }
        } else {
            console.error("Элемент love-photos-grid не найден!");
        }
    }
    
    showPhotoModal(photo) {
        const modal = document.createElement('div');
        modal.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background: rgba(0,0,0,0.9);
            display: flex;
            justify-content: center;
            align-items: center;
            z-index: 9999;
            cursor: pointer;
        `;
        
        const img = document.createElement('img');
        img.src = photo.src || photo.toDataURL();
        img.style.cssText = `
            max-width: 90%;
            max-height: 90%;
            border: 5px solid #ff6b8b;
            border-radius: 10px;
            box-shadow: 0 0 50px rgba(255,107,139,0.5);
        `;
        
        modal.appendChild(img);
        modal.onclick = () => modal.remove();
        
        document.body.appendChild(modal);
    }
    
    createLoveLetter() {
        const letterContent = document.getElementById('letter-content');
        const signatureName = document.getElementById('signature-name');
        
        const letter = `
            <p>Дорогой Саша,</p>
            <p>В этот праздник я хочу чтобы ты помнил о том, как много ты для меня значишь.</p>
            <p>Что каждый день с тобой приносит мне радость и как я счастлива что мы нашли друг друга.</p>
            <p>Когда то я и подумать не могла о том что у меня будут настолько доверительные отношения, но вот мы здесь и ты не представляешь как я рада.</p>
            <p>Спасибо тебе за все, за поддержку, которую ты мне ежедневно оказываешь, за заботу обо мне, за твою ко мне любовь, да и просто за то что ты есть.</p>
            <p>Вообщем я хочу чтобы у нас было то самое долго и счастливо не смотря на все испытания.</p>
            <p>Что в конце концов мы будем жить свою крутую, насыщенную жизнь и все будет эщкере.</p>
            <p>С праздником нас!!</p>
            <p>Люблю тебя больше всех звёзд на небе.</p>
        `;
        
        letterContent.innerHTML = letter;
        signatureName.textContent = 'Всегда твоя, Алина';
    }
    
    startFireworks(duration) {
        const container = document.getElementById('fireworks-container');
        
        for (let i = 0; i < 20; i++) {
            setTimeout(() => {
                const firework = document.createElement('div');
                firework.className = 'firework';
                firework.style.left = `${Math.random() * 100}%`;
                firework.style.top = `${Math.random() * 100}%`;
                firework.style.background = `hsla(${Math.random() * 360}, 100%, 60%, 0.9)`;
                container.appendChild(firework);
                
                setTimeout(() => {
                    firework.remove();
                }, 2500);
            }, i * 150);
        }
    }
    
    // ===== ОБРАБОТКА КНОПКИ "НЕТ" =====
    handleNoButton(e) {
        const messages = [
            "Подумай ещё раз!",
            "Точно нет?",
            "Может, передумаешь?",
            "ДА — лучший выбор!",
            "Ой, не торопись!",
            "Нажми ДА, там сюрприз!",
            "Я знаю, ты скажешь ДА!",
            "Давай ещё раз подумаем... ",
            "Нет? Серьёзно?",
        ];
        
        const hint = document.getElementById('dialogue-hint');
        hint.textContent = messages[Math.floor(Math.random() * messages.length)];
        
        const btn = e.target.closest('.dialog-btn');
        if (!btn || !btn.classList.contains('btn-no')) return;
        
        const container = document.getElementById('dialog-options');
        
        if (btn.style.position !== 'absolute') {
            btn.style.position = 'absolute';
        }
        
        const containerRect = container.getBoundingClientRect();
        const btnRect = btn.getBoundingClientRect();
        
        const maxX = Math.max(0, containerRect.width - btnRect.width - 20);
        const maxY = Math.max(0, containerRect.height - btnRect.height - 20);
        
        const randomX = Math.min(maxX, Math.random() * maxX);
        const randomY = Math.min(maxY, Math.random() * maxY);
        
        btn.style.left = `${randomX}px`;
        btn.style.top = `${randomY}px`;
        
        const scale = 0.7 + Math.random() * 0.3;
        const rotate = Math.random() * 30 - 15;
        btn.style.transform = `scale(${scale}) rotate(${rotate}deg)`;
    }
    
    // ===== ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ =====
    checkCollision(rect1, rect2) {
        return rect1.x < rect2.x + rect2.width &&
               rect1.x + rect1.width > rect2.x &&
               rect1.y < rect2.y + rect2.height &&
               rect1.y + rect1.height > rect2.y;
    }
    
    updateUI() {
        document.getElementById('flowers').textContent = 
            `${this.gameState.flowers}/5`;
        document.getElementById('lives').textContent = 
            this.gameState.lives;
        document.getElementById('score').textContent = 
            this.gameState.score;
    }
    
    handleKeyDown(e) {
        if (!this.gameState.running || this.gameState.pause) return;
        
        switch(e.code) {
            case 'Space':
            case 'ArrowUp':
                if (!this.player.jumping) {
                    this.player.jumping = true;
                    this.player.vy = CONFIG.JUMP_FORCE;
                    this.createJumpEffect();
                }
                e.preventDefault();
                break;
                
            case 'Escape':
                this.togglePause();
                break;
        }
    }
    
    handleKeyUp(e) {}
    
    createJumpEffect() {
        for (let i = 0; i < 5; i++) {
            setTimeout(() => {
                this.particles.push({
                    x: this.player.x + this.player.width / 2,
                    y: CONFIG.CANVAS_HEIGHT - 95,
                    vx: Math.random() * 6 - 3,
                    vy: Math.random() * -2 - 1,
                    size: Math.random() * 3 + 2,
                    color: '#8B4513',
                    life: 30
                });
            }, i * 50);
        }
    }
    
    toggleMusic() {
        const btn = document.getElementById('music-toggle');
        
        if (!this.musicFon.paused || !this.musicPlay.paused) {
            this.pauseMusic();
            btn.innerHTML = '<i class="fas fa-music"></i> Включить музыку';
        } else {
            this.resumeMusic();
            btn.innerHTML = '<i class="fas fa-volume-mute"></i> Выключить музыку';
        }
    }

        startFireworks(duration) {
        const container = document.getElementById('fireworks-container');
        if (!container) return;
        
        // Очищаем контейнер
        container.innerHTML = '';
        
        // Создаем частицы для фейерверков
        const particles = [];
        const particleCount = 100; // Количество частиц
        
        for (let i = 0; i < particleCount; i++) {
            const particle = document.createElement('div');
            particle.className = 'firework-particle';
            
            // Случайное положение
            const x = Math.random() * 100;
            const y = Math.random() * 100;
            
            // Случайный цвет
            const hue = Math.random() * 360;
            
            // Случайное направление и скорость
            const angle = Math.random() * Math.PI * 2;
            const speed = 2 + Math.random() * 3;
            const vx = Math.cos(angle) * speed;
            const vy = Math.sin(angle) * speed - 1; // Немного вверх
            
            particle.style.cssText = `
                position: absolute;
                left: ${x}%;
                top: ${y}%;
                width: 6px;
                height: 6px;
                background: hsla(${hue}, 100%, 60%, 0.9);
                border-radius: 50%;
                box-shadow: 0 0 15px hsla(${hue}, 100%, 70%, 0.8);
                transform: translate(-50%, -50%);
                pointer-events: none;
                z-index: 1000;
                transition: all 0.05s linear;
            `;
            
            container.appendChild(particle);
            
            // Сохраняем данные частицы
            particles.push({
                element: particle,
                x: x,
                y: y,
                vx: vx,
                vy: vy,
                life: 100,
                maxLife: 100,
                hue: hue
            });
        }
        
        // Анимация
        let startTime = Date.now();
        
        const animateFireworks = () => {
            const elapsed = Date.now() - startTime;
            const progress = elapsed / duration;
            
            if (progress >= 1) {
                // Удаляем все частицы
                particles.forEach(p => p.element.remove());
                return;
            }
            
            // Обновляем каждую частицу
            particles.forEach(p => {
                // Движение
                p.x += p.vx * 0.1;
                p.y += p.vy * 0.1;
                
                // Замедление
                p.vx *= 0.99;
                p.vy *= 0.99;
                
                // Гравитация
                p.vy += 0.05;
                
                // Уменьшаем жизнь
                p.life -= 0.5;
                
                // Обновляем стили
                const opacity = p.life / 100 * 0.9;
                const size = p.life / 100 * 8;
                
                p.element.style.left = `${p.x}%`;
                p.element.style.top = `${p.y}%`;
                p.element.style.width = `${size}px`;
                p.element.style.height = `${size}px`;
                p.element.style.background = `hsla(${p.hue}, 100%, 60%, ${opacity})`;
                p.element.style.boxShadow = `0 0 ${15 + (1 - opacity) * 20}px hsla(${p.hue}, 100%, 70%, ${opacity})`;
            });
            
            requestAnimationFrame(animateFireworks);
        };
        
        animateFireworks();
    }

    cleanup() {
        cancelAnimationFrame(this.animationFrameId);
        clearInterval(this.gameTimer);
        clearInterval(this.meetingTimer);
        this.pauseMusic();
        this.gameLoopRunning = false;
        this.animationFrameId = null;
    }

        // ===== ПРИНУДИТЕЛЬНЫЙ ЗАПУСК МУЗЫКИ =====
    forcePlayMusic() {
        console.log("Принудительный запуск музыки...");
        
        // Останавливаем всё
        if (this.musicFon) this.musicFon.pause();
        if (this.musicPlay) this.musicPlay.pause();
        
        // Определяем какой экран активен
        const isGameActive = document.getElementById('game-screen').classList.contains('active');
        const musicToPlay = isGameActive ? this.musicPlay : this.musicFon;
        
        if (musicToPlay) {
            musicToPlay.currentTime = 0;
            const playPromise = musicToPlay.play();
            
            if (playPromise !== undefined) {
                playPromise
                    .then(() => {
                        console.log(`✅ Музыка ЗАИГРАЛА на экране ${isGameActive ? 'игры' : 'меню'}`);
                    })
                    .catch(error => {
                        console.log("❌ Ошибка воспроизведения:", error);
                        console.log("Ждем клик пользователя...");
                        
                        // Если не получилось, ждем клик
                        const startMusicOnClick = () => {
                            musicToPlay.play()
                                .then(() => console.log("✅ Музыка запустилась после клика"))
                                .catch(e => console.log("❌ Всё еще не работает:", e));
                            document.removeEventListener('click', startMusicOnClick);
                        };
                        document.addEventListener('click', startMusicOnClick, { once: true });
                    });
            }
        }
    }
}

// ===== ЗАПУСК ИГРЫ =====
window.addEventListener('DOMContentLoaded', () => {
    console.log("Запуск Minecraft Valentine...");
    window.game = new ValentineGame();
});
