import Menu from '../models/Menu.js';
import { extractImageUrl } from '../utils/imageUtils.js';

export const getMenuByRestaurant = async (req, res) => {
  try {
    const menu = await Menu.find({ restaurant: req.params.restaurantId });
    res.json(menu);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const createMenuItem = async (req, res) => {
  try {
    const { restaurant, name, description, price, category, isVeg, available, image } = req.body;
    
    // Use image URL from request body if provided, otherwise use uploaded file
    const imageUrl = image ? extractImageUrl(image) : (req.file ? `/uploads/menu/${req.file.filename}` : '');

    const menuItem = await Menu.create({
      restaurant,
      name,
      description,
      image: imageUrl,
      price,
      category,
      isVeg,
      available,
    });

    res.status(201).json(menuItem);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const updateMenuItem = async (req, res) => {
  try {
    const menuItem = await Menu.findById(req.params.id);

    if (menuItem) {
      menuItem.name = req.body.name || menuItem.name;
      menuItem.description = req.body.description || menuItem.description;
      menuItem.price = req.body.price || menuItem.price;
      menuItem.category = req.body.category || menuItem.category;
      menuItem.isVeg = req.body.isVeg !== undefined ? req.body.isVeg : menuItem.isVeg;
      menuItem.available = req.body.available !== undefined ? req.body.available : menuItem.available;

      // Update image if provided in request body or uploaded file
      if (req.body.image) {
        menuItem.image = extractImageUrl(req.body.image);
      } else if (req.file) {
        menuItem.image = `/uploads/menu/${req.file.filename}`;
      }

      const updatedMenuItem = await menuItem.save();
      res.json(updatedMenuItem);
    } else {
      res.status(404).json({ message: 'Menu item not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const deleteMenuItem = async (req, res) => {
  try {
    const menuItem = await Menu.findById(req.params.id);

    if (menuItem) {
      await Menu.deleteOne({ _id: req.params.id });
      res.json({ message: 'Menu item removed' });
    } else {
      res.status(404).json({ message: 'Menu item not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
