const jsonServer = require('json-server');
const server = jsonServer.create();
const router = jsonServer.router('db.json');
const middlewares = jsonServer.defaults({
    static: './public'
});

// Usar middlewares por defecto (CORS, static, logger, etc.)
server.use(middlewares);
server.use(jsonServer.bodyParser);

// =============================================
// PATCH custom: Actualizar SOLO el estado
// PATCH /atracciones/:id/estado
// Body: { "estado": "activa" | "en mantenimiento" | "fuera de servicio" }
// =============================================
server.patch('/atracciones/:id/estado', (req, res) => {
    const id = req.params.id;
    const { estado } = req.body;

    const estadosValidos = ['activa', 'en mantenimiento', 'fuera de servicio'];
    if (!estado || !estadosValidos.includes(estado)) {
        return res.status(400).json({
            error: `Estado inválido. Debe ser uno de: ${estadosValidos.join(', ')}`
        });
    }

    const db = router.db; // Referencia a la base de datos (lowdb)
    const atraccion = db.get('atracciones').find({ id }).value();

    if (!atraccion) {
        return res.status(404).json({ error: 'Atracción no encontrada' });
    }

    // Actualizar SOLO el campo estado
    const actualizada = db.get('atracciones').find({ id }).assign({ estado }).write();

    res.status(200).json(actualizada);
});

server.use(router);

const PORT = 3000;
server.listen(PORT, () => {
    console.log(`JSON Server está corriendo con NodeJS en http://localhost:${PORT}`);
    console.log(`Archivos estáticos servidos desde la carpeta /public`);
    console.log(`Endpoint PATCH disponible: PATCH /atracciones/:id/estado`);
});
