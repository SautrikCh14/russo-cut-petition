
require('dotenv').config()

const express = require('express')
const cors = require('cors')
const { Pool } = require('pg')
const rateLimit = require('express-rate-limit')

const app = express()

app.use(cors())
app.use(express.json())

const pool = new Pool({
  connectionString: process.env.DATABASE_URL
})

// Rate limiter: 20 signature attempts per IP every 15 minutes
const signatureLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    error: 'Too many attempts. Please try again after 15 minutes.'
  }
})

app.get('/', (req, res) => {
  res.send('Russo Cut Petition API is running!')
})

// Get total signatures
app.get('/api/signatures/count', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT COUNT(*) FROM signatures'
    )

    res.json({
      count: Number(result.rows[0].count)
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: 'Unable to fetch signatures' })
  }
})

// Check whether a device has already signed
app.get('/api/signatures/status/:deviceId', async (req, res) => {
  try {
    const { deviceId } = req.params

    const result = await pool.query(
      'SELECT EXISTS (SELECT 1 FROM signatures WHERE device_id = $1)',
      [deviceId]
    )

    res.json({
      signed: result.rows[0].exists
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: 'Unable to check signature status' })
  }
})

// Submit a signature
app.post('/api/signatures', signatureLimiter, async (req, res) => {
  try {
    const { name, deviceId } = req.body

    if (
      typeof name !== 'string' ||
      !name.trim() ||
      name.trim().length > 100
    ) {
      return res.status(400).json({ error: 'Enter a valid name' })
    }

    if (
      typeof deviceId !== 'string' ||
      !/^[a-f0-9-]{36}$/i.test(deviceId)
    ) {
      return res.status(400).json({ error: 'Invalid device ID' })
    }

    await pool.query(
      'INSERT INTO signatures (name, device_id) VALUES ($1, $2)',
      [name.trim(), deviceId]
    )

    res.status(201).json({
      message: 'Signature added successfully',
      signed: true
    })
  } catch (error) {
    if (error.code === '23505') {
      return res.status(409).json({
        error: 'This device has already signed the petition.',
        signed: true
      })
    }

    console.error(error)
    res.status(500).json({ error: 'Unable to save signature' })
  }
})

const PORT = process.env.PORT || 5000

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`)
})
