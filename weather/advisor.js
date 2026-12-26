// Pure decision engine — no DOM, no network, no side effects.
function getAdvice(metrics = {}) {
    const temp = metrics.temperature ?? 20
    const wind = metrics.windSpeed ?? 0
    const uv = metrics.uvIndex ?? 0
    const rain = metrics.rainProbability ?? 0
    const humidity = metrics.humidity ?? 50
    const at = metrics.time ? `${metrics.time} — ` : ""

    const cards = []

    if (rain >= 60) {
        cards.push({
            icon: "☂",
            title: "Umbrella",
            text: `${at}${rain}% rain likely — carry an umbrella for your commute.`,
            tone: "warn"
        })
    } else if (rain >= 30) {
        cards.push({
            icon: "☁",
            title: "Rain possible",
            text: `${at}${rain}% chance of rain — a compact umbrella is smart.`,
            tone: "info"
        })
    }

    if (temp <= 2) {
        cards.push({ icon: "❄", title: "Heavy layers", text: `Freezing at ${temp}°C — coat, scarf and gloves.`, tone: "warn" })
    } else if (temp <= 10) {
        cards.push({ icon: "🧥", title: "Warm layers", text: `Chilly at ${temp}°C — a jacket and long sleeves.`, tone: "info" })
    } else if (temp <= 18) {
        cards.push({ icon: "🍂", title: "Light layer", text: `Cool at ${temp}°C — a light jacket or sweater.`, tone: "info" })
    } else if (temp >= 30) {
        cards.push({ icon: "☀", title: "Stay cool", text: `Hot at ${temp}°C — breathable clothes and plenty of water.`, tone: "warn" })
    } else if (temp >= 24) {
        cards.push({ icon: "😎", title: "Light clothes", text: `Warm at ${temp}°C — t-shirt weather.`, tone: "good" })
    } else {
        cards.push({ icon: "✓", title: "Comfortable", text: `Pleasant at ${temp}°C — a t-shirt or light shirt works.`, tone: "good" })
    }

    if (wind >= 35) {
        cards.push({ icon: "💨", title: "Strong wind", text: `${wind} km/h wind — secure loose items; skip the umbrella.`, tone: "warn" })
    } else if (wind >= 20) {
        cards.push({ icon: "🌬", title: "Breezy", text: `${wind} km/h wind — a windbreaker helps.`, tone: "info" })
    }

    if (uv >= 6) {
        cards.push({ icon: "🕶", title: "Sun protection", text: `UV index ${uv} — sunscreen and sunglasses.`, tone: "warn" })
    } else if (uv >= 3) {
        cards.push({ icon: "🧴", title: "Sunscreen", text: `UV index ${uv} — SPF if you're out for a while.`, tone: "info" })
    }

    if (humidity >= 80 && temp >= 20) {
        cards.push({ icon: "💧", title: "Humid", text: `${humidity}% humidity — muggy, choose breathable fabrics.`, tone: "info" })
    } else if (humidity <= 30) {
        cards.push({ icon: "💧", title: "Dry air", text: `${humidity}% humidity — moisturize and hydrate.`, tone: "info" })
    }

    if (cards.length === 1) {
        cards.push({ icon: "✓", title: "All clear", text: "No extra precautions needed for this hour.", tone: "good" })
    }

    return cards
}

if (typeof module !== "undefined") {
    module.exports = { getAdvice }
} else {
    window.getAdvice = getAdvice
}
