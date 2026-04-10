import Hall from '../models/Hall.js';
import { extractImageUrl } from '../utils/imageUtils.js';

export const getHallsByRestaurant = async (req, res) => {
  try {
    const halls = await Hall.find({ restaurant: req.params.restaurantId });
    res.json(halls);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const createHall = async (req, res) => {
  try {
    const { restaurant, name, description, capacity, pricePerDay, amenities, type, image } = req.body;

    const normalizeAmenities = (rawAmenities) => {
      if (Array.isArray(rawAmenities)) return rawAmenities;
      if (typeof rawAmenities === 'string') {
        const trimmed = rawAmenities.trim();
        // If it's a JSON array string, parse it
        if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
          try {
            const parsed = JSON.parse(trimmed);
            return Array.isArray(parsed) ? parsed : [];
          } catch (_) {
            // fall through to comma-split
          }
        }
        // Fallback: treat as comma-separated list
        return trimmed
          .split(',')
          .map((a) => a.trim())
          .filter((a) => a.length > 0);
      }
      return [];
    };
    
    // Use image URL from request body if provided, otherwise use uploaded file
    const imageUrl = image ? extractImageUrl(image) : (req.file ? `/uploads/halls/${req.file.filename}` : '');

    const hall = await Hall.create({
      restaurant,
      name,
      description,
      image: imageUrl,
      capacity,
      pricePerDay,
      amenities: normalizeAmenities(amenities),
      type,
    });

    res.status(201).json(hall);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const updateHall = async (req, res) => {
  try {
    const hall = await Hall.findById(req.params.id);

    if (hall) {
      hall.name = req.body.name || hall.name;
      hall.description = req.body.description || hall.description;
      hall.capacity = req.body.capacity || hall.capacity;
      hall.pricePerDay = req.body.pricePerDay || hall.pricePerDay;
      hall.type = req.body.type || hall.type;
      hall.status = req.body.status || hall.status;

      if (req.body.amenities) {
        const normalizeAmenities = (rawAmenities) => {
          if (Array.isArray(rawAmenities)) return rawAmenities;
          if (typeof rawAmenities === 'string') {
            const trimmed = rawAmenities.trim();
            if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
              try {
                const parsed = JSON.parse(trimmed);
                return Array.isArray(parsed) ? parsed : [];
              } catch (_) {}
            }
            return trimmed
              .split(',')
              .map((a) => a.trim())
              .filter((a) => a.length > 0);
          }
          return [];
        };
        hall.amenities = normalizeAmenities(req.body.amenities);
      }

      // Update image if provided in request body or uploaded file
      if (req.body.image) {
        hall.image = extractImageUrl(req.body.image);
      } else if (req.file) {
        hall.image = `/uploads/halls/${req.file.filename}`;
      }

      const updatedHall = await hall.save();
      res.json(updatedHall);
    } else {
      res.status(404).json({ message: 'Hall not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const deleteHall = async (req, res) => {
  try {
    const hall = await Hall.findById(req.params.id);

    if (hall) {
      await Hall.deleteOne({ _id: req.params.id });
      res.json({ message: 'Hall removed' });
    } else {
      res.status(404).json({ message: 'Hall not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
