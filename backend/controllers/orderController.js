import Order from '../models/Order.js';
import Restaurant from '../models/Restaurant.js';

const generateOrderId = () => {
  return 'ORD' + Date.now() + Math.floor(Math.random() * 1000);
};

export const createOrder = async (req, res) => {
  try {
    const { restaurant, items, totalAmount, deliveryType, deliveryAddress, deliveryCoordinates, specialInstructions } = req.body;

    const orderId = generateOrderId();

    const orderData = {
      user: req.user._id,
      restaurant,
      orderId,
      items,
      totalAmount,
      deliveryType: deliveryType || 'dine-in',
    };

    // Only add optional fields if they have values
    if (deliveryAddress && deliveryAddress.trim()) {
      orderData.deliveryAddress = deliveryAddress;
    }
    
    if (specialInstructions && specialInstructions.trim()) {
      orderData.specialInstructions = specialInstructions;
    }

    // Add delivery coordinates if provided
    if (deliveryCoordinates && deliveryCoordinates.lat && deliveryCoordinates.lng) {
      orderData.deliveryCoordinates = deliveryCoordinates;
      orderData.deliveryLocationGeo = {
        type: 'Point',
        coordinates: [deliveryCoordinates.lng, deliveryCoordinates.lat]
      };
    }

    const order = await Order.create(orderData);

    const populatedOrder = await Order.findById(order._id)
      .populate('restaurant')
      .populate('user', 'name email phone');

    res.status(201).json(populatedOrder);
  } catch (error) {
    console.error('Create order error:', error);
    res.status(500).json({ message: error.message });
  }
};

export const getUserOrders = async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user._id })
      .populate('restaurant')
      .sort({ createdAt: -1 });

    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getAllOrders = async (req, res) => {
  try {
    let query = {};
    if (req.user && req.user.role === 'manager') {
      const managedRestaurants = await Restaurant.find({ manager: req.user._id }).select('_id');
      const restaurantIds = managedRestaurants.map(r => r._id);
      query = { restaurant: { $in: restaurantIds } };
    }

    const orders = await Order.find(query)
      .populate('restaurant')
      .populate('user', 'name email phone')
      .sort({ createdAt: -1 });

    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const updateOrderStatus = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);

    if (order) {
      order.status = req.body.status;
      const updatedOrder = await order.save();
      res.json(updatedOrder);
    } else {
      res.status(404).json({ message: 'Order not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getOrderById = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('restaurant')
      .populate('user', 'name email phone');

    if (order) {
      res.json(order);
    } else {
      res.status(404).json({ message: 'Order not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
