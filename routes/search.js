// routes/search.js – Global Search
const express = require('express');
const router  = express.Router();
const db      = require('../db');

router.get('/', async (req, res) => {
  const q = (req.query.q || '').trim();
  if (!q) return res.render('search', { title: 'Search', q: '', results: null });

  const like = `%${q}%`;
  try {
    const patients = await db.run(`
      SELECT 'Patient' AS type, u.full_name AS name, u.email,
             p.blood_type::text AS detail, p.contact_phone AS extra,
             '/patients' AS link
      FROM patients p JOIN users u ON p.user_id=u.user_id
      WHERE u.full_name ILIKE ? OR u.email ILIKE ? OR p.contact_phone ILIKE ?`,
      [like, like, like]);

    const doctors = await db.run(`
      SELECT 'Doctor' AS type, u.full_name AS name, u.email,
             d.specialization AS detail, d.hospital_affiliation AS extra,
             '/doctors' AS link
      FROM doctors d JOIN users u ON d.user_id=u.user_id
      WHERE u.full_name ILIKE ? OR d.specialization ILIKE ? OR d.hospital_affiliation ILIKE ?`,
      [like, like, like]);

    const appointments = await db.run(`
      SELECT 'Appointment' AS type,
             up.full_name || ' to ' || ud.full_name AS name,
             a.type AS email,
             a.status::text AS detail,
             TO_CHAR(a.appointment_datetime, 'YYYY-MM-DD HH24:MI') AS extra,
             '/appointments' AS link
      FROM appointments a
      JOIN patients p ON a.patient_id=p.patient_id
      JOIN users up   ON p.user_id=up.user_id
      JOIN doctors d  ON a.doctor_id=d.doctor_id
      JOIN users ud   ON d.user_id=ud.user_id
      WHERE up.full_name ILIKE ? OR ud.full_name ILIKE ? OR a.type ILIKE ? OR a.notes ILIKE ?`,
      [like, like, like, like]);

    const records = await db.run(`
      SELECT 'Medical Record' AS type,
             up.full_name AS name, r.diagnosis AS email,
             r.record_type::text AS detail,
             TO_CHAR(r.visit_date, 'YYYY-MM-DD') AS extra,
             '/records' AS link
      FROM medical_records r
      JOIN patients p ON r.patient_id=p.patient_id
      JOIN users up   ON p.user_id=up.user_id
      WHERE up.full_name ILIKE ? OR r.diagnosis ILIKE ? OR r.prescription ILIKE ?`,
      [like, like, like]);

    const users = await db.run(`
      SELECT 'User' AS type, full_name AS name, email,
             role::text AS detail, '' AS extra,
             '/users' AS link
      FROM users
      WHERE full_name ILIKE ? OR email ILIKE ?`,
      [like, like]);

    const results = [...patients, ...doctors, ...appointments, ...records, ...users];
    res.render('search', { title: `Search: "${q}"`, q, results });
  } catch (err) {
    console.error('Search error:', err.message);
    res.render('search', { title: 'Search', q, results: [], error: err.message });
  }
});

module.exports = router;