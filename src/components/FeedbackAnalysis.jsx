import React from 'react';
import { MessageSquare, ThumbsUp, ThumbsDown, Megaphone, TrendingUp, Star } from 'lucide-react';

const FeedbackAnalysis = ({ reviews }) => {
  const total = reviews.length || 1;
  const positive = reviews.filter(r => r.sentiment === 'positive').length;
  const neutral = reviews.filter(r => r.sentiment === 'neutral').length;
  const negative = reviews.filter(r => r.sentiment === 'negative').length;

  const avgRating = reviews.reduce((sum, r) => sum + (r.rating || 0), 0) / (reviews.length || 1);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-green-50 p-4 rounded-xl border border-green-100">
          <div className="flex items-center gap-2 text-green-700 mb-1">
            <ThumbsUp className="h-4 w-4" />
            <span className="text-xs font-bold uppercase tracking-wider">Positive</span>
          </div>
          <p className="text-2xl font-black text-green-800">{((positive/total)*100).toFixed(1)}%</p>
          <p className="text-[10px] text-green-600 font-medium">{positive} reviews</p>
        </div>

        <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
          <div className="flex items-center gap-2 text-gray-500 mb-1">
            <MessageSquare className="h-4 w-4" />
            <span className="text-xs font-bold uppercase tracking-wider">Neutral</span>
          </div>
          <p className="text-2xl font-black text-gray-700">{((neutral/total)*100).toFixed(1)}%</p>
          <p className="text-[10px] text-gray-500 font-medium">{neutral} reviews</p>
        </div>

        <div className="bg-red-50 p-4 rounded-xl border border-red-100">
          <div className="flex items-center gap-2 text-red-700 mb-1">
            <ThumbsDown className="h-4 w-4" />
            <span className="text-xs font-bold uppercase tracking-wider">Negative</span>
          </div>
          <p className="text-2xl font-black text-red-800">{((negative/total)*100).toFixed(1)}%</p>
          <p className="text-[10px] text-red-600 font-medium">{negative} reviews</p>
        </div>

        <div className="bg-orange-50 p-4 rounded-xl border border-orange-100">
          <div className="flex items-center gap-2 text-orange-700 mb-1">
            <Star className="h-4 w-4 fill-current" />
            <span className="text-xs font-bold uppercase tracking-wider">Avg Rating</span>
          </div>
          <p className="text-2xl font-black text-orange-800">{avgRating.toFixed(1)}/5.0</p>
          <div className="flex gap-0.5 mt-1">
            {[...Array(5)].map((_, i) => (
              <Star key={i} className={`h-2 w-2 ${i < Math.round(avgRating) ? 'text-orange-500 fill-current' : 'text-gray-300'}`} />
            ))}
          </div>
        </div>
      </div>

      <div className="bg-white border rounded-xl overflow-hidden">
        <div className="p-4 border-b bg-gray-50 flex items-center justify-between">
          <h3 className="text-sm font-bold text-gray-700 flex items-center gap-2 uppercase tracking-wide">
             <TrendingUp className="h-4 w-4" /> Sentiment Distribution
          </h3>
          <span className="text-[10px] font-black bg-white px-2 py-0.5 rounded border text-gray-400">REAL-TIME</span>
        </div>
        <div className="p-6">
          <div className="flex h-8 w-full rounded-full overflow-hidden shadow-inner bg-gray-100">
            <div className="bg-gradient-to-r from-green-400 to-green-500 h-full relative group" style={{ width: `${(positive/total)*100}%` }}>
              <span className="absolute inset-0 flex items-center justify-center text-[10px] text-white font-bold opacity-0 group-hover:opacity-100 transition-opacity">Happy</span>
            </div>
            <div className="bg-gray-300 h-full relative group" style={{ width: `${(neutral/total)*100}%` }}>
               <span className="absolute inset-0 flex items-center justify-center text-[10px] text-white font-bold opacity-0 group-hover:opacity-100 transition-opacity">OK</span>
            </div>
            <div className="bg-gradient-to-r from-red-400 to-red-500 h-full relative group" style={{ width: `${(negative/total)*100}%` }}>
               <span className="absolute inset-0 flex items-center justify-center text-[10px] text-white font-bold opacity-0 group-hover:opacity-100 transition-opacity">Unhappy</span>
            </div>
          </div>
          <div className="flex justify-between mt-4 text-[10px] font-bold text-gray-500 uppercase tracking-widest">
            <div className="flex items-center gap-2">
               <div className="w-2 h-2 rounded-full bg-green-500"></div> Excellent Service
            </div>
            <div className="flex items-center gap-2">
               <div className="w-2 h-2 rounded-full bg-red-500"></div> Critical Issues
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border rounded-xl p-5">
           <div className="flex items-center gap-2 mb-4">
              <Megaphone className="h-5 w-5 text-purple-600" />
              <h3 className="text-sm font-black uppercase tracking-widest text-gray-800">Critical Insights</h3>
           </div>
           <div className="space-y-3">
              {reviews.filter(r => r.sentiment === 'negative').slice(0, 3).map((r, i) => (
                <div key={i} className="flex gap-3 items-start p-3 bg-red-50 rounded-lg border border-red-100">
                  <div className="mt-1"><ThumbsDown className="h-4 w-4 text-red-500" /></div>
                  <div>
                    <p className="text-xs font-bold text-red-900 mb-1">{r.user?.name || 'Customer'}</p>
                    <p className="text-[11px] text-red-700 italic line-clamp-2">"{r.comment}"</p>
                  </div>
                </div>
              ))}
              {reviews.filter(r => r.sentiment === 'negative').length === 0 && (
                <div className="text-center py-6">
                   <p className="text-xs text-green-600 font-bold">🎉 No critical feedback detected recently.</p>
                </div>
              )}
           </div>
        </div>

        <div className="bg-white border rounded-xl p-5">
           <div className="flex items-center gap-2 mb-4">
              <ThumbsUp className="h-5 w-5 text-green-600" />
              <h3 className="text-sm font-black uppercase tracking-widest text-gray-800">Positive Shoutouts</h3>
           </div>
           <div className="space-y-3">
              {reviews.filter(r => r.sentiment === 'positive').slice(0, 3).map((r, i) => (
                <div key={i} className="flex gap-3 items-start p-3 bg-green-50 rounded-lg border border-green-100">
                  <div className="mt-1"><Star className="h-4 w-4 text-green-500 fill-current" /></div>
                  <div>
                    <p className="text-xs font-bold text-green-900 mb-1">{r.user?.name || 'Customer'}</p>
                    <p className="text-[11px] text-green-700 italic line-clamp-2">"{r.comment}"</p>
                  </div>
                </div>
              ))}
               {reviews.filter(r => r.sentiment === 'positive').length === 0 && (
                <div className="text-center py-6 text-gray-400 italic text-xs">
                   No positive reviews yet.
                </div>
              )}
           </div>
        </div>
      </div>
    </div>
  );
};

export default FeedbackAnalysis;
