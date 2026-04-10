import { useState, useEffect, useRef, useContext } from 'react';
import axios from '../api/axios';
import { 
  MessageSquare, X, Send, Bot, Utensils, Store, 
  Smile, Frown, Thermometer, BrainCircuit, Heart, Sparkles,
  Volume2, VolumeX, ShoppingCart, Plus, Info
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { CartContext } from '../context/CartContext';
import { toast } from 'react-hot-toast';

const AIFoodBot = () => {
  const [isOpen, setIsOpen] = useState(false);
  const { addToCart } = useContext(CartContext);
  const [messages, setMessages] = useState([
    { 
      id: 1, 
      type: 'bot', 
      text: "🤖 Greetings! I am **Chef Gusto**, your personal culinary consultant powered by AI. \n\nTell me, how are you feeling today? Are you in a specific **mood**, or perhaps feeling a bit **unwell**? I'll prescribe the perfect dish from our finest restaurants!" 
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [isSpeechEnabled, setIsSpeechEnabled] = useState(false);
  const scrollRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isOpen, loading]);

  const speak = (text) => {
    if (!isSpeechEnabled) return;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.9;
    utterance.pitch = 1;
    window.speechSynthesis.speak(utterance);
  };

  const BotIcon = ({ className }) => (
    <div className={`bg-gradient-to-br from-orange-400 to-rose-500 rounded-lg flex items-center justify-center shadow-md ${className}`}>
      <Bot className="h-2/3 w-2/3 text-white" />
    </div>
  );

  const handleSend = async (e, directText = null) => {
    if (e) e.preventDefault();
    const userMsg = directText || input.trim();
    if (!userMsg || loading) return;

    setInput('');
    setMessages(prev => [...prev, { id: Date.now(), type: 'user', text: userMsg }]);
    setLoading(true);

    // Try to get location
    let lat = null, lng = null;
    try {
      const position = await new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 5000 });
      });
      lat = position.coords.latitude;
      lng = position.coords.longitude;
    } catch (locErr) {
      console.warn("Location not available for chatbot:", locErr.message);
    }

    try {
      const response = await axios.post('chatbot', { message: userMsg, lat, lng });
      const { message, menuSuggestions, restaurantSuggestions, engine } = response.data;

      const botMsg = { 
        id: Date.now() + 1, 
        type: 'bot', 
        text: message,
        data: { menuSuggestions, restaurantSuggestions },
        engine
      };

      setMessages(prev => [...prev, botMsg]);
      speak(message.replace(/\*\*/g, ''));
    } catch (error) {
      console.error("Chatbot error:", error);
      const errorMsg = error.response?.data?.message || "My apologies, the kitchen is currently a bit overwhelmed! Please try messaging me again in a moment."; 
      setMessages(prev => [...prev, { 
        id: Date.now() + 1, 
        type: 'bot', 
        text: errorMsg 
      }]);
    } finally {
      setLoading(false);
    }
  };

  const handleAddToCart = (item) => {
    if (!item.restaurant) {
      toast.error("Restaurant information missing for this dish.");
      return;
    }
    // Note: item.restaurant is an object because of .populate('restaurant') in backend
    addToCart(item, item.restaurant);
  };

  const QuickChip = ({ label, icon: Icon }) => (
    <button 
      onClick={() => handleSend(null, label)}
      className="flex items-center gap-1.5 px-3 py-1.5 bg-white/20 hover:bg-white/40 border border-white/30 rounded-full text-[10px] font-bold text-white transition-all backdrop-blur-md whitespace-nowrap"
    >
      {Icon && <Icon className="h-3 w-3" />}
      {label}
    </button>
  );

  return (
    <div className="fixed bottom-6 right-6 z-[9999] flex flex-col items-end">
      {/* Chat Window */}
      {isOpen && (
        <div className="mb-4 w-[350px] sm:w-[420px] h-[600px] bg-white rounded-[2.5rem] shadow-[0_20px_60px_-15px_rgba(0,0,0,0.3)] border border-gray-100 flex flex-col overflow-hidden animate-in slide-in-from-bottom-10 duration-500">
          
          {/* Header */}
          <div className="bg-gradient-to-br from-gray-900 via-orange-900 to-orange-800 p-6 flex items-center justify-between text-white relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-full opacity-10 pointer-events-none">
                <div className="absolute top-[-50%] left-[-20%] w-[100%] h-[150%] bg-orange-500 rounded-full blur-[80px]" />
            </div>

            <div className="flex items-center gap-4 relative z-10">
              <div className="relative">
                <BotIcon className="h-12 w-12" />
                <span className="absolute -bottom-1 -right-1 h-4 w-4 bg-green-500 rounded-full border-2 border-gray-900 flex items-center justify-center">
                   <div className="h-1.5 w-1.5 bg-white rounded-full animate-pulse" />
                </span>
              </div>
              <div>
                <div className="flex items-center gap-2">
                   <h3 className="font-black text-base uppercase tracking-tight">Chef Gusto</h3>
                   <button 
                      onClick={() => setIsSpeechEnabled(!isSpeechEnabled)}
                      className={`p-1 rounded-md transition-colors ${isSpeechEnabled ? 'bg-orange-600 text-white' : 'bg-white/10 text-white/50'}`}
                   >
                      {isSpeechEnabled ? <Volume2 className="h-3 w-3" /> : <VolumeX className="h-3 w-3" />}
                   </button>
                </div>
                <p className="text-[10px] font-bold text-orange-400 uppercase tracking-widest">Digital Executive Chef</p>
              </div>
            </div>
            <button onClick={() => setIsOpen(false)} className="relative z-10 hover:bg-white/10 p-2 rounded-xl transition-colors">
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Quick suggestions */}
          <div className="bg-gray-900 px-4 py-3 flex gap-2 overflow-x-auto no-scrollbar border-b border-gray-800">
             <QuickChip label="I'm feeling sad" icon={Frown} />
             <QuickChip label="Recovery from Cold" icon={Thermometer} />
             <QuickChip label="Healthy Heart" icon={Heart} />
             <QuickChip label="Surprise me!" icon={Sparkles} />
          </div>

          {/* Body */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-5 space-y-6 no-scrollbar bg-[#f8f9fa]">
            {messages.map((m) => (
              <div key={m.id} className={`flex gap-3 ${m.type === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                {m.type === 'bot' && (
                  <BotIcon className="h-8 w-8 mt-1" />
                )}
                
                <div className={`max-w-[80%] flex flex-col ${m.type === 'user' ? 'items-end' : 'items-start'}`}>
                  {/* Text bubble */}
                  <div className={`p-4 rounded-2xl shadow-sm text-sm leading-relaxed ${
                    m.type === 'user' 
                      ? 'bg-orange-600 text-white rounded-tr-none font-medium' 
                      : 'bg-white text-gray-800 rounded-tl-none border border-gray-200 shadow-[0_2px_10px_rgba(0,0,0,0.02)]'
                  }`}>
                    {m.text.split('\n').map((line, i) => (
                      <p key={i} className={i > 0 ? 'mt-2' : ''}>{line}</p>
                    ))}
                    {m.engine && (
                      <div className="mt-3 pt-2 border-t border-gray-50 flex items-center gap-1.5 opacity-40 text-[8px] font-black uppercase tracking-widest">
                         <Info className="h-2 w-2" /> Powered by {m.engine}
                      </div>
                    )}
                  </div>

                  {/* Recommendations */}
                  {m.data && (
                    <div className="mt-4 space-y-5 w-full">
                      {m.data.menuSuggestions?.length > 0 && (
                        <div>
                          <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3 px-1 flex items-center gap-2">
                             <Utensils className="h-3 w-3" /> Chef's Prescriptions
                          </p>
                          <div className="grid grid-cols-1 gap-3">
                            {m.data.menuSuggestions.map(item => (
                              <div key={item._id} className="group bg-white p-3 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all flex gap-3">
                                <img src={item.image.startsWith('http') ? item.image : `http://localhost:5000${item.image}`} className="h-16 w-16 object-cover rounded-xl" alt="" />
                                <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
                                  <div>
                                    <p className="text-xs font-black text-gray-900 truncate">{item.name}</p>
                                    <p className="text-[10px] text-gray-400 font-bold truncate">{item.restaurant?.name || 'Restaurant'}</p>
                                  </div>
                                  <div className="flex justify-between items-center">
                                    <span className="text-xs font-black text-orange-600">₹{item.price}</span>
                                    {item.distance != null && (
                                       <span className="text-[8px] font-bold text-gray-400">📍 {item.distance.toFixed(1)} km</span>
                                    )}
                                    <div className="flex gap-1.5">
                                       <button 
                                          onClick={() => handleAddToCart(item)}
                                          className="flex items-center gap-1 bg-gray-900 text-white px-2.5 py-1 rounded-lg text-[9px] font-black uppercase hover:bg-orange-600 transition-colors"
                                       >
                                          <ShoppingCart className="h-2.5 w-2.5" /> Add
                                       </button>
                                       <Link to={`/restaurant/${item.restaurant?._id}`} className="bg-orange-100 text-orange-700 p-1 rounded-lg">
                                          <Plus className="h-3 w-3" />
                                       </Link>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {m.data.restaurantSuggestions?.length > 0 && (
                        <div>
                          <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3 px-1 flex items-center gap-2">
                             <Store className="h-3 w-3" /> Top Rated Establishments
                          </p>
                          <div className="space-y-2">
                            {m.data.restaurantSuggestions.map(rest => (
                              <Link key={rest._id} to={`/restaurant/${rest._id}`} className="flex items-center gap-3 bg-white p-2.5 rounded-2xl border border-gray-100 shadow-sm hover:border-orange-200 transition-all hover:translate-x-1">
                                <img src={rest.image.startsWith('http') ? rest.image : `http://localhost:5000${rest.image}`} className="h-12 w-12 object-cover rounded-xl" alt="" />
                                <div className="min-w-0 flex-1">
                                  <p className="text-xs font-black text-gray-900 truncate">{rest.name}</p>
                                  <div className="flex justify-between items-center">
                                     <p className="text-[10px] text-gray-500 font-bold truncate leading-none">{rest.cuisine}</p>
                                     {rest.distance != null && (
                                        <span className="text-[8px] font-black text-orange-600">📍 {rest.distance.toFixed(1)} km</span>
                                     )}
                                  </div>
                                </div>
                              </Link>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}
            
            {loading && (
              <div className="flex justify-start gap-3">
                <BotIcon className="h-8 w-8 animate-pulse mt-1" />
                <div className="bg-white border border-gray-100 p-4 rounded-2xl rounded-tl-none shadow-sm flex items-center gap-2">
                  <div className="flex gap-1">
                    <div className="h-2 w-2 bg-orange-300 rounded-full animate-bounce" />
                    <div className="h-2 w-2 bg-orange-500 rounded-full animate-bounce [animation-delay:-0.15s]" />
                    <div className="h-2 w-2 bg-orange-700 rounded-full animate-bounce [animation-delay:-0.3s]" />
                  </div>
                  <span className="text-[10px] font-black text-gray-400 uppercase tracking-tighter">Chef is thinking...</span>
                </div>
              </div>
            )}
          </div>

          {/* Input Area */}
          <div className="p-5 bg-white border-t border-gray-100">
            <form onSubmit={handleSend} className="relative">
              <input
                type="text"
                placeholder="Message Chef Gusto..."
                className="w-full pl-5 pr-12 py-3.5 bg-gray-50 border border-gray-200 rounded-[1.5rem] text-sm font-medium focus:outline-none focus:ring-2 focus:ring-orange-500 focus:bg-white transition-all shadow-inner"
                value={input}
                onChange={(e) => setInput(e.target.value)}
              />
              <button 
                type="submit"
                disabled={loading}
                className="absolute right-2 top-1/2 -translate-y-1/2 h-9 w-9 bg-gradient-to-br from-orange-600 to-rose-600 text-white rounded-2xl flex items-center justify-center shadow-lg hover:scale-105 active:scale-95 transition-all disabled:opacity-50"
              >
                <Send className="h-4.5 w-4.5" />
              </button>
            </form>
            <div className="flex items-center justify-between mt-3 px-2">
               <p className="text-[8px] text-gray-400 font-black uppercase tracking-widest">
                  Intelligence: Llama3 + Spatial Search
               </p>
               <div className="h-1 w-1 bg-green-500 rounded-full animate-pulse shadow-[0_0_5px_green]" />
            </div>
          </div>
        </div>
      )}

      {/* Floating Bubble */}
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className={`h-16 w-16 rounded-[2rem] flex items-center justify-center text-white transition-all duration-500 shadow-2xl relative group ${
          isOpen ? 'bg-gray-900 scale-90 rotate-90' : 'bg-orange-600 hover:scale-110'
        }`}
      >
        <Sparkles className={`absolute inset-0 m-auto h-8 w-8 text-white/30 animate-ping ${isOpen ? 'hidden' : ''}`} />
        {isOpen ? <X className="h-8 w-8" /> : (
          <div className="relative">
            <BotIcon className="h-10 w-10" />
            <span className="absolute -top-1 -right-1 h-3 w-3 bg-green-400 rounded-full animate-pulse border-2 border-orange-600" />
          </div>
        )}
        
        {/* Tooltip */}
        {!isOpen && (
          <div className="absolute right-full mr-4 bg-white px-5 py-3 rounded-2xl border border-gray-100 shadow-2xl opacity-0 group-hover:opacity-100 pointer-events-none transition-all translate-x-4 group-hover:translate-x-0 whitespace-nowrap">
            <p className="text-[10px] font-black text-orange-600 uppercase tracking-widest mb-1">Feeling hungry? ✨</p>
            <p className="text-sm font-black text-gray-900">Ask Chef Gusto!</p>
          </div>
        )}
      </button>
    </div>
  );
};

export default AIFoodBot;
