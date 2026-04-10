import Restaurant from '../models/Restaurant.js';
import Menu from '../models/Menu.js';

const CATEGORIES = {
  MOODS: {
    happy: ['spicy', 'biryani', 'pizza', 'burger', 'celebration', 'party'],
    sad: ['comfort', 'pasta', 'soup', 'dessert', 'chocolate', 'cake', 'ice cream'],
    stressed: ['tea', 'coffee', 'calm', 'healthy', 'salad', 'green tea'],
    tired: ['energy', 'strong', 'caffeine', 'hearty', 'steak', 'rice'],
    adventurous: ['fusion', 'exotic', 'sushi', 'thai', 'mexican', 'new'],
    romantic: ['fine dining', 'wine', 'candle light', 'continental', 'dessert'],
    angry: ['crunchy', 'sandwich', 'snack', 'chocolate', 'comfort'],
    bored: ['tapas', 'platter', 'appetizer', 'snacks', 'colorful'],
  },
  DISEASES: {
    cold: ['soup', 'ginger', 'hot', 'tea', 'pepper', 'garlic', 'herbal'],
    flu: ['soup', 'clear', 'warm', 'congee', 'porridge', 'broth'],
    fever: ['light', 'boiled', 'dal', 'rice', 'porridge', 'soft'],
    digestive: ['curd', 'yogurt', 'probiotic', 'light', 'non-spicy', 'bland'],
    headache: ['hydration', 'fruits', 'veggies', 'low starch', 'magnesium', 'nuts'],
    diabetes: ['low sugar', 'fiber', 'wholegrain', 'green', 'salad', 'sugar-free'],
    hypertension: ['low sodium', 'potassium', 'banana', 'spinach', 'oatmeal', 'fish'],
    anemia: ['iron', 'spinach', 'meat', 'pomegranate', 'beetroot', 'beans'],
    weakness: ['protein', 'energy', 'nuts', 'eggs', 'milk', 'vitamin'],
  }
};

const OLLAMA_URL = 'http://localhost:11434/api/generate';

const deg2rad = (deg) => deg * (Math.PI / 180);
const haversine = (lat1, lon1, lat2, lon2) => {
  if (!lat1 || !lon1 || !lat2 || !lon2) return null;
  const R = 6371;
  const dLat = deg2rad(lat2 - lat1);
  const dLon = deg2rad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

export const chatResponse = async (req, res) => {
  try {
    const { message, lat, lng } = req.body;
    if (!message) {
      return res.status(400).json({ message: "No message provided" });
    }

    const input = message.toLowerCase();
    let botMessage = '';
    let suggestedKeywords = [];
    let usedOllama = false;

    // --- 1. Ollama Integration ---
    try {
      const ollamaPrompt = `You are Chef Gusto, a warm and professional virtual executive chef. 
      Analyze the user's message: "${message}". 
      Respond as a chef suggesting comfort or culinary advice. (2 sentences max).
      Also list 5 food keywords for search.
      Return ONLY JSON: {"message": "...", "keywords": ["...", "..."]}`;

      const resp = await fetch(OLLAMA_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'llama3',
          prompt: ollamaPrompt,
          stream: false,
          format: 'json'
        })
      });

      if (resp.ok) {
        const data = await resp.json();
        const parsed = JSON.parse(data.response);
        botMessage = parsed.message;
        suggestedKeywords = parsed.keywords;
        usedOllama = true;
      }
    } catch (e) {
      console.warn("Ollama unavailable");
    }

    // --- 2. Fallback ---
    if (!usedOllama) {
      let categoryFound = null;
      for (const [mood, keywords] of Object.entries(CATEGORIES.MOODS)) {
        if (input.includes(mood)) {
          suggestedKeywords = [...keywords];
          botMessage = `👨‍🍳 I sense you are feeling ${mood}. Here is what I prescribed for your spirit:`;
          categoryFound = mood;
          break;
        }
      }
      if (!categoryFound) {
        for (const [disease, keywords] of Object.entries(CATEGORIES.DISEASES)) {
          if (input.includes(disease) || input.includes('sick')) {
            suggestedKeywords = [...keywords];
            botMessage = `🥣 Recovering from **${disease}** requires the right fuel. Try these:`;
            categoryFound = disease;
            break;
          }
        }
      }
      if (!categoryFound) {
        suggestedKeywords = ['special', 'popular', 'chef', 'signature'];
        botMessage = "👨‍🍳 Chef's Selection for you today:";
      }
    }

    // --- 3. Database Search & Proximity Sorting ---
    const regexQuery = suggestedKeywords.map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') || 'special';

    let [menuItems, matchingRestaurants] = await Promise.all([
      Menu.find({
        $or: [{ name: { $regex: regexQuery, $options: 'i' } }, { description: { $regex: regexQuery, $options: 'i' } }],
        available: true
      }).populate('restaurant').limit(15).lean(),

      Restaurant.find({
        $or: [{ cuisine: { $regex: regexQuery, $options: 'i' } }, { description: { $regex: regexQuery, $options: 'i' } }, { name: { $regex: regexQuery, $options: 'i' } }]
      }).limit(5).lean()
    ]);

    // Attach distances and sort if lat/lng present
    if (lat && lng) {
      matchingRestaurants = matchingRestaurants.map(r => ({
        ...r,
        distance: haversine(lat, lng, r.lat, r.lng)
      })).sort((a, b) => (a.distance || 9999) - (b.distance || 9999));

      menuItems = menuItems.map(m => ({
        ...m,
        distance: m.restaurant ? haversine(lat, lng, m.restaurant.lat, m.restaurant.lng) : null
      })).sort((a, b) => (a.distance || 9999) - (b.distance || 9999));
    }

    res.json({
      message: botMessage,
      menuSuggestions: menuItems.slice(0, 6),
      restaurantSuggestions: matchingRestaurants.slice(0, 3),
      engine: usedOllama ? 'ollama-llama3' : 'keyword-engine'
    });

  } catch (error) {
    res.status(500).json({ message: "Chef Gusto's kitchen is very busy.", error: error.message });
  }
};
