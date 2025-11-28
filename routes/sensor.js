import express from "express";
import pool from "../db/db.js";
const router = express.Router();

// ESP32 ยิงเข้ามาที่นี่
router.post("/data", async (req, res) => {
    const { device_id, dissolved_oxygen, ph, temperature, turbidity } = req.body;
    if (!device_id) return res.status(400).json({ msg: "Missing device_id" });
    
    try {
        // เช็คว่ามีอุปกรณ์นี้จริงไหม
        const check = await pool.query("SELECT * FROM devices WHERE device_id = $1", [device_id]);
        if (check.rows.length === 0) return res.status(404).json({ msg: "Device ID not registered" });

        await pool.query(
            "INSERT INTO water_quality (device_id, dissolved_oxygen, ph, temperature, turbidity) VALUES ($1, $2, $3, $4, $5)",
            [device_id, dissolved_oxygen, ph, temperature, turbidity]
        );
        console.log(`Received data for ${device_id}`);
        res.status(201).json({ msg: "Data Saved" });
    } catch (err) { res.status(500).json({ error: err.message }); }
});
export default router;