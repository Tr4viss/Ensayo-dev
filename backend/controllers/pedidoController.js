const Pedido = require('../models/pedido');
const Usuario = require('../models/usuario');


exports.getPedidos = async (req, res) => {
  try {
    const pedidos = await Pedido.find()
      .populate('usuario', 'nombre apellido email')
      .populate('productos.producto', 'name price')
      .sort({ fecha: -1 });

    // Transformar los datos para la vista
    const allOrders = pedidos.map(pedido => {
      const products = pedido.productos.map(item => ({
        name: item.producto?.name || 'Producto no disponible',
        quantity: item.cantidad,
        price: item.producto?.price || 0
      }));

      const total = products.reduce((sum, p) => sum + (p.price * p.quantity), 0);

      return {
        id: pedido._id,
        status: pedido.estado || 'pending',
        customer: pedido.usuario ? 
          `${pedido.usuario.nombre || ''} ${pedido.usuario.apellido || ''}`.trim() || 'Cliente desconocido' : 
          'Cliente no registrado',
        date: pedido.fecha ? new Date(pedido.fecha).toLocaleDateString('es-CO') : 'Sin fecha',
        products,
        total
      };
    });

    res.render('admin/adminPedidos', { 
      title: 'Pedidos',
      allOrders 
    });

  } catch (error) {
    console.error('Error al obtener los pedidos:', error);
    res.status(500).render('error', { 
      message: 'Error al cargar los pedidos',
      error: error.message 
    });
  }
};

exports.getPedidoById = async (req, res) => {
  try {
    const pedido = await Pedido.findById(req.params.id)
      .populate('usuario')
      .populate('productos.producto');
      
    if (!pedido) return res.status(404).json({ error: 'Pedido no encontrado' });
    
    res.json(pedido);
  } catch (error) {
    res.status(500).json({ error: 'Error al obtener el pedido' });
  }
};

exports.createPedido = async (req, res) => {
  try {
    const nuevoPedido = await Pedido.create(req.body);
    res.status(201).json(nuevoPedido);
  } catch (error) {
    res.status(500).json({ error: 'Error al crear el pedido' });
  }
};

exports.updatePedido = async (req, res) => {
  try {
    const pedido = await Pedido.findByIdAndUpdate(
      req.params.id, 
      req.body, 
      { new: true }
    );
    
    if (!pedido) return res.status(404).json({ error: 'Pedido no encontrado' });
    
    res.json(pedido);
  } catch (error) {
    res.status(500).json({ error: 'Error al actualizar el pedido' });
  }
};

exports.deletePedido = async (req, res) => {
  try {
    const pedido = await Pedido.findByIdAndDelete(req.params.id);
    if (!pedido) return res.status(404).json({ error: 'Pedido no encontrado' });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Error al eliminar el pedido' });
  }
};