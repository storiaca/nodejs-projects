import express from 'express'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const app = express()
const PORT = 3000

app.use(express.json())
app.use(express.static(path.join(__dirname, 'public')))

// Simulated database of supermarket freezers
const freezers = {
  'store-101': { storeId: 'store-101', name: 'Downtown Market', tempC: -18, targetTempC: -18 },
  'store-102': { storeId: 'store-102', name: 'Westside Grocery', tempC: -20, targetTempC: -20 },
  'store-999': { storeId: 'store-999', name: 'Central Cold Storage', tempC: -22, targetTempC: -22 }
}

// Simulated logged-in manager (only authorized for store-101)
const currentUser = {
  id: 'mgr-01',
  name: 'Alex',
  assignedStoreId: 'store-101'
}

// GET freezer status by storeId (Vulnerable: no ownership check)
app.get('/api/freezer/:storeId', (req, res) => {
  const { storeId } = req.params
  const freezer = freezers[storeId]

  if (!freezer) {
    return res.status(404).json({ error: 'Freezer not found' })
  }

  res.json({ currentUser, freezer })
})

// POST update freezer temperature (Vulnerable: trusts storeId from URL/body)
app.post('/api/freezer/:storeId/temperature', (req, res) => {
  const { storeId } = req.params
  const { targetTempC } = req.body
  const freezer = freezers[storeId]

  if (!freezer) {
    return res.status(404).json({ error: 'Freezer not found' })
  }

  freezer.targetTempC = Number(targetTempC)
  freezer.tempC = Number(targetTempC)

  res.json({
    message: `Updated ${freezer.name} (${storeId}) to ${freezer.targetTempC}°C`,
    freezer
  })
})

app.listen(PORT, () => {
  console.log(`Freezer Dashboard running at http://localhost:${PORT}?storeId=store-101`)
})
