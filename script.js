class Arkanoid {
    constructor(canvasId, scoreId, livesId) {
        this.canvas = document.getElementById(canvasId);
        this.ctx = this.canvas.getContext('2d');
        this.scoreElement = document.getElementById(scoreId);
        this.livesElement = document.getElementById(livesId);

        this.width = this.canvas.width;
        this.height = this.canvas.height;

        // Состояние игры
        this.lives = 3;
        this.score = 0;
        this.gameState = 'ready'; // ready, playing, gameover, win

        // Платформа
        this.paddle = {
            x: this.width / 2 - 50,
            y: this.height - 40,
            width: 100,
            height: 10,
            speed: 8,
            color: '#0ff'
        };

        // Мяч
        this.ball = {
            x: this.paddle.x + this.paddle.width / 2,
            y: this.paddle.y - 10,
            radius: 5,
            speedX: 4,
            speedY: -4,
            onPaddle: true,
            color: '#fff'
        };

        // Кирпичи
        this.bricks = [];
        this.brickRows = 5;
        this.brickCols = 10;
        this.brickWidth = 70;
        this.brickHeight = 20;
        this.brickPadding = 5;
        this.brickOffsetTop = 50;
        this.brickOffsetLeft = 30;

        this.initBricks();

        // Управление
        this.leftPressed = false;
        this.rightPressed = false;
        this.spacePressed = false;

        // Привязка обработчиков
        this.handleKeyDown = this.handleKeyDown.bind(this);
        this.handleKeyUp = this.handleKeyUp.bind(this);
        this.handleMouseMove = this.handleMouseMove.bind(this);

        this.initEventListeners();
    }

    // Создание кирпичей
    initBricks() {
        for (let r = 0; r < this.brickRows; r++) {
            for (let c = 0; c < this.brickCols; c++) {
                let brickX = c * (this.brickWidth + this.brickPadding) + this.brickOffsetLeft;
                let brickY = r * (this.brickHeight + this.brickPadding) + this.brickOffsetTop;
                this.bricks.push({
                    x: brickX,
                    y: brickY,
                    width: this.brickWidth,
                    height: this.brickHeight,
                    status: 1,
                    color: `hsl(${r * 20}, 80%, 50%)` // разные цвета для рядов
                });
            }
        }
    }

    // Подписка на события
    initEventListeners() {
        window.addEventListener('keydown', this.handleKeyDown);
        window.addEventListener('keyup', this.handleKeyUp);
        this.canvas.addEventListener('mousemove', this.handleMouseMove);
    }

    // Клавиши вниз
    handleKeyDown(e) {
        if (e.key === 'ArrowLeft') this.leftPressed = true;
        if (e.key === 'ArrowRight') this.rightPressed = true;
        if (e.key === ' ') {
            e.preventDefault(); // предотвращаем скролл страницы
            this.spacePressed = true;
            if (this.gameState === 'ready') this.startGame();
        }
    }

    // Клавиши вверх
    handleKeyUp(e) {
        if (e.key === 'ArrowLeft') this.leftPressed = false;
        if (e.key === 'ArrowRight') this.rightPressed = false;
        if (e.key === ' ') this.spacePressed = false;
    }

    // Управление мышью (платформа следует за курсором)
    handleMouseMove(e) {
        const rect = this.canvas.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        let newX = mouseX - this.paddle.width / 2;
        if (newX < 0) newX = 0;
        if (newX > this.width - this.paddle.width) newX = this.width - this.paddle.width;
        this.paddle.x = newX;

        // Если мяч на платформе — двигаем его вместе с ней
        if (this.ball.onPaddle) {
            this.ball.x = this.paddle.x + this.paddle.width / 2;
        }
    }

    // Запуск игры (отрыв мяча от платформы)
    startGame() {
        if (this.gameState !== 'ready') return;
        this.gameState = 'playing';
        this.ball.onPaddle = false;
        this.ball.speedX = Math.random() > 0.5 ? 4 : -4; // случайное направление
        this.ball.speedY = -4;
    }

    // Основная логика обновления
    update() {
        if (this.gameState !== 'playing') return;

        // Движение платформы
        if (this.leftPressed) {
            this.paddle.x -= this.paddle.speed;
            if (this.paddle.x < 0) this.paddle.x = 0;
        }
        if (this.rightPressed) {
            this.paddle.x += this.paddle.speed;
            if (this.paddle.x > this.width - this.paddle.width) this.paddle.x = this.width - this.paddle.width;
        }

        // Движение мяча
        if (!this.ball.onPaddle) {
            this.ball.x += this.ball.speedX;
            this.ball.y += this.ball.speedY;
        }

        // Столкновения со стенами
        if (this.ball.x - this.ball.radius < 0) {
            this.ball.speedX = Math.abs(this.ball.speedX);
            this.ball.x = this.ball.radius;
        } else if (this.ball.x + this.ball.radius > this.width) {
            this.ball.speedX = -Math.abs(this.ball.speedX);
            this.ball.x = this.width - this.ball.radius;
        }

        if (this.ball.y - this.ball.radius < 0) {
            this.ball.speedY = Math.abs(this.ball.speedY);
            this.ball.y = this.ball.radius;
        } else if (this.ball.y + this.ball.radius > this.height) {
            // Мяч упал вниз
            this.lives--;
            this.updateLives();
            if (this.lives <= 0) {
                this.gameState = 'gameover';
            } else {
                this.resetBall();
            }
        }

        // Столкновение с платформой
        if (!this.ball.onPaddle &&
            this.ball.y + this.ball.radius > this.paddle.y &&
            this.ball.x > this.paddle.x &&
            this.ball.x < this.paddle.x + this.paddle.width &&
            this.ball.speedY > 0) {

            // Отскок от платформы с изменением угла в зависимости от места удара
            let hitPos = (this.ball.x - this.paddle.x) / this.paddle.width; // 0..1
            let angle = (hitPos - 0.5) * Math.PI / 3; // -30..30 градусов
            let speed = Math.sqrt(this.ball.speedX ** 2 + this.ball.speedY ** 2);
            this.ball.speedX = speed * Math.sin(angle);
            this.ball.speedY = -speed * Math.cos(angle);

            // Коррекция позиции, чтобы избежать залипания
            this.ball.y = this.paddle.y - this.ball.radius;
        }

        // Столкновение с кирпичами
        this.collideWithBricks();

        // Проверка победы (все кирпичи уничтожены)
        if (this.bricks.every(brick => brick.status === 0)) {
            this.gameState = 'win';
        }
    }

    // Обработка столкновений мяча с кирпичами
    collideWithBricks() {
        for (let i = 0; i < this.bricks.length; i++) {
            let brick = this.bricks[i];
            if (brick.status === 1) {
                // Проверка пересечения мяча с кирпичом
                if (this.ball.x + this.ball.radius > brick.x &&
                    this.ball.x - this.ball.radius < brick.x + brick.width &&
                    this.ball.y + this.ball.radius > brick.y &&
                    this.ball.y - this.ball.radius < brick.y + brick.height) {

                    // Увеличиваем счёт
                    this.score += 10;
                    this.updateScore();

                    // Уничтожаем кирпич
                    brick.status = 0;

                    // Определяем сторону столкновения (горизонталь / вертикаль)
                    let overlapLeft = this.ball.x + this.ball.radius - brick.x;
                    let overlapRight = brick.x + brick.width - (this.ball.x - this.ball.radius);
                    let overlapTop = this.ball.y + this.ball.radius - brick.y;
                    let overlapBottom = brick.y + brick.height - (this.ball.y - this.ball.radius);

                    let minX = Math.min(overlapLeft, overlapRight);
                    let minY = Math.min(overlapTop, overlapBottom);

                    if (minX < minY) {
                        // Горизонтальный удар
                        if (overlapLeft < overlapRight) {
                            this.ball.speedX = -Math.abs(this.ball.speedX);
                        } else {
                            this.ball.speedX = Math.abs(this.ball.speedX);
                        }
                    } else {
                        // Вертикальный удар
                        if (overlapTop < overlapBottom) {
                            this.ball.speedY = -Math.abs(this.ball.speedY);
                        } else {
                            this.ball.speedY = Math.abs(this.ball.speedY);
                        }
                    }

                    // После столкновения обрабатываем только один кирпич за кадр
                    break;
                }
            }
        }
    }

    // Сброс мяча на платформу после потери жизни
    resetBall() {
        this.ball.onPaddle = true;
        this.ball.x = this.paddle.x + this.paddle.width / 2;
        this.ball.y = this.paddle.y - this.ball.radius;
        this.ball.speedX = 4;
        this.ball.speedY = -4;
        this.gameState = 'ready';
    }

    // Обновление отображения счёта
    updateScore() {
        this.scoreElement.textContent = this.score;
    }

    // Обновление отображения жизней
    updateLives() {
        this.livesElement.textContent = this.lives;
    }

    // Отрисовка всех элементов
    draw() {
        this.ctx.clearRect(0, 0, this.width, this.height);

        // Платформа
        this.ctx.fillStyle = this.paddle.color;
        this.ctx.fillRect(this.paddle.x, this.paddle.y, this.paddle.width, this.paddle.height);

        // Мяч
        this.ctx.beginPath();
        this.ctx.arc(this.ball.x, this.ball.y, this.ball.radius, 0, Math.PI * 2);
        this.ctx.fillStyle = this.ball.color;
        this.ctx.fill();
        this.ctx.closePath();

        // Кирпичи
        for (let brick of this.bricks) {
            if (brick.status === 1) {
                this.ctx.fillStyle = brick.color;
                this.ctx.fillRect(brick.x, brick.y, brick.width, brick.height);
                this.ctx.strokeStyle = '#000';
                this.ctx.lineWidth = 2;
                this.ctx.strokeRect(brick.x, brick.y, brick.width, brick.height);
            }
        }

        // Сообщения состояния
        if (this.gameState === 'gameover') {
            this.ctx.fillStyle = 'rgba(0,0,0,0.7)';
            this.ctx.fillRect(0, 0, this.width, this.height);
            this.ctx.fillStyle = '#fff';
            this.ctx.font = '48px "Courier New", monospace';
            this.ctx.textAlign = 'center';
            this.ctx.fillText('GAME OVER', this.width / 2, this.height / 2);
        } else if (this.gameState === 'win') {
            this.ctx.fillStyle = 'rgba(0,0,0,0.7)';
            this.ctx.fillRect(0, 0, this.width, this.height);
            this.ctx.fillStyle = '#0ff';
            this.ctx.font = '48px "Courier New", monospace';
            this.ctx.textAlign = 'center';
            this.ctx.fillText('YOU WIN!', this.width / 2, this.height / 2);
        } else if (this.gameState === 'ready') {
            this.ctx.fillStyle = 'rgba(0,0,0,0.5)';
            this.ctx.fillRect(0, 0, this.width, this.height);
            this.ctx.fillStyle = '#fff';
            this.ctx.font = '24px "Courier New", monospace';
            this.ctx.textAlign = 'center';
            this.ctx.fillText('Press SPACE to start', this.width / 2, this.height / 2);
        }
    }

    // Игровой цикл
    loop() {
        this.update();
        this.draw();
        requestAnimationFrame(() => this.loop());
    }

    // Запуск игры
    start() {
        this.loop();
    }
}

// Инициализация после загрузки страницы
window.onload = () => {
    const game = new Arkanoid('gameCanvas', 'score', 'lives');
    game.start();
};