import express from "express"
import path from "node:path"
import { fileURLToPath } from "node:url"

const __dirname = path.dirname(fileURLToPath(import.meta.url))

const app = express()
const PORT = 8080
const START_TEMP = -18

// "Database" of supermarket freezers
const freezers = [
    { storeId: 1, city: "London", temp: START_TEMP },
    { storeId: 2, city: "Paris", temp: START_TEMP }
]

// Fake auth: every request is made by Tom, manager of the London store
app.use((req, res, next) => {
    req.user = { name: "Tom", storeId: 1, city: "London" }
    next()
})

app.use(express.static(path.join(__dirname, "public")))

app.get("/api/freezers", (req, res) => {
    res.json({ user: req.user, freezers })
})

app.get("/api/set-temp", (req, res) => {

    if (!req.user) {
        return res.status(401).json({ message: "401 Unauthorized: please log in" })
    }

    const storeId = Number(req.query.store)
    const temp = Number(req.query.temp)
    const freezer = freezers.find(freezer => freezer.storeId === storeId)

    if (!freezer || Number.isNaN(temp)) {
        return res.status(400).json({ message: "400 Bad Request: check store and temp" })
    }

/* Challenge:
    1. If freezer.storeId and user.storeId do not match, this function should exit.
       At the moment, that's not happening. Fix it with one word!

    When you're done:
    - Save with CMD/CTRL+S to rerun the app.
    - Alter the URL to test.

    (Hint: look at the conditional logic above!)
*/

    if (freezer.storeId !== req.user.storeId) {
        return res.status(403).json({ message: "403 Forbidden: not your store" })
    }

    // Freezer temp logic
    freezer.temp = temp
    res.json({ message: `200 OK: Store ${storeId} set to ${temp}°C` })
})

app.post("/api/reset", (req, res) => {
    freezers.forEach(freezer => freezer.temp = START_TEMP)
    res.json({ message: "Freezers reset", freezers })
})

app.listen(PORT, () => {
    console.log(`FreezerOps running on port ${PORT}`)
})


// http://localhost:8080/?store=2&temp=20