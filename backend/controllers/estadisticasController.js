const Estadisticas = require('../models/estadisticas');
const Usuario = require('../models/usuario');
const Producto = require('../models/products');
const Pedido = require('../models/pedido');

// Controlador para obtener las estadísticas
const obtenerEstadisticas = async (req, res) => {
    try {
        // Total de usuarios
        const totalUsuarios = await Usuario.countDocuments();

        // Total de productos
        const totalProductos = await Producto.countDocuments();

        // Total de ventas
        const totalVentas = await Pedido.countDocuments();

        // Ingresos totales
        const ingresosTotales = await Pedido.aggregate([
            { $group: { _id: null, total: { $sum: "$total" } } }
        ]);
        const ingresos = ingresosTotales[0]?.total || 0;

        // Productos más vendidos (top 5)
        const productosMasVendidos = await Pedido.aggregate([
            { $unwind: "$productos" },
            { $group: { _id: "$productos.producto", cantidadVendida: { $sum: "$productos.cantidad" } } },
            { $sort: { cantidadVendida: -1 } },
            { $limit: 5 }
        ]).then(async (result) => {
            // Mapear para incluir el id y la cantidad
            return result.map(item => ({
                productoId: item._id,
                cantidadVendida: item.cantidadVendida
            }));
        });

        // Usuarios recientes (últimos 5)
        const usuariosRecientes = await Usuario.find({})
            .sort({ fechaRegistro: -1 })
            .limit(5)
            .select('_id fechaRegistro')
            .lean();

        // Ventas por mes (últimos 6 meses)
        const ventasPorMes = await Pedido.aggregate([
            {
                $group: {
                    _id: { $dateToString: { format: "%Y-%m", date: "$fecha" } },
                    total: { $sum: "$total" }
                }
            },
            { $sort: { _id: -1 } },
            { $limit: 6 }
        ]).then(result =>
            result.map(item => ({
                mes: item._id,
                total: item.total
            }))
        );

        // Construir objeto de estadísticas
        const estadisticas = {
            totalUsuarios,
            totalProductos,
            totalVentas,
            ingresosTotales: ingresos,
            productosMasVendidos,
            usuariosRecientes: usuariosRecientes.map(u => ({
                usuarioId: u._id,
                fechaRegistro: u.fechaRegistro
            })),
            ventasPorMes,
            fechaActualizacion: new Date()
        };

         // Renderizar la vista con los datos
         res.render('admin/adminEstadisticas', { 
            title: 'Estadísticas',
            estadisticas 
        });
        
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al obtener estadísticas', error });
    }
};

module.exports = {
    obtenerEstadisticas
};