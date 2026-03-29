const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');

const app = express();
const PORT = 3002;

app.use(cors());
app.use(express.json());

const pool = new Pool({
    host: 'localhost',
    port: 5432,
    user: 'TU_USUARIO',
    password: 'TU_PASSWORD',
    database: 'practica_clientes'
});

// Crear tabla si no existe
(async () => {
    await pool.query(`
        CREATE TABLE IF NOT EXISTS clientes (
            rut VARCHAR(20) PRIMARY KEY,
            nombre VARCHAR(100) NOT NULL,
            edad INT NOT NULL
        )
    `);
})();

// -------------------- GET /clientes --------------------
app.get('/clientes', async (req, res) => {
    try {
        const { rut, edad, edadMin, edadMax, nombre } = req.query;
        let rows;

        if (rut) {
            const result = await pool.query('SELECT * FROM clientes WHERE rut=$1', [rut]);
            rows = result.rows;
            if (rows.length === 0) return res.status(404).json({ error: 'Cliente no existe' });
        } 
        else if (edad) {
            const result = await pool.query('SELECT * FROM clientes WHERE edad=$1', [edad]);
            rows = result.rows;
            if (rows.length === 0) return res.status(404).json({ error: 'No hay clientes con esa edad' });
        }
        else if (edadMin && edadMax) {
            const result = await pool.query('SELECT * FROM clientes WHERE edad BETWEEN $1 AND $2', [edadMin, edadMax]);
            rows = result.rows;
            if (rows.length === 0) return res.status(404).json({ error: 'No hay clientes en ese rango' });
        }
        else if (nombre) {
            const result = await pool.query('SELECT * FROM clientes WHERE nombre ILIKE $1', [nombre + '%']);
            rows = result.rows;
            if (rows.length === 0) return res.status(404).json({ error: 'No hay clientes que coincidan con ese nombre' });
        }
        else {
            const result = await pool.query('SELECT * FROM clientes ORDER BY nombre');
            rows = result.rows;
        }

        res.status(200).json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Error al obtener clientes' });
    }
});

// -------------------- POST /clientes --------------------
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
        if (err.code === '23505') return res.status(409).json({ error: 'RUT ya existe' });
        console.error(err);
        res.status(500).json({ error: 'Error al crear cliente' });
    }
});

// -------------------- DELETE /clientes/:rut --------------------
app.delete('/clientes/:rut', async (req, res) => {
    const { rut } = req.params;
    try {
        const result = await pool.query('DELETE FROM clientes WHERE rut=$1', [rut]);
        if (result.rowCount === 0) return res.status(404).json({ error: 'RUT no encontrado' });
        res.status(200).json({ message: 'Cliente eliminado' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Error al eliminar cliente' });
    }
});

// -------------------- DELETE /clientes?edad=xxx --------------------
app.delete('/clientes', async (req, res) => {
    const { edad, edadMin, edadMax } = req.query;

    try {
        let result;
        if (edad) {
            result = await pool.query('DELETE FROM clientes WHERE edad=$1 RETURNING nombre', [edad]);
        } else if (edadMin && edadMax) {
            result = await pool.query('DELETE FROM clientes WHERE edad BETWEEN $1 AND $2 RETURNING nombre', [edadMin, edadMax]);
        } else {
            return res.status(400).json({ error: 'Parámetros inválidos para DELETE' });
        }

        if (result.rowCount === 0) return res.status(404).json({ error: 'No hay clientes que cumplan con el criterio' });

        const nombres = result.rows.map(r => r.nombre);
        res.status(200).json({ message: 'Clientes eliminados', nombres });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Error al eliminar clientes' });
    }
});

// -------------------- PUT /clientes/:rut --------------------
app.put('/clientes/:rut', async (req, res) => {
    const { rut } = req.params;
    const { nombre } = req.body;
    if (!nombre) return res.status(400).json({ error: 'Nombre requerido' });

    try {
        const result = await pool.query('UPDATE clientes SET nombre=$1 WHERE rut=$2', [nombre, rut]);
        if (result.rowCount === 0) return res.status(404).json({ error: 'RUT no encontrado' });
        res.status(200).json({ message: 'Nombre actualizado' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Error al actualizar cliente' });
    }
});

app.listen(PORT, () => console.log(`Servidor corriendo en http://localhost:${PORT}`));

