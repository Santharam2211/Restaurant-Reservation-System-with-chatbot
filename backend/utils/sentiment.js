const positiveWords = new Set(['good', 'great', 'excellent', 'amazing', 'tasty', 'delicious', 'wonderful', 'best', 'fresh', 'nice', 'love', 'liked', 'superb', 'perfect', 'satisfied', 'friendly', 'fast', 'quick', 'quality']);
const negativeWords = new Set(['bad', 'worst', 'poor', 'terrible', 'horrible', 'slow', 'rude', 'unhappy', 'dissatisfied', 'cold', 'stale', 'disappointed', 'late', 'dirty', 'expensive', 'salty', 'burnt']);

export const analyzeSentiment = (text) => {
  if (!text) return { score: 0, label: 'neutral' };
  
  const words = text.toLowerCase().replace(/[^\w\s]/g, '').split(/\s+/);
  let score = 0;
  
  words.forEach(word => {
    if (positiveWords.has(word)) score++;
    if (negativeWords.has(word)) score--;
  });
  
  let label = 'neutral';
  if (score > 0) label = 'positive';
  else if (score < 0) label = 'negative';
  
  return { score, label };
};
