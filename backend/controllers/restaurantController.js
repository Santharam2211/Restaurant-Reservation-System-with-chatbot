import Restaurant from '../models/Restaurant.js';
import Table from '../models/Table.js';
import Menu from '../models/Menu.js';
import Hall from '../models/Hall.js';
import Review from '../models/Review.js';
import { extractImageUrl } from '../utils/imageUtils.js';
import { analyzeSentiment } from '../utils/sentiment.js';

export const getAllRestaurants = async (req, res) => {
  try {
    let query = {};
    // If the user is a manager, only show restaurants assigned to them
    if (req.user && req.user.role === 'manager') {
      query = { manager: req.user._id };
    }
    const restaurants = await Restaurant.find(query);
    res.json(restaurants);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getRestaurantById = async (req, res) => {
  try {
    const restaurant = await Restaurant.findById(req.params.id);
    if (restaurant) {
      res.json(restaurant);
    } else {
      res.status(404).json({ message: 'Restaurant not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const createRestaurant = async (req, res) => {
  try {
    const { name, description, address, location, phone, cuisine, openingHours, image, manager, lat, lng } = req.body;
    
    // Validate required fields
    if (!name || !description || !address || !location || !phone) {
      return res.status(400).json({ message: 'Please provide all required fields' });
    }

    // Use image URL from request body if provided, otherwise use uploaded file
    const imageUrl = image ? extractImageUrl(image) : (req.file ? `/uploads/restaurants/${req.file.filename}` : '');

    const restaurantData = {
      name,
      description,
      image: imageUrl,
      address,
      location,
      phone,
      cuisine,
      openingHours,
      lat: Number(lat) || 0,
      lng: Number(lng) || 0,
      createdBy: req.user._id,
      manager: (manager && manager !== '') ? manager : req.user._id
    };

    const restaurant = await Restaurant.create(restaurantData);
    res.status(201).json(restaurant);
  } catch (error) {
    console.error('Create Restaurant Error:', error);
    res.status(500).json({ message: error.message });
  }
};

export const updateRestaurant = async (req, res) => {
  try {
    const restaurant = await Restaurant.findById(req.params.id);

    if (restaurant) {
      const { name, description, address, location, phone, cuisine, openingHours, image, manager, lat, lng, rating } = req.body;

      if (name !== undefined) restaurant.name = name;
      if (description !== undefined) restaurant.description = description;
      if (address !== undefined) restaurant.address = address;
      if (location !== undefined) restaurant.location = location;
      if (phone !== undefined) restaurant.phone = phone;
      if (cuisine !== undefined) restaurant.cuisine = cuisine;
      if (openingHours !== undefined) restaurant.openingHours = openingHours;
      if (rating !== undefined) restaurant.rating = rating;
      
      if (manager !== undefined) {
        restaurant.manager = (manager && manager !== '') ? manager : restaurant.manager;
      }
      
      if (lat !== undefined) restaurant.lat = Number(lat);
      if (lng !== undefined) restaurant.lng = Number(lng);

      // Update image if provided
      if (image) {
        restaurant.image = extractImageUrl(image);
      } else if (req.file) {
        restaurant.image = `/uploads/restaurants/${req.file.filename}`;
      }

      const updatedRestaurant = await restaurant.save();
      res.json(updatedRestaurant);
    } else {
      res.status(404).json({ message: 'Restaurant not found' });
    }
  } catch (error) {
    console.error('Update Restaurant Error:', error);
    res.status(500).json({ message: error.message });
  }
};

export const deleteRestaurant = async (req, res) => {
  try {
    const restaurant = await Restaurant.findById(req.params.id);

    if (restaurant) {
      await Restaurant.deleteOne({ _id: req.params.id });
      res.json({ message: 'Restaurant removed' });
    } else {
      res.status(404).json({ message: 'Restaurant not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getRestaurantDetails = async (req, res) => {
  try {
    const restaurant = await Restaurant.findById(req.params.id);
    const tables = await Table.find({ restaurant: req.params.id });
    const menu = await Menu.find({ restaurant: req.params.id });
    const halls = await Hall.find({ restaurant: req.params.id });
    const reviews = await Review.find({ restaurant: req.params.id }).populate('user', 'name');

    res.json({
      restaurant,
      tables,
      menu,
      halls,
      reviews
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const addReview = async (req, res) => {
  try {
    const { rating, comment, restaurantId } = req.body;
    const sentimentResult = analyzeSentiment(comment);
    const review = await Review.create({
      restaurant: restaurantId,
      user: req.user._id,
      rating,
      comment,
      sentiment: sentimentResult.label
    });

    // Update restaurant average rating
    const reviews = await Review.find({ restaurant: restaurantId });
    const avgRating = reviews.reduce((acc, item) => item.rating + acc, 0) / reviews.length;
    await Restaurant.findByIdAndUpdate(restaurantId, { rating: avgRating });

    res.status(201).json(review);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getRestaurantReviews = async (req, res) => {
  try {
    const reviews = await Review.find({ restaurant: req.params.id }).populate('user', 'name').sort({ createdAt: -1 });
    res.json(reviews);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/**
 * Search restaurants within a given radius using geospatial queries
 * Returns restaurants sorted by distance from the given coordinates
 */
export const searchNearbyRestaurants = async (req, res) => {
  try {
    const { lat, lng, radius = 10, searchTerm = '' } = req.query;
    
    if (!lat || !lng) {
      return res.status(400).json({ message: 'Latitude and longitude are required' });
    }
    
    const latitude = Number(lat);
    const longitude = Number(lng);
    const maxDistance = Number(radius) * 1000; // Convert km to meters
    
    if (isNaN(latitude) || isNaN(longitude) || isNaN(maxDistance)) {
      return res.status(400).json({ message: 'Invalid coordinates or radius' });
    }
    
    // Build base query
    let geoQuery = {
      locationGeo: {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [longitude, latitude] // GeoJSON: [lng, lat]
          },
          $maxDistance: maxDistance
        }
      }
    };
    
    // Add text search if searchTerm provided
    if (searchTerm.trim()) {
      const searchRegex = new RegExp(searchTerm.trim(), 'i');
      geoQuery = {
        $and: [
          {
            locationGeo: {
              $near: {
                $geometry: {
                  type: 'Point',
                  coordinates: [longitude, latitude]
                },
                $maxDistance: maxDistance
              }
            }
          },
          {
            $or: [
              { name: searchRegex },
              { location: searchRegex },
              { cuisine: searchRegex }
            ]
          }
        ]
      };
    }
    
    // Execute geospatial query with distance calculation
    const restaurants = await Restaurant.aggregate([
      { $match: geoQuery },
      {
        $addFields: {
          distance: {
            $let: {
              vars: {
                // Convert to radians
                lat1: { $multiply: [latitude, Math.PI / 180] },
                lon1: { $multiply: [longitude, Math.PI / 180] },
                lat2: { $multiply: [{ $arrayElemAt: ['$locationGeo.coordinates', 1] }, Math.PI / 180] },
                lon2: { $multiply: [{ $arrayElemAt: ['$locationGeo.coordinates', 0] }, Math.PI / 180] }
              },
              in: {
                $multiply: [
                  6371, // Earth's radius in km
                  {
                    $acos: {
                      $max: [
                        -1,
                        {
                          $min: [
                            1,
                            {
                              $add: [
                                {
                                  $multiply: [
                                    { $sin: '$$lat1' },
                                    { $sin: '$$lat2' }
                                  ]
                                },
                                {
                                  $multiply: [
                                    { $cos: '$$lat1' },
                                    { $cos: '$$lat2' },
                                    { $cos: { $subtract: ['$$lon2', '$$lon1'] } }
                                  ]
                                }
                              ]
                            }
                          ]
                        }
                      ]
                    }
                  }
                ]
              }
            }
          }
        }
      },
      { $sort: { distance: 1 } }
    ]);
    
    // Also get restaurants without location data if search term provided
    let noLocationRestaurants = [];
    if (searchTerm.trim()) {
      const searchRegex = new RegExp(searchTerm.trim(), 'i');
      noLocationRestaurants = await Restaurant.find({
        $or: [
          { name: searchRegex },
          { location: searchRegex },
          { cuisine: searchRegex }
        ],
        $or: [
          { lat: { $exists: false } },
          { lat: 0 },
          { lng: { $exists: false } },
          { lng: 0 }
        ]
      }).limit(20);
    }
    
    res.json({
      restaurants,
      noLocationRestaurants,
      query: {
        lat: latitude,
        lng: longitude,
        radiusKm: Number(radius),
        searchTerm: searchTerm.trim()
      }
    });
  } catch (error) {
    console.error('Search Nearby Error:', error);
    res.status(500).json({ message: error.message });
  }
};
