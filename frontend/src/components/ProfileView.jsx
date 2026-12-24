import { useState } from 'react';
import { User, LogOut, Package, Heart, BookOpen, AlertTriangle, Settings, Save, Star, Trash2, Clock, Utensils, X, Plus, ChefHat } from 'lucide-react';
import Tilt from './Tilt';
import Modal from './Modal';
import CheckList from './CheckList';

const INTEREST_TAGS = [
  '🧀 Paneer Lover',
  '🍝 Continental Pasta',
  '☕ Café Coffee & Matcha',
  '🍟 Street Snacks',
  '🍰 Desserts',
  '🍕 Cheesy Pizza',
  '🥑 Avocado & Healthy',
  '🌶️ Spicy Indian Tadka',
  '🍔 Loaded Burgers',
  '🥤 Mojitos & Coolers',
  '🍜 Ramen Noodles',
  '🥞 Waffles & Pancakes'
];

const ProfileView = ({ 
  user, 
  pantryCount, 
  alertCount, 
  favoritesCount, 
  recipesSharedCount, 
  onLogout,
  onNavigate,
  onUpdateSettings,
  recipes = [],
  onViewRecipe,
  customRecipes = [],
  onRefreshCustomRecipes
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(user.name || '');
  const [selectedInterests, setSelectedInterests] = useState(user.foodInterests || []);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  // Write custom recipe state
  const [isWriteModalOpen, setIsWriteModalOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newTime, setNewTime] = useState(30);
  const [newCategory, setNewCategory] = useState('Meal');
  const [newIngredients, setNewIngredients] = useState('');
  const [newInstructions, setNewInstructions] = useState('');
  const [writeError, setWriteError] = useState('');
  const [writeSubmitting, setWriteSubmitting] = useState(false);

  // Selected custom recipe details modal state
  const [selectedCustomRecipe, setSelectedCustomRecipe] = useState(null);

  const toggleInterest = (interest) => {
    setSelectedInterests(prev => 
      prev.includes(interest) ? prev.filter(i => i !== interest) : [...prev, interest]
    );
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    try {
      const response = await fetch('/api/users/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          selectedTheme: user.selectedTheme || 'winter',
          foodInterests: selectedInterests
        })
      });

      const data = await response.json();
      if (data.success) {
        onUpdateSettings(data.data);
        setMessage('✨ Cottage preferences updated beautifully!');
        setIsEditing(false);
        setTimeout(() => setMessage(''), 4000);
      } else {
        setMessage('❌ Failed to save settings: ' + data.error);
      }
    } catch (err) {
      setMessage('❌ Connection failure during update.');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleFavorite = async (recipeId, e) => {
    e.stopPropagation();
    try {
      const response = await fetch('/api/users/favorite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ recipeId })
      });
      const data = await response.json();
      if (data.success) {
        onUpdateSettings({ ...user, favorites: data.data });
      }
    } catch (err) {
      console.error("Error toggling favorite:", err);
    }
  };

  const handleSaveNewRecipe = async (e) => {
    e.preventDefault();
    if (!newTitle || !newIngredients || !newInstructions) {
      setWriteError('Please fill in required fields.');
      return;
    }
    setWriteError('');
    setWriteSubmitting(true);

    try {
      const response = await fetch('/api/recipes/custom', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newTitle,
          cookingTime: parseInt(newTime) || 30,
          detailedIngredients: newIngredients.split('\n').filter(i => i.trim() !== ''),
          instructions: newInstructions.split('\n').filter(i => i.trim() !== ''),
          category: newCategory,
          isCustomizedVersion: false
        })
      });
      const data = await response.json();
      if (data.success) {
        setIsWriteModalOpen(false);
        setNewTitle('');
        setNewTime(30);
        setNewCategory('Meal');
        setNewIngredients('');
        setNewInstructions('');
        if (onRefreshCustomRecipes) onRefreshCustomRecipes();
        alert('✨ A new culinary spell has been written in your cookbook!');
      } else {
        setWriteError(data.error || 'Failed to save recipe.');
      }
    } catch (err) {
      setWriteError('Connection error. Failed to write recipe.');
    } finally {
      setWriteSubmitting(false);
    }
  };

  const handleDeleteCustomRecipe = async (id, e) => {
    e.stopPropagation();
    if (!confirm('Are you sure you want to delete this custom recipe from your cookbook? 🍂')) return;

    try {
      const response = await fetch(`/api/recipes/custom/${id}`, {
        method: 'DELETE'
      });
      const data = await response.json();
      if (data.success) {
        if (onRefreshCustomRecipes) onRefreshCustomRecipes();
      } else {
        alert('Failed to delete recipe.');
      }
    } catch (err) {
      console.error("Error deleting custom recipe:", err);
    }
  };

  const favRecipes = recipes.filter(r => user.favorites?.includes(r.id));

  return (
    <div className="max-w-3xl mx-auto bg-[#F9F6F0] border-2 border-[#E2EBE4] rounded-3xl p-6 md:p-8 shadow-rustic relative font-sans enter">
      
      {/* Upper header */}
      <div className="flex flex-col md:flex-row items-center gap-6 pb-6 border-b border-[#E2EBE4]">
        <div className="coin" aria-hidden="true">
          <div className="coin-inner">
            <span className="coin-face bg-[#E2EBE4] text-[#6D7E69] border border-[#8F9E8B]/20"><User size={40} /></span>
            <span className="coin-face coin-back bg-[#FAF3E3] text-[#C87A53] border border-[#C87A53]/20"><ChefHat size={40} /></span>
          </div>
        </div>
        <div className="text-center md:text-left flex-grow">
          <div className="flex flex-col md:flex-row items-center gap-2">
            <h2 className="font-serif text-3xl font-bold text-[#4A3B32]">{user.name}</h2>
            <button
              onClick={() => setIsEditing(!isEditing)}
              className="p-1.5 text-[#7E6C5F] hover:text-[#8F9E8B] hover:bg-[#E2EBE4]/30 rounded-lg cursor-pointer transition-colors"
              title="Edit Profile Settings"
            >
              <Settings size={16} />
            </button>
          </div>
          <p className="text-sm text-[#7E6C5F] mt-0.5">{user.emailOrPhone}</p>
          <div className="flex flex-wrap gap-1.5 mt-2 justify-center md:justify-start">
            <span className="bg-[#8F9E8B]/15 text-[#6D7E69] border border-[#8F9E8B]/30 text-[10px] uppercase font-bold tracking-widest px-2.5 py-0.5 rounded-full">
              Cottage Chef
            </span>
          </div>
        </div>
        <button
          onClick={onLogout}
          className="flex items-center gap-1.5 text-xs font-bold text-[#B97C70] hover:text-[#A16357] key3d key-cream border-2 border-[#FAF3E3] hover:border-[#F8EAE8] bg-[#FAF3E3] hover:bg-[#F8EAE8] py-2 px-4 rounded-xl cursor-pointer self-stretch md:self-auto justify-center"
        >
          <LogOut size={14} />
          Leave Cottage
        </button>
      </div>

      {message && (
        <div className="mt-4 bg-[#EDF6F0] border border-[#8F9E8B]/40 text-[#6D7E69] px-4 py-2.5 rounded-xl text-xs font-semibold text-center enter">
          {message}
        </div>
      )}

      {/* EDIT PREFERENCES FORM */}
      {isEditing ? (
        <form onSubmit={handleSaveSettings} className="mt-6 space-y-6 bg-white border border-[#E2EBE4] rounded-2xl p-6 shadow-sm enter">
          <h3 className="font-serif text-xl font-bold text-[#4A3B32] pb-3 border-b border-[#E2EBE4] flex items-center gap-2">
            ⚙️ Personalize Cottage Kitchen
          </h3>

          {/* Name Field */}
          <div>
            <label className="block text-[10px] font-bold text-[#7E6C5F] uppercase tracking-wider mb-1.5">
              Chef Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-[#FDFBF7] border-2 border-[#E2EBE4] rounded-xl px-4 py-2 text-sm text-[#4A3B32] focus:outline-none focus:border-[#8F9E8B]"
              required
            />
          </div>


          {/* Pinterest Cravings */}
          <div>
            <span className="block text-[10px] font-bold text-[#7E6C5F] uppercase tracking-wider mb-2">Food Interests & Cravings</span>
            <div className="flex flex-wrap gap-2 max-h-48 overflow-y-auto p-1 border border-[#E2EBE4] rounded-xl bg-[#FDFBF7]">
              {INTEREST_TAGS.map(interest => {
                const selected = selectedInterests.includes(interest);
                return (
                  <button
                    key={interest}
                    type="button"
                    onClick={() => toggleInterest(interest)}
                    aria-pressed={selected}
                    className={`chip3d px-3 py-1.5 rounded-full border text-xs font-semibold cursor-pointer ${
                      selected 
                        ? 'bg-[#C87A53] border-[#C87A53] text-white shadow-sm' 
                        : 'bg-white border-[#E2EBE4] text-[#7E6C5F] hover:bg-[#E2EBE4]/20'
                    }`}
                  >
                    {interest}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-4 pt-2">
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="flex-1 key3d key-mist bg-[#E2EBE4] hover:bg-[#8F9E8B]/20 text-[#6D7E69] font-semibold py-2.5 px-4 rounded-xl cursor-pointer text-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-grow key3d key-sage bg-[#8F9E8B] hover:bg-[#6D7E69] text-white font-semibold py-2.5 px-4 rounded-xl cursor-pointer text-xs shadow-sm flex items-center justify-center gap-1.5"
            >
              <Save size={14} />
              {loading ? 'Saving Key...' : 'Save Preferences'}
            </button>
          </div>
        </form>
      ) : (
        /* Regular stats grid view */
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-5 mt-8">
            {[
              { label: 'Pantry Jars', value: pantryCount, Icon: Package, open: () => onNavigate('pantry'), medal: 'bg-[#E2EBE4] text-[#6D7E69]', number: 'text-[#4A3B32]' },
              { label: 'Expiring Soon', value: alertCount, Icon: AlertTriangle, open: () => onNavigate('pantry'), medal: 'bg-[#FAF3E3] text-[#C87A53]', number: 'text-[#C87A53]' },
              { label: 'Favorites', value: favoritesCount, Icon: Heart, open: () => onNavigate('recipes', 'favorites'), medal: 'bg-[#F8EAE8] text-[#B97C70]', number: 'text-[#B97C70]' },
              { label: 'Recipes Shared', value: recipesSharedCount, Icon: BookOpen, open: () => onNavigate('recipes', 'shared'), medal: 'bg-[#E2EBE4] text-[#6D7E69]', number: 'text-[#6D7E69]' }
            ].map((stat) => (
              <Tilt key={stat.label} max={12}>
                <button
                  type="button"
                  onClick={stat.open}
                  className="recipe-card key3d key-cream w-full h-full bg-white border border-[#E2EBE4] rounded-2xl p-4 text-center cursor-pointer"
                >
                  <span className={`lift-2 w-10 h-10 rounded-full flex items-center justify-center mx-auto mb-2 shadow-rustic ${stat.medal}`}>
                    <stat.Icon size={18} />
                  </span>
                  <span className={`lift-1 block text-3xl font-bold ${stat.number}`}>{stat.value}</span>
                  <span className="block text-[10px] text-[#7E6C5F] uppercase font-bold tracking-wider">{stat.label}</span>
                </button>
              </Tilt>
            ))}
          </div>

          {/* User Preferences Summary */}
          <div className="mt-8 bg-white border border-[#E2EBE4] rounded-2xl p-5 shadow-rustic">
            <h4 className="font-serif text-lg font-bold text-[#4A3B32] mb-3 flex items-center gap-1.5">
              🧚 Your Cottage Taste Profile
            </h4>
            <div className="flex flex-wrap gap-2 mt-2">
              {user.foodInterests && user.foodInterests.length > 0 ? (
                user.foodInterests.map((interest) => (
                  <span
                    key={interest}
                    className="bg-[#C87A53]/10 text-[#C87A53] border border-[#C87A53]/20 text-xs font-semibold px-3 py-1 rounded-full shadow-sm enter"
                  >
                    {interest}
                  </span>
                ))
              ) : (
                <span className="text-xs text-[#7E6C5F] italic">No selected food interests yet. Click edit settings above to customize!</span>
              )}
            </div>
          </div>

          {/* MY COOKBOOK SECTION */}
          <div className="mt-8 bg-white border border-[#E2EBE4] rounded-2xl p-5 shadow-rustic">
            <div className="flex items-center justify-between mb-4">
              <h4 className="font-serif text-lg font-bold text-[#4A3B32] flex items-center gap-1.5">
                📖 My Secret Cookbook
              </h4>
              <button
                onClick={() => setIsWriteModalOpen(true)}
                className="key3d key-sage bg-[#8F9E8B] hover:bg-[#6D7E69] text-white font-bold text-xs py-1.5 px-3 rounded-xl cursor-pointer shadow-sm flex items-center gap-1 transition-colors"
              >
                <Plus size={13} />
                Write My Own Recipe
              </button>
            </div>

            {customRecipes.length === 0 ? (
              <p className="text-xs text-[#7E6C5F] italic py-4 text-center">
                Your cookbook is empty. Click the button above to write your own recipe or customize any existing dish grimoire! 📝✨
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {customRecipes.map((recipe) => (
                  <div
                    key={recipe._id}
                    onClick={() => setSelectedCustomRecipe(recipe)}
                    className="bg-[#FDFBF7] border border-[#E2EBE4] hover:border-[#8F9E8B] rounded-2xl p-3 flex gap-3 cursor-pointer group lift3d shadow-sm relative overflow-hidden"
                  >
                    <div className="w-12 h-12 bg-[#E2EBE4] text-[#6D7E69] rounded-xl flex-shrink-0 flex items-center justify-center text-lg">
                      {recipe.category === 'Beverage' && '☕'}
                      {recipe.category === 'Dessert' && '🍰'}
                      {recipe.category === 'Snack' && '🍟'}
                      {recipe.category === 'Meal' && '🥘'}
                    </div>

                    <div className="flex-grow flex flex-col justify-between overflow-hidden">
                      <div>
                        <h5 className="font-serif font-bold text-xs text-[#4A3B32] line-clamp-1 group-hover:text-[#8F9E8B] transition-colors">
                          {recipe.title}
                        </h5>
                        <div className="flex gap-2 items-center mt-1">
                          <span className="bg-[#E2EBE4] text-[#6D7E69] text-[9px] px-1.5 py-0.25 rounded">
                            {recipe.category}
                          </span>
                          <span className="text-[9px] text-[#7E6C5F]/70 flex items-center gap-0.5">
                            <Clock size={8} /> {recipe.cookingTime} min
                          </span>
                          {recipe.isCustomizedVersion && (
                            <span className="bg-[#FAF3E3] text-[#C87A53] text-[9px] px-1.5 py-0.25 rounded font-semibold italic">
                              tweaked 🧚
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={(e) => handleDeleteCustomRecipe(recipe._id, e)}
                      className="absolute top-2 right-2 p-1.5 rounded-full text-[#7E6C5F]/50 hover:text-[#B97C70] hover:bg-[#F8EAE8] transition-colors cursor-pointer"
                      title="Delete from Cookbook"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Favorites Section */}
          <div className="mt-8 bg-white border border-[#E2EBE4] rounded-2xl p-5 shadow-rustic">
            <h4 className="font-serif text-lg font-bold text-[#4A3B32] mb-4 flex items-center gap-1.5">
              ❤️ Saved Favorites
            </h4>
            
            {favRecipes.length === 0 ? (
              <p className="text-xs text-[#7E6C5F] italic py-4 text-center">
                You haven't hearted any recipes yet! Explore the recipe grimoire and save some magical dishes. 🧁
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {favRecipes.map((recipe) => (
                  <div
                    key={recipe.id}
                    onClick={() => onViewRecipe && onViewRecipe(recipe)}
                    className="bg-[#FDFBF7] border border-[#E2EBE4] hover:border-[#B97C70] rounded-2xl overflow-hidden p-3 flex gap-3 cursor-pointer group lift3d shadow-sm relative"
                  >
                    <img
                      src={recipe.image}
                      alt={recipe.title}
                      className="w-16 h-16 object-cover rounded-xl flex-shrink-0"
                      onError={(e) => {
                        e.target.src = "https://images.unsplash.com/photo-1495521821757-a1efb6729352?auto=format&fit=crop&q=80&w=600";
                      }}
                    />
                    <div className="flex-grow flex flex-col justify-between overflow-hidden">
                      <div>
                        <h5 className="font-serif font-bold text-xs text-[#4A3B32] line-clamp-1 group-hover:text-[#B97C70] transition-colors">
                          {recipe.title}
                        </h5>
                        <p className="text-[10px] text-[#7E6C5F]/85 line-clamp-2 mt-0.5 leading-tight">
                          {recipe.summary}
                        </p>
                      </div>
                      
                      <div className="flex items-center text-[9px] font-semibold text-[#C87A53] mt-1">
                        <Star size={8} fill="currentColor" className="mr-0.5 text-[#C87A53]" />
                        <span>
                          {recipe.reviews?.length > 0 
                            ? (recipe.reviews.reduce((acc, curr) => acc + curr.rating, 0) / recipe.reviews.length).toFixed(1)
                            : '0.0'
                          }
                        </span>
                        <span className="text-[#7E6C5F]/50 ml-2">({recipe.reviews?.length || 0} reviews)</span>
                      </div>
                    </div>

                    <button
                      onClick={(e) => handleToggleFavorite(recipe.id, e)}
                      className="absolute top-2 right-2 p-1.5 rounded-full bg-[#F8EAE8] text-[#B97C70] border border-[#B97C70]/30 hover:bg-[#B97C70] hover:text-white transition-colors cursor-pointer"
                      title="Remove from favorites"
                    >
                      <Heart size={10} fill="currentColor" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Bio card */}
          <div className="mt-6 bg-white border border-[#E2EBE4] rounded-2xl p-5 shadow-rustic relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-[#E2EBE4]/10 rounded-full translate-x-8 -translate-y-8 pointer-events-none"></div>
            <h4 className="font-serif text-lg font-bold text-[#4A3B32] mb-2 flex items-center gap-1.5">
              🧚 Sprite Cooking Wisdom
            </h4>
            <p className="text-sm text-[#7E6C5F] italic leading-relaxed">
              "The secrets of a magical kitchen reside not in rare spices, but in the freshness of the crops, the care given to the shelf jars, and the joy of sharing warm baking with neighbors."
            </p>
          </div>
        </>
      )}

      {/* --- WRITE RECIPE MODAL FOR COOKBOOK --- */}
      {isWriteModalOpen && (
        <Modal
          label="Write a cookbook recipe"
          onClose={() => setIsWriteModalOpen(false)}
          className="max-w-lg max-h-[85vh] flex flex-col overflow-hidden"
        >
            <div className="p-5 border-b border-[#E2EBE4] flex justify-between items-center bg-[#F9F6F0]">
              <h3 className="font-serif text-xl font-bold text-[#4A3B32] flex items-center gap-2">
                📝 Spellbook: Write Recipe
              </h3>
              <button 
                onClick={() => setIsWriteModalOpen(false)}
                className="text-[#7E6C5F]/60 hover:text-[#B97C70] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveNewRecipe} className="p-6 space-y-4 overflow-y-auto flex-grow text-xs font-sans">
              {writeError && (
                <div className="bg-[#F8EAE8] border border-[#B97C70] text-[#B97C70] px-4 py-2 rounded-xl">
                  {writeError}
                </div>
              )}

              <div>
                <label className="block font-semibold text-[#7E6C5F] uppercase mb-1">
                  Recipe Title *
                </label>
                <input
                  type="text"
                  placeholder="e.g. Rosemary Honey Bread"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full bg-[#FDFBF7] border-2 border-[#E2EBE4] rounded-xl px-4 py-2 text-sm text-[#4A3B32] focus:outline-none focus:border-[#8F9E8B]"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-[#7E6C5F] uppercase mb-1">
                    Cooking Time (Minutes) *
                  </label>
                  <input
                    type="number"
                    value={newTime}
                    onChange={(e) => setNewTime(e.target.value)}
                    className="w-full bg-[#FDFBF7] border-2 border-[#E2EBE4] rounded-xl px-4 py-2 text-sm text-[#4A3B32] focus:outline-none focus:border-[#8F9E8B]"
                    required
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#7E6C5F] uppercase mb-1">
                    Category *
                  </label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    className="w-full bg-[#FDFBF7] border-2 border-[#E2EBE4] rounded-xl px-4 py-2 text-sm text-[#4A3B32] focus:outline-none focus:border-[#8F9E8B]"
                  >
                    <option value="Meal">Meal</option>
                    <option value="Snack">Snack</option>
                    <option value="Beverage">Beverage</option>
                    <option value="Dessert">Dessert</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#7E6C5F] uppercase mb-1">
                  Ingredients (One per line) *
                </label>
                <textarea
                  rows={4}
                  placeholder="e.g.&#10;2 cups organic flour&#10;1 tbsp raw honey"
                  value={newIngredients}
                  onChange={(e) => setNewIngredients(e.target.value)}
                  className="w-full bg-[#FDFBF7] border-2 border-[#E2EBE4] rounded-xl px-4 py-2 text-xs text-[#4A3B32] focus:outline-none focus:border-[#8F9E8B] font-mono leading-relaxed"
                  required
                />
              </div>

              <div>
                <label className="block font-semibold text-[#7E6C5F] uppercase mb-1">
                  Instructions (One step per line) *
                </label>
                <textarea
                  rows={4}
                  placeholder="e.g.&#10;Mix flour with yeast and warm water.&#10;Bake in the wooden oven for 30 minutes."
                  value={newInstructions}
                  onChange={(e) => setNewInstructions(e.target.value)}
                  className="w-full bg-[#FDFBF7] border-2 border-[#E2EBE4] rounded-xl px-4 py-2 text-xs text-[#4A3B32] focus:outline-none focus:border-[#8F9E8B] font-mono leading-relaxed"
                  required
                />
              </div>

              <div className="flex gap-4 pt-2">
                <button
                  type="button"
                  onClick={() => setIsWriteModalOpen(false)}
                  className="flex-1 key3d key-mist bg-[#E2EBE4] hover:bg-[#8F9E8B]/20 text-[#6D7E69] font-semibold py-3 px-4 rounded-xl cursor-pointer text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={writeSubmitting}
                  className="flex-grow key3d key-sage bg-[#8F9E8B] hover:bg-[#6D7E69] text-white font-semibold py-3 px-4 rounded-xl cursor-pointer text-xs shadow-sm flex items-center justify-center gap-1"
                >
                  {writeSubmitting ? 'Writing to collection...' : 'Write Recipe 🧚'}
                </button>
              </div>
            </form>
        </Modal>
      )}

      {/* --- CUSTOM RECIPE DETAILS MODAL --- */}
      {selectedCustomRecipe && (
        <Modal
          label={selectedCustomRecipe.title}
          onClose={() => setSelectedCustomRecipe(null)}
          className="max-w-lg max-h-[85vh] flex flex-col overflow-hidden"
        >
            <div className="p-5 border-b border-[#E2EBE4] flex justify-between items-center bg-[#F9F6F0]">
              <div>
                <span className="text-[10px] bg-[#E2EBE4] text-[#6D7E69] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider">
                  {selectedCustomRecipe.category}
                </span>
                <h3 className="font-serif text-2xl font-bold text-[#4A3B32] mt-1 leading-tight">
                  {selectedCustomRecipe.title}
                </h3>
              </div>
              <button 
                onClick={() => setSelectedCustomRecipe(null)}
                className="text-[#7E6C5F]/60 hover:text-[#B97C70] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-6 space-y-6 overflow-y-auto flex-grow text-xs leading-relaxed text-[#7E6C5F]">
              <div className="flex items-center gap-4 text-[#4A3B32] font-semibold bg-[#FAF3E3]/40 border border-[#FAF3E3] rounded-xl p-3">
                <Clock size={16} className="text-[#C87A53]" />
                <span>Cooking Time: {selectedCustomRecipe.cookingTime} minutes</span>
                {selectedCustomRecipe.isCustomizedVersion && (
                  <span className="ml-auto text-[#C87A53] italic">Modified version 🧚</span>
                )}
              </div>

              <div className="bg-[#F9F6F0] border border-[#E2EBE4] rounded-2xl p-5">
                <h4 className="font-serif text-sm font-bold text-[#4A3B32] mb-3 flex items-center gap-2">
                  <Utensils size={14} className="text-[#8F9E8B]" />
                  What you will need:
                </h4>
                <CheckList
                  key={selectedCustomRecipe._id}
                  items={selectedCustomRecipe.detailedIngredients}
                  className="space-y-1 text-sm text-[#4A3B32]"
                />
              </div>

              <div className="space-y-3">
                <h4 className="font-serif text-sm font-bold text-[#4A3B32] flex items-center gap-2">
                  <BookOpen size={14} className="text-[#D3A297]" />
                  How to make it:
                </h4>
                <CheckList
                  key={selectedCustomRecipe._id}
                  ordered
                  items={selectedCustomRecipe.instructions}
                  className="space-y-1.5 text-sm text-[#7E6C5F] leading-relaxed"
                />
              </div>
            </div>

            <div className="p-4 bg-[#F9F6F0] border-t border-[#E2EBE4] flex justify-end flex-shrink-0">
              <button
                onClick={() => setSelectedCustomRecipe(null)}
                className="key3d key-sage bg-[#8F9E8B] hover:bg-[#6D7E69] text-white font-semibold py-2 px-5 rounded-xl cursor-pointer text-xs transition-colors shadow-sm"
              >
                Close Cookbook
              </button>
            </div>
        </Modal>
      )}

    </div>
  );
};

export default ProfileView;
