import express from "express";
import pool from "../db/db.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
const router = express.Router();

router.post("/register", async (req, res) => {
    const { name, email, password } = req.body;
    try {
        const check = await pool.query("SELECT * FROM users WHERE email = $1", [email]);
        if (check.rows.length > 0) return res.status(400).json({ msg: "Email นี้ถูกใช้งานแล้ว" });

        const hashedPass = await bcrypt.hash(password, 10);
        await pool.query("INSERT INTO users (name, email, password) VALUES ($1, $2, $3)", [name, email, hashedPass]);
        res.status(201).json({ msg: "สมัครสมาชิกสำเร็จ" });
    } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post("/login", async (req, res) => {
    const { email, password } = req.body;
    try {
        const user = await pool.query("SELECT * FROM users WHERE email = $1", [email]);
        if (user.rows.length === 0) return res.status(400).json({ msg: "ไม่พบผู้ใช้งาน" });

        const validPass = await bcrypt.compare(password, user.rows[0].password);
        if (!validPass) return res.status(400).json({ msg: "รหัสผ่านไม่ถูกต้อง" });

        const token = jwt.sign({ id: user.rows[0].id, email: user.rows[0].email, name: user.rows[0].name }, process.env.JWT_SECRET, { expiresIn: "7d" });
        res.json({ msg: "Success", token, user: { name: user.rows[0].name } });
    } catch (err) { res.status(500).json({ error: err.message }); }
});
export default router;