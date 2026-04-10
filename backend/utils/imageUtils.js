// Utility function to extract direct image URL from Google Images URL
export const extractImageUrl = (url) => {
  if (!url) return '';
  
  // If it's already a direct image URL, return as is
  if (url.match(/\.(jpg|jpeg|png|gif|webp)$/i)) {
    return url;
  }
  
  // If it's a Google Images URL, extract the imgurl parameter
  if (url.includes('google.com/imgres')) {
    const urlParams = new URLSearchParams(url.split('?')[1]);
    const imgUrl = urlParams.get('imgurl');
    if (imgUrl) {
      return decodeURIComponent(imgUrl);
    }
  }
  
  // Return the original URL if we can't extract anything
  return url;
};

// Validation function for image URLs
export const isValidImageUrl = (url) => {
  if (!url) return false;
  
  // Check if it's a valid URL
  try {
    new URL(url);
  } catch {
    return false;
  }
  
  // Check if it ends with common image extensions
  return /\.(jpg|jpeg|png|gif|webp)$/i.test(url);
};
