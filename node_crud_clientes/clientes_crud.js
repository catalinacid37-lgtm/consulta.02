const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json()); // Para leer JSON del frontend

// Conexión a PostgreSQL
const pool = new Pool({
    host: 'localhost',
    port: 5432,
      user: 'postgres',
password: 'bcibcibci',
    database: 'practica_clientes'
});

// GET todos los clientes
app.get('/clientes', async (req, res) => {
    try {
        const { rows } = await pool.query('SELECT * FROM clientes ORDER BY nombre');
        res.status(200).json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Error al obtener clientes' });
    }
});

// POST crear cliente
app.post('/clientes', async (req, res) => {
    const { rut, nombre, edad } = req.body;
    if (!rut || !nombre || !edad || isNaN(edad)) {
        return res.status(400).json({ error: 'Datos inválidos' });
    }

    try {
        await pool.query(
            'INSERT INTO clientes (rut, nombre, edad) VALUES ($1, $2, $3)',
            [rut, nombre, edad]
        );
        res.status(201).json({ message: 'Cliente creado' });
    } catch (err) {
        if (err.code === '23505') { // llave duplicada
            res.status(409).json({ error: 'RUT ya existe' });
        } else {
            console.error(err);
            res.status(500).json({ error: 'Error al crear cliente' });
        }
    }
});

// DELETE cliente por RUT
app.delete('/clientes/:rut', async (req, res) => {
    const { rut } = req.params;
    try {
        const result = await pool.query('DELETE FROM clientes WHERE rut = $1', [rut]);
        if (result.rowCount === 0) return res.status(404).json({ error: 'RUT no encontrado' });
        res.status(200).json({ message: 'Cliente eliminado' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Error al eliminar cliente' });
    }
});

// PUT actualizar nombre por RUT
app.put('/clientes/:rut', async (req, res) => {
    const { rut } = req.params;
    const { nombre } = req.body;
    if (!nombre) return res.status(400).json({ error: 'Nombre es requerido' });

    try {
        const result = await pool.query(
            'UPDATE clientes SET nombre = $1 WHERE rut = $2',
            [nombre, rut]
        );
        if (result.rowCount === 0) return res.status(404).json({ error: 'RUT no encontrado' });
        res.status(200).json({ message: 'Nombre actualizado' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Error al actualizar cliente' });
    }
});

app.listen(PORT, () => console.log(`Servidor corriendo en http://localhost:${PORT}`));
