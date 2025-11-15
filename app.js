const CONFIG = {
    validCards: [
        { username: '2269727192', password: '455427' },
        { username: 'admin', password: '12345' },
        { username: '1234567890', password: '123456' },
        { username: '9876543210', password: '654321' }
    ],
    mikrotik: {
        ip: '213.244.94.117',
        username: 'admin',
        password: '102030',
        interface: 'OUT'
    },
    sessionDuration: 8 * 3600
};

const salesData = [
    { name: 'أحمد محمد', location: 'الرياض - حي الملقا' },
    { name: 'فاطمة علي', location: 'جدة - حي السلامة' },
    { name: 'عمر خالد', location: 'الدمام - حي الشاطئ' }
];

let cameraActive = false;
let scanRunning = false;
let currentUsername = '';

document.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => {
        document.getElementById('loadingScreen').classList.add('hidden');
    }, 600);
    loadSalesData();
});

function validateCard(username, password) {
    return CONFIG.validCards.find(c => c.username === username && c.password === password);
}

function handleManualLogin(e) {
    e.preventDefault();
    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value.trim();

    if (!username || !password) {
        showAlert('يرجى ملء جميع الحقول', 'error');
        return;
    }

    if (validateCard(username, password)) {
        currentUsername = username;
        showAlert('✓ دخول ناجح!', 'success');
        playSound(800, 0.2);
        triggerVibrate([100]);
        setTimeout(() => showSuccessPage(), 800);
    } else {
        showAlert('✗ الأرقام غير صحيحة', 'error');
        triggerShake();
        playSound(300, 0.3);
        triggerVibrate([100, 50, 100]);
        document.getElementById('password').value = '';
    }
}

function openCameraModal() {
    document.getElementById('cameraModal').classList.remove('hidden');
    startCamera();
}

function closeCameraModal() {
    stopCamera();
    document.getElementById('cameraModal').classList.add('hidden');
}

async function startCamera() {
    try {
        const stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } }
        });

        const video = document.getElementById('cameraVideo');
        video.srcObject = stream;
        cameraActive = true;
        scanRunning = true;
        performScan();
    } catch (err) {
        showAlert('❌ لا يمكن الوصول للكاميرا', 'error');
        closeCameraModal();
    }
}

function stopCamera() {
    cameraActive = false;
    scanRunning = false;
    const video = document.getElementById('cameraVideo');
    if (video.srcObject) {
        video.srcObject.getTracks().forEach(track => track.stop());
        video.srcObject = null;
    }
}

async function performScan() {
    if (!scanRunning || !cameraActive) return;

    const video = document.getElementById('cameraVideo');
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');

    if (video.readyState === video.HAVE_ENOUGH_DATA) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        ctx.drawImage(video, 0, 0);

        try {
            if (typeof Tesseract !== 'undefined') {
                const result = await Tesseract.recognize(canvas, 'eng+ara', { logger: () => {} });
                const text = result.data.text || '';
                const numbers = text.match(/\d+/g) || [];

                if (numbers.length >= 2) {
                    const username = numbers[0];
                    const password = numbers[1];

                    document.getElementById('username').value = username;
                    document.getElementById('password').value = password;

                    if (validateCard(username, password)) {
                        currentUsername = username;
                        document.getElementById('scanResult').classList.remove('hidden');
                        playSound(800, 0.2);
                        triggerVibrate([100]);

                        stopCamera();
                        setTimeout(() => {
                            closeCameraModal();
                            showSuccessPage();
                        }, 1000);
                        return;
                    } else {
                        document.getElementById('cameraStatus').textContent = '✗ بيانات غير صحيحة - حاول مجدداً';
                        document.getElementById('cameraStatus').style.color = '#FF5252';
                        playSound(300, 0.3);
                        triggerVibrate([100, 50, 100]);

                        setTimeout(() => {
                            document.getElementById('username').value = '';
                            document.getElementById('password').value = '';
                            document.getElementById('cameraStatus').textContent = 'جاري المسح... وجّه الكاميرا نحو الأرقام';
                            document.getElementById('cameraStatus').style.color = 'var(--text-sec)';
                        }, 1500);
                    }
                }
            }
        } catch (err) {
            console.log('OCR scanning...');
        }
    }

    if (scanRunning) {
        setTimeout(performScan, 800);
    }
}

function showSuccessPage() {
    document.getElementById('loginPage').classList.remove('active');
    document.getElementById('successPage').classList.add('active');
    document.getElementById('displayUsername').textContent = currentUsername;
    startTimer();
}

function startTimer() {
    let timeLeft = CONFIG.sessionDuration;
    const update = () => {
        const h = Math.floor(timeLeft / 3600);
        const m = Math.floor((timeLeft % 3600) / 60);
        const s = timeLeft % 60;

        const display = String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
        document.getElementById('timer').textContent = display;

        if (timeLeft > 0) {
            timeLeft--;
            setTimeout(update, 1000);
        }
    };
    update();
}

function goBack() {
    document.getElementById('successPage').classList.remove('active');
    document.getElementById('loginPage').classList.add('active');
    document.getElementById('username').value = '';
    document.getElementById('password').value = '';
}

function handleLogout() {
    if (confirm('هل تريد قطع الاتصال؟')) {
        window.location.reload();
    }
}

function openSales() {
    document.getElementById('salesModal').classList.remove('hidden');
}

function closeSales() {
    document.getElementById('salesModal').classList.add('hidden');
}

function loadSalesData() {
    const grid = document.getElementById('salesGrid');
    salesData.forEach(item => {
        const card = document.createElement('div');
        card.className = 'sales-item';
        card.innerHTML = `<h3>${item.name}</h3><p>${item.location}</p>`;
        grid.appendChild(card);
    });
}

function openWhatsApp() {
    window.open('https://wa.me/+966501234567', '_blank');
}

function showAlert(msg, type) {
    const alert = document.getElementById('alert');
    alert.textContent = msg;
    alert.className = 'alert ' + type;
    setTimeout(() => { alert.className = 'alert hidden'; }, 4000);
}

function triggerShake() {
    const form = document.querySelector('.form-card');
    form.style.animation = 'none';
    setTimeout(() => { form.style.animation = 'shake 0.5s ease'; }, 10);
}

function playSound(freq, volume) {
    try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.frequency.value = freq;
        osc.type = 'sine';
        gain.gain.setValueAtTime(volume, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.2);
        osc.start();
        osc.stop(ctx.currentTime + 0.2);
    } catch (e) {}
}

function triggerVibrate(pattern) {
    if (navigator.vibrate) navigator.vibrate(pattern);
}

const style = document.createElement('style');
style.textContent = `@keyframes shake { 0%, 100% { transform: translateX(0); } 25% { transform: translateX(-6px); } 75% { transform: translateX(6px); } }`;
document.head.appendChild(style);

console.log('%c ORANGE NET - Hotspot Professional Edition v1.0', 'color: #FF6600; font-size: 16px; font-weight: bold;');
