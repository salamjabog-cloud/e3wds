const express = require("express");
const axios = require("axios");

const app = express();

// === ТВОИ ДАННЫЕ ===
const BOT_TOKEN = "8564910811:AAEEfbpBadQ2Kjo4YCDsuT0bSB1xHinIZ1w";
const CHAT_ID = "-1003409329045"; // ID чата
// ==================

// Флаги стран для эмодзи
const countryFlags = {
    'RU': '🇷🇺', 'US': '🇺🇸', 'DE': '🇩🇪', 'FR': '🇫🇷', 'GB': '🇬🇧',
    'CN': '🇨🇳', 'JP': '🇯🇵', 'KR': '🇰🇷', 'BR': '🇧🇷', 'IN': '🇮🇳',
    'CA': '🇨🇦', 'AU': '🇦🇺', 'UA': '🇺🇦', 'BY': '🇧🇾', 'KZ': '🇰🇿',
    'TR': '🇹🇷', 'IT': '🇮🇹', 'ES': '🇪🇸', 'NL': '🇳🇱', 'PL': '🇵🇱'
};

// Функция для нормализации IP
function getClientIP(req) {
    // Пробуем получить реальный IP через заголовки прокси
    let ip = req.headers["x-forwarded-for"]?.split(',')[0]?.trim() || 
             req.headers["x-real-ip"] ||
             req.connection?.remoteAddress ||
             req.socket?.remoteAddress ||
             req.connection?.socket?.remoteAddress || 
             "не определён";

    // Убираем IPv6 префикс для локальных адресов
    if (ip === "::1" || ip === "::ffff:127.0.0.1") {
        return "127.0.0.1";
    }
    
    // Убираем IPv6 префикс если есть
    if (ip.includes('::ffff:')) {
        ip = ip.replace('::ffff:', '');
    }

    return ip;
}

// Функция для определения страны по IP
async function getCountryByIP(ip) {
    try {
        // Локальные IP не проверяем через API
        if (ip === "не определён" || ip === "127.0.0.1" || 
            ip.startsWith("192.168.") || ip.startsWith("10.") || 
            ip.startsWith("172.16.") || ip.startsWith("172.17.") ||
            ip.startsWith("172.18.") || ip.startsWith("172.19.") ||
            ip.startsWith("172.20.") || ip.startsWith("172.21.") ||
            ip.startsWith("172.22.") || ip.startsWith("172.23.") ||
            ip.startsWith("172.24.") || ip.startsWith("172.25.") ||
            ip.startsWith("172.26.") || ip.startsWith("172.27.") ||
            ip.startsWith("172.28.") || ip.startsWith("172.29.") ||
            ip.startsWith("172.30.") || ip.startsWith("172.31.")) {
            return { country: "Локальный", code: "🏠" };
        }
        
        const response = await axios.get(`http://ip-api.com/json/${ip}?fields=status,country,countryCode`);
        const data = response.data;
        
        if (data.status === "success") {
            return {
                country: data.country,
                code: data.countryCode
            };
        } else {
            return { country: "Неизвестно", code: "🌐" };
        }
    } catch (error) {
        console.error("Ошибка определения страны:", error);
        return { country: "Ошибка", code: "❓" };
    }
}

app.get("/", async (req, res) => {
    const ip = getClientIP(req);

    // Получаем данные о стране
    const countryData = await getCountryByIP(ip);
    const countryName = countryData.country;
    const countryCode = countryData.code;
    const flagEmoji = countryFlags[countryCode] || "🌐";

    // Формируем сообщение (весь текст жирный)
    const message = `<b>Новый заход на сайт!\n${countryName} ${flagEmoji} [${ip}]</b>`;

    try {
        // Отправляем в Telegram
        await axios.post(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
            chat_id: CHAT_ID,
            text: message,
            parse_mode: "HTML"
        });

        console.log(`Лог отправлен: ${countryName} - ${ip}`);
    } catch (error) {
        console.error("Ошибка отправки в Telegram:", error.response?.data || error.message);
    }

    res.send("Сайт работает");
});

// Обработчик ошибок
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).send('Что-то пошло не так!');
});

app.listen(3000, () => console.log("Сервер запущен на http://localhost:3000"));