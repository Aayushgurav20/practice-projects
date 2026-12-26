const HOURLY_FIELDS =
  "temperature_2m,precipitation_probability,wind_speed_10m,relative_humidity_2m,uv_index";

const API_URL =
  `https://api.open-meteo.com/v1/forecast?latitude=52.52&longitude=13.41&hourly=${HOURLY_FIELDS}`;

const GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search";
const CACHE_TTL_MS = 15 * 60 * 1000;
const DEBOUNCE_MS = 400;
const CHART_W = 600
const CHART_H = 170
const CHART_PAD = 18

const statusEl = document.getElementById("status");
const weatherEl = document.getElementById("weather");
const locationEl = document.getElementById("location");
const temperatureEl = document.getElementById("temperature");
const timeEl = document.getElementById("time");
const hourlyListEl = document.getElementById("hourly-list");
const searchFormEl = document.getElementById("search-form");
const inputEl = document.getElementById("city-input");
const suggestionsEl = document.getElementById("suggestions");
const chartEl = document.getElementById("chart");
const chartAreaEl = document.getElementById("chart-area");
const chartLineEl = document.getElementById("chart-line");
const chartCursorEl = document.getElementById("chart-cursor");
const chartDotEl = document.getElementById("chart-dot");
const chartReadoutEl = document.getElementById("chart-readout");
const adviceListEl = document.getElementById("advice-list");
const adviceTimeEl = document.getElementById("advice-time");

let cityLabel = "Berlin"
let suggestions = []
let activeIndex = -1
let geocodeController = null
let weatherController = null
let chartPoints = []
let pendingIndex = null
let chartRaf = 0

function cacheKey(lat, lon) {
    return `weather:v3:${lat},${lon}`
}

function forecastUrl(lat, lon) {
    return `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&hourly=${HOURLY_FIELDS}`
}

function readCache(key) {
    try {
        const entry = JSON.parse(localStorage.getItem(key))
        if (!entry || !entry.data || typeof entry.savedAt !== "number") return null

        if (Date.now() - entry.savedAt >= CACHE_TTL_MS) {
            localStorage.removeItem(key)
            return null
        }
        return entry.data
    } catch (error) {
        return null
    }
}

function writeCache(key, data) {
    try {
        localStorage.setItem(key, JSON.stringify({ data, savedAt: Date.now() }))
    } catch (error) {
        // Storage unavailable or full — caching is optional, so ignore
    }
}

function debounce(fn, delay) {
    let timer
    const debounced = (...args) => {
        clearTimeout(timer)
        timer = setTimeout(() => fn(...args), delay)
    }
    debounced.cancel = () => clearTimeout(timer)
    return debounced
}

async function loadWeather(lat, lon) {
    if (weatherController) weatherController.abort()
    weatherController = new AbortController()

    const key = cacheKey(lat, lon)
    try {
        const cachedData = readCache(key)
        if (cachedData) {
            renderWeather(cachedData)
            statusEl.textContent = "Loaded from cache"
            return
        }

        statusEl.textContent = "Wait Loading Weather"

        const response = await fetch(forecastUrl(lat, lon), { signal: weatherController.signal })
        if(!response.ok){
            throw new Error("Request filer to fetch weather from api")
        }
        const data = await response.json()
        writeCache(key, data)
        renderWeather(data)
        statusEl.textContent = ""
    }
    catch(error){
        if (error.name === "AbortError") return
        console.error(error);
        statusEl.textContent = "couldn't fetch weatehr as of catch error"

    };

}

function showChartPoint(index) {
    const p = chartPoints[index]
    if (!p) return
    chartCursorEl.setAttribute("x1", p.x)
    chartCursorEl.setAttribute("x2", p.x)
    chartDotEl.setAttribute("cx", p.x)
    chartDotEl.setAttribute("cy", p.y)
    chartReadoutEl.textContent = `${p.time.slice(11, 16)} · ${p.temp} ${p.unit} · ${p.rain}% rain`
}

function renderChart(times, temps, rain, unit) {
    const min = Math.min(...temps)
    const span = Math.max(Math.max(...temps) - min, 1)
    const usableW = CHART_W - CHART_PAD * 2
    const usableH = CHART_H - CHART_PAD * 2

    chartPoints = temps.map((temp, i) => ({
        x: CHART_PAD + (i / (temps.length - 1)) * usableW,
        y: CHART_H - CHART_PAD - ((temp - min) / span) * usableH,
        time: times[i],
        temp,
        rain: rain[i] ?? 0,
        unit
    }))

    const lineD = chartPoints.map((p, i, arr) => {
        if (i === 0) return `M ${p.x.toFixed(1)} ${p.y.toFixed(1)}`
        const cx = ((arr[i - 1].x + p.x) / 2).toFixed(1)
        return `C ${cx} ${arr[i - 1].y.toFixed(1)}, ${cx} ${p.y.toFixed(1)}, ${p.x.toFixed(1)} ${p.y.toFixed(1)}`
    }).join(" ")

    const first = chartPoints[0].x.toFixed(1)
    const last = chartPoints.at(-1).x.toFixed(1)
    chartLineEl.setAttribute("d", lineD)
    chartAreaEl.setAttribute("d", `${lineD} L ${last} ${CHART_H} L ${first} ${CHART_H} Z`)

    // Replay the finite draw-in animation on each new city
    chartLineEl.style.animation = "none"
    void chartLineEl.getBoundingClientRect()
    chartLineEl.style.animation = ""

    showChartPoint(0)
}

chartEl.addEventListener("pointermove", (event) => {
    const rect = chartEl.getBoundingClientRect()
    const ratio = ((event.clientX - rect.left) / rect.width) * CHART_W
    const usableW = CHART_W - CHART_PAD * 2
    const i = Math.round(((ratio - CHART_PAD) / usableW) * (chartPoints.length - 1))
    pendingIndex = Math.max(0, Math.min(chartPoints.length - 1, i))
    if (!chartRaf) {
        chartRaf = requestAnimationFrame(() => {
            chartRaf = 0
            showChartPoint(pendingIndex)
        })
    }
})

chartEl.addEventListener("pointerleave", () => showChartPoint(0))

function renderAdvice(data, start, hours) {
    // Use the 18:00 commute hour when it's inside the 24-hour window, else now
    let hourIndex = hours.findIndex(t => t.slice(11, 13) === "18")
    if (hourIndex < 0) hourIndex = 0
    const i = start + hourIndex

    const cards = window.getAdvice({
        temperature: data.hourly.temperature_2m?.[i],
        windSpeed: data.hourly.wind_speed_10m?.[i],
        uvIndex: data.hourly.uv_index?.[i],
        rainProbability: data.hourly.precipitation_probability?.[i],
        humidity: data.hourly.relative_humidity_2m?.[i],
        time: hours[hourIndex].slice(11, 16)
    })

    adviceTimeEl.textContent = hours[hourIndex].slice(11, 16)
    adviceListEl.innerHTML = ""

    cards.forEach((card, index) => {
        const item = document.createElement("div")
        item.className = `advice-item ${card.tone}`
        item.style.setProperty("--i", index)

        const icon = document.createElement("span")
        icon.className = "advice-icon"
        icon.textContent = card.icon

        const body = document.createElement("div")
        const title = document.createElement("strong")
        title.textContent = card.title
        const text = document.createElement("p")
        text.textContent = card.text
        body.append(title, text)

        item.append(icon, body)
        adviceListEl.appendChild(item)
    })
}

function renderWeather(data){
    const latitude = data.latitude
    const longitude = data.longitude
    const timezone = data.timezone
    const unit = data.hourly_units.temperature_2m
    const times = data.hourly.time
    const allTemps = data.hourly.temperature_2m
    const allRain = data.hourly.precipitation_probability || []

    // Start the 24-hour window at the current hour in the location's timezone
    const localNow = new Date(Date.now() + (data.utc_offset_seconds || 0) * 1000).toISOString().slice(0, 13)
    let start = times.findIndex(t => t.slice(0, 13) >= localNow)
    if (start < 0) start = 0

    const hours = times.slice(start, start + 24)
    const temp = allTemps.slice(start, start + 24)
    const rain = allRain.slice(start, start + 24)

    locationEl.textContent = cityLabel || `location ${latitude}, ${longitude}`
    temperatureEl.textContent = `${temp[0]} ${unit}`
    timeEl.textContent = `Time : ${hours[0]} (${timezone})`
    weatherEl.classList.remove("hidden")

    renderChart(hours, temp, rain, unit)
    renderAdvice(data, start, hours)

    hourlyListEl.innerHTML = ""
    const count = Math.min(12, hours.length)

    for(let i = 0; i < count; i++){
        const li = document.createElement("li")
        li.style.setProperty("--i", i)

        const hour = document.createElement("span")
        hour.className = "hour"
        hour.textContent = hours[i].slice(11, 16)

        const value = document.createElement("span")
        value.className = "hour-temp"
        value.textContent = `${temp[i]}${unit}`

        li.append(hour, value)
        hourlyListEl.appendChild(li)
    }
}

function closeSuggestions() {
    suggestionsEl.classList.add("hidden")
    inputEl.setAttribute("aria-expanded", "false")
    inputEl.removeAttribute("aria-activedescendant")
    activeIndex = -1
}

function renderSuggestions(list) {
    suggestions = list
    suggestionsEl.innerHTML = ""
    closeSuggestions()

    if (!list.length) return

    list.forEach((city, i) => {
        const li = document.createElement("li")
        li.className = "suggestion"
        li.id = `suggestion-${i}`
        li.setAttribute("role", "option")
        const region = city.admin1 ? `${city.admin1}, ` : ""
        li.textContent = `${city.name}, ${region}${city.country}`
        li.addEventListener("mousedown", (event) => {
            event.preventDefault()
            selectCity(city)
        })
        suggestionsEl.appendChild(li)
    })

    suggestionsEl.classList.remove("hidden")
    inputEl.setAttribute("aria-expanded", "true")
}

async function fetchSuggestions(query) {
    if (geocodeController) geocodeController.abort()
    geocodeController = new AbortController()

    try {
        const url = `${GEOCODING_URL}?name=${encodeURIComponent(query)}&count=6&language=en&format=json`
        const response = await fetch(url, { signal: geocodeController.signal })
        if (!response.ok) throw new Error("Geocoding request failed")
        const data = await response.json()
        renderSuggestions(data.results || [])
    } catch (error) {
        if (error.name === "AbortError") return
        console.error(error)
        renderSuggestions([])
    }
}

const debouncedSearch = debounce(fetchSuggestions, DEBOUNCE_MS)

function selectCity(city) {
    debouncedSearch.cancel()
    if (geocodeController) geocodeController.abort()
    cityLabel = `${city.name}, ${city.country}`
    inputEl.value = city.name
    closeSuggestions()
    loadWeather(city.latitude, city.longitude)
}

function highlight(items) {
    items.forEach((el, i) => el.classList.toggle("active", i === activeIndex))
    inputEl.setAttribute("aria-activedescendant", activeIndex >= 0 ? `suggestion-${activeIndex}` : "")
    items[activeIndex]?.scrollIntoView({ block: "nearest" })
}

inputEl.addEventListener("input", () => {
    const query = inputEl.value.trim()
    activeIndex = -1

    if (query.length < 2) {
        debouncedSearch.cancel()
        if (geocodeController) geocodeController.abort()
        renderSuggestions([])
        return
    }

    debouncedSearch(query)
})

inputEl.addEventListener("keydown", (event) => {
    const items = suggestionsEl.querySelectorAll(".suggestion")
    if (!items.length) return

    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault()
        const step = event.key === "ArrowDown" ? 1 : -1
        activeIndex = (activeIndex + step + items.length) % items.length
        highlight(items)
    } else if (event.key === "Enter") {
        event.preventDefault()
        selectCity(suggestions[activeIndex >= 0 ? activeIndex : 0])
    } else if (event.key === "Escape") {
        closeSuggestions()
    }
})

inputEl.addEventListener("blur", closeSuggestions)

searchFormEl.addEventListener("submit", (event) => {
    event.preventDefault()
    const query = inputEl.value.trim()
    if (query.length < 2) return
    debouncedSearch.cancel()
    fetchSuggestions(query)
})

// Default to Berlin (matches API_URL above) until a city is chosen
const defaultUrl = new URL(API_URL)
loadWeather(defaultUrl.searchParams.get("latitude"), defaultUrl.searchParams.get("longitude"))
