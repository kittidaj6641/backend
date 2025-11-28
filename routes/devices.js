import express from "express";
import pool from "../db/db.js";
import { verifyToken } from "../middleware/verifyToken.js";
const router = express.Router();

// เพิ่มอุปกรณ์ (User ใคร User มัน)
router.post("/add", verifyToken, async (req, res) => {
    const { deviceName, deviceId, location } = req.body;
    const userId = req.user.id;
    try {
        const check = await pool.query("SELECT * FROM devices WHERE device_id = $1", [deviceId]);
        if (check.rows.length > 0) return res.status(400).json({ msg: "Device ID นี้มีอยู่ในระบบแล้ว" });

        const result = await pool.query(
            "INSERT INTO devices (user_id, device_name, device_id, location) VALUES ($1, $2, $3, $4) RETURNING *",
            [userId, deviceName, deviceId, location]
        );
        res.status(201).json(result.rows[0]);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// ดึงอุปกรณ์ของฉัน พร้อมค่าน้ำล่าสุด
router.get("/my-devices", verifyToken, async (req, res) => {
    const userId = req.user.id;
    try {
        const result = await pool.query(`
            SELECT d.*, 
            (SELECT json_build_object('do', w.dissolved_oxygen, 'ph', w.ph, 'temp', w.temperature, 'turb', w.turbidity) 
             FROM water_quality w WHERE w.device_id = d.device_id ORDER BY w.recorded_at DESC LIMIT 1) as latest_data
            FROM devices d WHERE d.user_id = $1 ORDER BY d.id ASC
        `, [userId]);
        res.json(result.rows);
    } catch (err) { res.status(500).json({ error: err.message }); }
});

// ลบอุปกรณ์
router.delete("/:id", verifyToken, async (req, res) => {
    try {
        const result = await pool.query("DELETE FROM devices WHERE id = $1 AND user_id = $2 RETURNING *", [req.params.id, req.user.id]);
        if (result.rows.length === 0) return res.status(404).json({ msg: "ไม่พบอุปกรณ์" });
        res.json({ msg: "Deleted" });
    } catch (err) { res.status(500).json({ error: err.message }); }
});
export default router;