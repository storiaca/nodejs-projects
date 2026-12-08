const MIN_TEMP = -30
const MAX_TEMP = 30
const SWEEP = 120 // gauge runs from -120deg to +120deg

const freezersEl = document.getElementById("freezers")
const statusEl = document.getElementById("status")
const userEl = document.getElementById("user")
const storeLabelEl = document.getElementById("store-label")
const tempInput = document.getElementById("temp")
const controls = document.getElementById("controls")
const resetBtn = document.getElementById("reset")

let currentUser = null

// The page URL drives the action: /?store=1&temp=-10
const params = new URLSearchParams(window.location.search)

function getState(temp) {
    if (temp <= -10) return { cls: "ok", label: "OK" }
    if (temp < 10) return { cls: "warming", label: "WARMING" }
    return { cls: "defrost", label: "⚠ DEFROST" }
}

function tempToAngle(temp) {
    const clamped = Math.min(MAX_TEMP, Math.max(MIN_TEMP, temp))
    const ratio = (clamped - MIN_TEMP) / (MAX_TEMP - MIN_TEMP)
    return -SWEEP + ratio * SWEEP * 2
}

function tempToPercent(temp) {
    const clamped = Math.min(MAX_TEMP, Math.max(MIN_TEMP, temp))
    return ((clamped - MIN_TEMP) / (MAX_TEMP - MIN_TEMP)) * 100
}

function freezerHtml(freezer) {
    const isMine = currentUser && freezer.storeId === currentUser.storeId
    const state = getState(freezer.temp)
    return `
        <article class="freezer ${state.cls}" data-store="${freezer.storeId}">
            <h2>Store ${freezer.storeId} <span>· ${freezer.city}${isMine ? " (you)" : ""}</span></h2>
            <svg class="gauge" viewBox="0 0 120 92">
                <path class="gauge-track" d="M 21.9 82 A 44 44 0 1 1 98.1 82" />
                <path class="gauge-fill" d="M 21.9 82 A 44 44 0 1 1 98.1 82"
                      pathLength="100" stroke-dasharray="0 100" />
                <line class="gauge-needle" x1="60" y1="60" x2="60" y2="26"
                      style="transform: rotate(${-SWEEP}deg)" />
                <circle class="gauge-hub" cx="60" cy="60" r="4" />
            </svg>
            <div class="reading">${freezer.temp}°C</div>
            <div class="label">${state.label}</div>
        </article>
    `
}

function animateGauges(freezers) {
    // Wait a frame so the CSS transition runs from the start position
    requestAnimationFrame(() => {
        requestAnimationFrame(() => {
            freezers.forEach(freezer => {
                const card = freezersEl.querySelector(`[data-store="${freezer.storeId}"]`)
                card.querySelector(".gauge-needle").style.transform =
                    `rotate(${tempToAngle(freezer.temp)}deg)`
                card.querySelector(".gauge-fill")
                    .setAttribute("stroke-dasharray", `${tempToPercent(freezer.temp)} 100`)
            })
        })
    })
}

function showStatus(message, type = "") {
    statusEl.textContent = message
    statusEl.className = `status ${type}`
}

async function render() {
    const res = await fetch("/api/freezers")
    const { user, freezers } = await res.json()

    currentUser = user
    userEl.textContent = `${user.name} · ${user.city}`
    storeLabelEl.textContent = user.city

    const myFreezer = freezers.find(freezer => freezer.storeId === user.storeId)
    if (myFreezer && !params.has("temp")) tempInput.value = myFreezer.temp
    if (params.has("temp")) tempInput.value = params.get("temp")

    freezersEl.innerHTML = freezers.map(freezerHtml).join("")
    animateGauges(freezers)
}

async function applyUrlParams() {
    if (!params.has("store") && !params.has("temp")) return

    const query = new URLSearchParams({
        store: params.get("store") ?? "",
        temp: params.get("temp") ?? ""
    })

    try {
        const res = await fetch(`/api/set-temp?${query}`)
        const data = await res.json()
        showStatus(data.message, res.ok ? "success" : "error")
    } catch (err) {
        showStatus("Something went wrong talking to the server", "error")
    }
}

// The UI only ever sets YOUR store's freezer...
controls.addEventListener("submit", event => {
    event.preventDefault()
    if (!currentUser) return
    window.location.search = `?store=${currentUser.storeId}&temp=${tempInput.value}`
})

resetBtn.addEventListener("click", async () => {
    await fetch("/api/reset", { method: "POST" })
    window.location.href = "/"
})

async function init() {
    await applyUrlParams()
    await render()
}

init()
