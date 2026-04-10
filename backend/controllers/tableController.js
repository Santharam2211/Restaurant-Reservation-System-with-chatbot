import Table from '../models/Table.js';
import { extractImageUrl } from '../utils/imageUtils.js';

export const getTablesByRestaurant = async (req, res) => {
  try {
    const tables = await Table.find({ restaurant: req.params.restaurantId });
    res.json(tables);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const createTable = async (req, res) => {
  try {
    const { restaurant, tableNumber, capacity, type, pricePerHour, image } = req.body;
    
    // Use image URL from request body if provided, otherwise use uploaded file
    const imageUrl = image ? extractImageUrl(image) : (req.file ? `/uploads/tables/${req.file.filename}` : '');

    const table = await Table.create({
      restaurant,
      tableNumber,
      capacity,
      image: imageUrl,
      type,
      pricePerHour,
    });

    res.status(201).json(table);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const updateTable = async (req, res) => {
  try {
    const table = await Table.findById(req.params.id);

    if (table) {
      table.tableNumber = req.body.tableNumber || table.tableNumber;
      table.capacity = req.body.capacity || table.capacity;
      table.type = req.body.type || table.type;
      table.status = req.body.status || table.status;
      table.pricePerHour = req.body.pricePerHour || table.pricePerHour;

      // Update image if provided in request body or uploaded file
      if (req.body.image) {
        table.image = extractImageUrl(req.body.image);
      } else if (req.file) {
        table.image = `/uploads/tables/${req.file.filename}`;
      }

      const updatedTable = await table.save();
      res.json(updatedTable);
    } else {
      res.status(404).json({ message: 'Table not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const deleteTable = async (req, res) => {
  try {
    const table = await Table.findById(req.params.id);

    if (table) {
      await Table.deleteOne({ _id: req.params.id });
      res.json({ message: 'Table removed' });
    } else {
      res.status(404).json({ message: 'Table not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
