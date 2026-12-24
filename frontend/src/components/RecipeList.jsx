import { useState, useEffect, useRef } from 'react';
import { ChefHat, X, Heart, Clock, Utensils, Star, Search, PlusCircle, User, RefreshCw, Send, Sparkle, Settings } from 'lucide-react';
import Tilt from './Tilt';
import Modal from './Modal';
import CheckList from './CheckList';

const RecipeList = ({ 
  pantryItems, 
  library,
  onLibraryChange,
  onCookbookChange,
  currentUser, 
  onUpdateUserFavorites,
  activeFilter,
  setActiveFilter,
  onSearchVibeChange,
  initiallySelectedRecipe,
  onClearInitiallySelectedRecipe
}) => {
  const [recipes, setRecipes] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Modals state
  const [selectedRecipe, setSelectedRecipe] = useState(null);
  const [isWriteModalOpen, setIsWriteModalOpen] = useState(false);

  // Review form state
  const [reviewerName, setReviewerName] = useState(currentUser?.name || '');
  const [ratingValue, setRatingValue] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewError, setReviewError] = useState('');

  // Custom recipe form state
  const [customTitle, setCustomTitle] = useState('');
  const [customImage, setCustomImage] = useState('');
  const [customSummary, setCustomSummary] = useState('');
  const [customDiet, setCustomDiet] = useState('Vegetarian');
  const [customIngredients, setCustomIngredients] = useState('');
  const [customInstructions, setCustomInstructions] = useState('');
  const [customSubmitting, setCustomSubmitting] = useState(false);
  const [customError, setCustomError] = useState('');

  // Recipe Customization Mode States
  const [isCustomizing, setIsCustomizing] = useState(false);
  const [customizedTitle, setCustomizedTitle] = useState('');
  const [customizedIngredients, setCustomizedIngredients] = useState('');
  const [customizedInstructions, setCustomizedInstructions] = useState('');
  const [customizedTime, setCustomizedTime] = useState(30);
  const [customizedCategory, setCustomizedCategory] = useState('Meal');
  const [customizingSubmitting, setCustomizingSubmitting] = useState(false);

  const startCustomization = () => {
    setCustomizedTitle(`${selectedRecipe.title} (My Version)`);
    setCustomizedIngredients(selectedRecipe.detailedIngredients ? selectedRecipe.detailedIngredients.join('\n') : '');
    setCustomizedInstructions(selectedRecipe.instructions ? selectedRecipe.instructions.join('\n') : '');
    setCustomizedTime(selectedRecipe.cookingTime || 30);
    setCustomizedCategory(selectedRecipe.category || 'Meal');
    setIsCustomizing(true);
  };

  const handleSaveCustomized = async (e) => {
    e.preventDefault();
    if (!currentUser || !selectedRecipe) return;
    setCustomizingSubmitting(true);

    try {
      const response = await fetch('/api/recipes/custom', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: customizedTitle,
          cookingTime: parseInt(customizedTime) || 30,
          detailedIngredients: customizedIngredients.split('\n').filter(i => i.trim() !== ''),
          instructions: customizedInstructions.split('\n').filter(i => i.trim() !== ''),
          category: customizedCategory,
          isCustomizedVersion: true,
          originalRecipeId: selectedRecipe.id
        })
      });
      const data = await response.json();
      if (data.success) {
        setIsCustomizing(false);
        setSelectedRecipe(null);
        onCookbookChange();
        alert('✨ Customized recipe version saved to your cookbook!');
      } else {
        alert('❌ Failed to save customized recipe: ' + data.error);
      }
    } catch (err) {
      alert('❌ Error saving customized version.');
    } finally {
      setCustomizingSubmitting(false);
    }
  };

  // AI Sprite Chat state
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState([
    { sender: 'sprite', text: 'Namaste! 🧑‍🍳 I am your elite Fusion Chef cooking assistant. Ask me "How do I make restaurant-style Paneer Butter Masala at home?" or "Give me a quick hack for a thick iced café latte"!' }
  ]);
  const [chatLoading, setChatLoading] = useState(false);
  const [isGeminiConnected, setIsGeminiConnected] = useState(null); // null until known
  const chatEndRef = useRef(null);

  useEffect(() => {
    if (!isChatOpen) return;
    fetch('/api/ai-chef/status')
      .then(response => response.json())
      .then(data => setIsGeminiConnected(data.success ? data.connected : null))
      .catch(() => setIsGeminiConnected(null));
  }, [isChatOpen]);

  // Scroll chat window to bottom
  useEffect(() => {
    if (chatEndRef.current) {
      // Scroll the chat box only: scrollIntoView would move the whole page too
      const box = chatEndRef.current.parentElement;
      box.scrollTo({ top: box.scrollHeight, behavior: 'smooth' });
    }
  }, [chatMessages, isChatOpen]);

  // Open recipe details when pre-selected from profile favorites
  useEffect(() => {
    if (initiallySelectedRecipe) {
      setSelectedRecipe(initiallySelectedRecipe);
      if (onClearInitiallySelectedRecipe) {
        onClearInitiallySelectedRecipe();
      }
    }
  }, [initiallySelectedRecipe]);

  const [activeCategory, setActiveCategory] = useState('all'); // 'all' | 'indian' | 'western' | 'cafe'

  // Load recipes from backend with optional search query or refresh action
  const fetchRecipes = async (query = '', isRefresh = false, retryCount = 0, category = activeCategory) => {
    setLoading(true);
    setError('');
    
    // Bubble up design vibe changes depending on category or search query
    if (onSearchVibeChange) {
      if (category !== 'all') {
        onSearchVibeChange(category);
      } else if (query.trim() === '') {
        onSearchVibeChange(null); // Revert to default
      } else {
        const lowerQ = query.toLowerCase();
        // Indian snacks / paneer check
        if (lowerQ.includes('paneer') || lowerQ.includes('potato') || lowerQ.includes('chilli') || lowerQ.includes('tikka') || lowerQ.includes('curry') || lowerQ.includes('fries') || lowerQ.includes('samosa') || lowerQ.includes('dosa') || lowerQ.includes('masala')) {
          onSearchVibeChange('indian');
        } else if (lowerQ.includes('pasta') || lowerQ.includes('creamy') || lowerQ.includes('alfredo') || lowerQ.includes('western') || lowerQ.includes('pancake') || lowerQ.includes('scone')) {
          onSearchVibeChange('western');
        } else if (lowerQ.includes('coffee') || lowerQ.includes('matcha') || lowerQ.includes('mojito') || lowerQ.includes('drink') || lowerQ.includes('iced') || lowerQ.includes('tea') || lowerQ.includes('chocolate')) {
          onSearchVibeChange('cafe');
        }
      }
    }

    try {
      let url = '/api/recipes/search';
      const params = [];
      if (query.trim() !== '') {
        params.push(`query=${encodeURIComponent(query)}`);
      } else {
        // If query is empty, load trending & cravings by default
        params.push('cravings=true');
      }
      if (isRefresh) params.push('refresh=true');
      
      // Inject user interests and theme to personalize the recommendation scoring
      if (currentUser) {
        if (currentUser.selectedTheme) params.push(`theme=${encodeURIComponent(currentUser.selectedTheme)}`);
        if (currentUser.interests) {
          if (currentUser.interests.cuisines?.length > 0) {
            params.push(`cuisines=${encodeURIComponent(currentUser.interests.cuisines.join(','))}`);
          }
          if (currentUser.interests.tastes?.length > 0) {
            params.push(`tastes=${encodeURIComponent(currentUser.interests.tastes.join(','))}`);
          }
          if (currentUser.interests.dietary) {
            params.push(`dietary=${encodeURIComponent(currentUser.interests.dietary)}`);
          }
        }
      }
      
      if (params.length > 0) {
        url += '?' + params.join('&');
      }
      
      const response = await fetch(url);
      const data = await response.json();
      if (data.success) {
        // Perform frontend filtering if a category is selected
        let finalRecipesList = data.recipes;
        if (category === 'indian') {
          finalRecipesList = data.recipes.filter(r => {
            const title = r.title.toLowerCase();
            return title.includes('paneer') || title.includes('potato') || title.includes('tikka') || title.includes('fries') || title.includes('curry') || title.includes('dosa') || title.includes('bhaji') || title.includes('biryani') || title.includes('chai') || title.includes('masala');
          });
        } else if (category === 'western') {
          finalRecipesList = data.recipes.filter(r => {
            const title = r.title.toLowerCase();
            return title.includes('pasta') || title.includes('creamy') || title.includes('mac') || title.includes('scone') || title.includes('pancake') || title.includes('galette') || title.includes('chicken');
          });
        } else if (category === 'cafe') {
          finalRecipesList = data.recipes.filter(r => {
            const title = r.title.toLowerCase();
            return title.includes('coffee') || title.includes('matcha') || title.includes('mojito') || title.includes('chocolate') || title.includes('chai') || title.includes('tea') || title.includes('drink');
          });
        }

        setRecipes(finalRecipesList);
        
        // Dynamically match search results vibe to styling
        if (query.trim() !== '' && finalRecipesList.length > 0 && onSearchVibeChange && category === 'all') {
          const firstTitle = finalRecipesList[0].title.toLowerCase();
          if (firstTitle.includes('paneer') || firstTitle.includes('potato') || firstTitle.includes('tikka') || firstTitle.includes('fries') || firstTitle.includes('curry') || firstTitle.includes('samosa') || firstTitle.includes('dosa') || firstTitle.includes('masala')) {
            onSearchVibeChange('indian');
          } else if (firstTitle.includes('pasta') || firstTitle.includes('creamy') || firstTitle.includes('alfredo') || firstTitle.includes('western') || firstTitle.includes('pancake')) {
            onSearchVibeChange('western');
          } else if (firstTitle.includes('coffee') || firstTitle.includes('matcha') || firstTitle.includes('mojito') || firstTitle.includes('drink') || firstTitle.includes('tea')) {
            onSearchVibeChange('cafe');
          }
        }
      } else {
        setError('Could not find any recipes.');
      }
    } catch (err) {
      if (retryCount < 3) {
        console.warn(`Fetch recipes failed, retrying in ${(retryCount + 1) * 1000}ms...`);
        setTimeout(() => {
          fetchRecipes(query, isRefresh, retryCount + 1, category);
        }, (retryCount + 1) * 1000);
      } else {
        setError('Failed to fetch recipes. Server offline?');
      }
    } finally {
      if (retryCount === 0 || error === '') {
        setLoading(false);
      }
    }
  };

  // Initial load
  useEffect(() => {
    fetchRecipes(searchQuery, false, 0, activeCategory);
  }, [pantryItems, currentUser?._id, currentUser?.selectedTheme, activeCategory]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchRecipes(searchQuery, false, 0, activeCategory);
  };

  const handleRefreshRecipes = () => {
    fetchRecipes(searchQuery, true, 0, activeCategory);
  };

  // Custom Chat Markdown Formatter
  const renderFormattedChatText = (text) => {
    if (!text) return null;
    
    const lines = text.split('\n');
    return lines.map((line, idx) => {
      let content = line;
      
      // Parse headers
      if (content.startsWith('### ')) {
        return <h4 key={idx} className="font-serif text-xs font-bold text-[#4A3B32] mt-3 mb-1">{content.replace('### ', '')}</h4>;
      }
      if (content.startsWith('## ')) {
        return <h3 key={idx} className="font-serif text-sm font-bold text-[#4A3B32] mt-4 mb-1.5">{content.replace('## ', '')}</h3>;
      }
      
      // Parse bullets
      const isBullet = content.startsWith('- ') || content.startsWith('* ');
      if (isBullet) {
        content = content.substring(2);
      }
      
      // Parse bold tags **text**
      const parts = content.split('**');
      const parsedLine = parts.map((part, pIdx) => {
        if (pIdx % 2 === 1) {
          return <strong key={pIdx} className="font-bold text-[#4A3B32]">{part}</strong>;
        }
        const ticks = part.split('`');
        return ticks.map((subPart, sIdx) => {
          if (sIdx % 2 === 1) {
            return <code key={sIdx} className="bg-[#E2EBE4] px-1 rounded text-[10px] font-mono text-[#C87A53]">{subPart}</code>;
          }
          return subPart;
        });
      });

      if (isBullet) {
        return (
          <div key={idx} className="flex items-start gap-1 pl-2 mt-0.5 text-xs text-[#7E6C5F]">
            <span className="text-[#C87A53]">•</span>
            <span>{parsedLine}</span>
          </div>
        );
      }
      
      return <p key={idx} className="mt-0.5 leading-relaxed text-xs text-[#7E6C5F]">{parsedLine}</p>;
    });
  };

  // AI Sprite Chat Submit
  const handleSendChatMessage = async (e) => {
    e.preventDefault();
    if (chatInput.trim() === '') return;

    const userMessage = chatInput;
    setChatMessages(prev => [...prev, { sender: 'user', text: userMessage }]);
    setChatInput('');
    setChatLoading(true);

    try {
      const response = await fetch('/api/ai-chef', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          message: userMessage,
          history: chatMessages.slice(1).filter(m => !m.isError).map(m => ({ sender: m.sender, text: m.text }))
        })
      });
      const data = await response.json();
      if (data.success) {
        setChatMessages(prev => [...prev, { sender: 'sprite', text: data.reply }]);
      } else {
        setChatMessages(prev => [...prev, { sender: 'sprite', text: data.error || "🍄 My copper kettle spilled! Let's try that query again.", isError: true }]);
      }
    } catch (err) {
      setChatMessages(prev => [...prev, { sender: 'sprite', text: 'The server is not responding. Check that it is running, then try again.', isError: true }]);
    } finally {
      setChatLoading(false);
    }
  };

  // Favorite Heart Toggle
  const handleToggleFavorite = async (recipeId, e) => {
    e.stopPropagation();
    if (!currentUser) return;

    try {
      const response = await fetch('/api/users/favorite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ recipeId })
      });
      const data = await response.json();
      if (data.success) {
        onUpdateUserFavorites(data.data);
      }
    } catch (err) {
      console.error("Error toggling favorite:", err);
    }
  };

  // Submit Rating / Review
  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!ratingValue) {
      setReviewError('Please select a star rating.');
      return;
    }
    setReviewError('');
    setReviewSubmitting(true);

    try {
      const response = await fetch(`/api/recipes/${selectedRecipe.id}/review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: reviewerName || 'Guest Chef',
          rating: ratingValue,
          comment: reviewComment
        })
      });
      const data = await response.json();
      if (data.success) {
        setRecipes(prev => prev.map(r => r.id === selectedRecipe.id ? data.data : r));
        setSelectedRecipe(data.data);
        onLibraryChange();
        setReviewComment('');
        setRatingValue(5);
      } else {
        setReviewError(data.error || 'Failed to submit review.');
      }
    } catch (err) {
      setReviewError('Network error. Failed to post review.');
    } finally {
      setReviewSubmitting(false);
    }
  };

  // Create Custom Recipe
  const handleCreateCustomRecipe = async (e) => {
    e.preventDefault();
    if (!customTitle || !customIngredients || !customInstructions) {
      setCustomError('Please fill in required fields.');
      return;
    }
    setCustomError('');
    setCustomSubmitting(true);

    const ingredientsArray = customIngredients.split('\n').filter(i => i.trim() !== '');
    const instructionsArray = customInstructions.split('\n').filter(i => i.trim() !== '');

    try {
      const response = await fetch('/api/recipes/shared', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: customTitle,
          image: customImage || undefined,
          summary: customSummary || undefined,
          diet: customDiet,
          detailedIngredients: ingredientsArray,
          instructions: instructionsArray
        })
      });
      const data = await response.json();
      if (data.success) {
        setRecipes(prev => [data.data, ...prev]);
        onLibraryChange();
        setIsWriteModalOpen(false);
        setCustomTitle('');
        setCustomImage('');
        setCustomSummary('');
        setCustomDiet('Vegetarian');
        setCustomIngredients('');
        setCustomInstructions('');
      } else {
        setCustomError(data.error || 'Failed to save recipe.');
      }
    } catch (err) {
      setCustomError('Network error. Failed to save recipe.');
    } finally {
      setCustomSubmitting(false);
    }
  };

  const getFilteredRecipes = () => {
    if (activeFilter === 'all') return recipes;

    // Favourites and shared recipes come from everything saved, not just the current results
    const cleanQuery = searchQuery.toLowerCase().trim();
    let result = library.filter(recipe => recipe.title.toLowerCase().includes(cleanQuery));

    if (activeFilter === 'favorites') {
      const userFavs = currentUser?.favorites || [];
      result = result.filter(recipe => userFavs.includes(recipe.id));
    } else if (activeFilter === 'shared') {
      result = result.filter(recipe => recipe.createdBy !== undefined);
    }

    return result;
  };

  const filteredRecipes = getFilteredRecipes();

  const getDietBadgeColor = (diet) => {
    switch (diet) {
      case 'Vegetarian': return 'bg-[#E2EBE4] text-[#6D7E69] border-[#8F9E8B]/30';
      case 'Contains Eggs': return 'bg-[#FAF3E3] text-[#C87A53] border-[#C87A53]/30';
      case 'Non-Vegetarian': return 'bg-[#F8EAE8] text-[#B97C70] border-[#B97C70]/30';
      default: return 'bg-[#E2EBE4] text-[#6D7E69] border-[#8F9E8B]/30';
    }
  };

  return (
    <div className="space-y-6 enter">
      
      {/* Search and Filters Bar */}
      <div className="bg-[#F9F6F0] p-6 rounded-3xl border border-[#E2EBE4] space-y-4 shadow-rustic">
        <div className="flex flex-col lg:flex-row items-center justify-between gap-4">
          <div>
            <h3 className="font-serif text-2xl text-[#4A3B32] flex items-center gap-2">
              <ChefHat className="text-[#8F9E8B]" size={24} />
              Cottage Recipe Grimoire
            </h3>
            <p className="text-sm text-[#7E6C5F] mt-1">
              Search magical dishes, save your favorites, and write your own recipes! 🔮📝
            </p>
          </div>

          <div className="flex gap-3 w-full lg:w-auto">
            <button
              onClick={() => setIsChatOpen(!isChatOpen)}
              className={`flex-1 lg:flex-none font-semibold py-2.5 px-4 rounded-xl cursor-pointer text-xs flex items-center justify-center gap-1.5 key3d key-cream border ${
                isChatOpen 
                  ? 'bg-[#E2EBE4] text-[#6D7E69] border-[#8F9E8B]/40'
                  : 'bg-[#FAF3E3] text-[#C87A53] border-[#C87A53]/30 hover:bg-[#FAF3E3]/80'
              }`}
            >
              <Sparkle size={15} />
              {isChatOpen ? 'Close Sprite Chat' : 'Ask Recipe Sprite'}
            </button>
            <button
              onClick={() => setIsWriteModalOpen(true)}
              className="flex-1 lg:flex-none key3d key-sage bg-[#8F9E8B] hover:bg-[#6D7E69] text-white font-semibold py-2.5 px-4 rounded-xl cursor-pointer text-xs flex items-center justify-center gap-1.5 shadow-sm"
            >
              <PlusCircle size={15} />
              Write Recipe
            </button>
            <button
              onClick={handleRefreshRecipes}
              className="p-2.5 key3d key-rose bg-[#D3A297] hover:bg-[#B97C70] text-white rounded-xl cursor-pointer shadow-sm flex items-center justify-center"
              title="Refresh with new random recipes"
            >
              <RefreshCw size={16} />
            </button>
          </div>
        </div>

        {/* Search Bar Form & Filtering Tabs */}
        <div className="flex flex-col sm:flex-row items-center gap-4 pt-4 border-t border-[#E2EBE4]/60">
          
          <form onSubmit={handleSearchSubmit} className="relative w-full sm:flex-grow flex gap-2">
            <div className="relative flex-grow">
              <input
                type="text"
                placeholder="Search any dish (e.g. pancake, biryani, sushi, ramen...)"
                value={searchQuery}
                onChange={(e) => {
                  const val = e.target.value;
                  setSearchQuery(val);
                  if (val.trim() === '' && onSearchVibeChange) {
                    onSearchVibeChange(null);
                  }
                }}
                className="w-full bg-[#FDFBF7] border-2 border-[#E2EBE4] rounded-xl pl-10 pr-4 py-2 text-sm text-[#4A3B32] focus:outline-none focus:border-[#8F9E8B] placeholder-[#7E6C5F]/40"
              />
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#7E6C5F]/50">
                <Search size={16} />
              </div>
            </div>
            <button
              type="submit"
              className="key3d key-sage bg-[#8F9E8B] hover:bg-[#6D7E69] text-white px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer shadow-sm flex items-center gap-1"
            >
              Search
            </button>
          </form>

          {/* Filters */}
          <div className="tray flex rounded-xl p-1.5 gap-1 w-full sm:w-auto flex-shrink-0 text-xs font-semibold text-[#7E6C5F]">
            <button
              onClick={() => setActiveFilter('all')}
              className={`flex-1 sm:flex-none tray-key px-4 py-2 rounded-lg cursor-pointer ${
                activeFilter === 'all' ? 'is-active text-[#6D7E69]' : 'hover:text-[#4A3B32]'
              }`}
            >
              All Recipes
            </button>
            <button
              onClick={() => setActiveFilter('favorites')}
              className={`flex-1 sm:flex-none tray-key px-4 py-2 rounded-lg cursor-pointer flex items-center justify-center gap-1 ${
                activeFilter === 'favorites' ? 'is-active text-[#6D7E69]' : 'hover:text-[#4A3B32]'
              }`}
            >
              ❤️ Favorites
            </button>
            <button
              onClick={() => setActiveFilter('shared')}
              className={`flex-1 sm:flex-none tray-key px-4 py-2 rounded-lg cursor-pointer flex items-center justify-center gap-1 ${
                activeFilter === 'shared' ? 'is-active text-[#6D7E69]' : 'hover:text-[#4A3B32]'
              }`}
            >
              📝 Shared
            </button>
          </div>

        </div>

        {/* Category Vibe Selector Tabs */}
        <div className="pt-3 flex flex-wrap gap-2 text-xs font-semibold">
          <span className="text-[#7E6C5F] self-center mr-1">Vibe Categories:</span>
          <button
            onClick={() => setActiveCategory('all')}
            aria-pressed={activeCategory === 'all'}
            className={`chip3d px-3 py-1.5 rounded-full border cursor-pointer ${
              activeCategory === 'all'
                ? 'bg-[#8F9E8B] text-white border-[#8F9E8B]'
                : 'bg-white text-[#7E6C5F] border-[#E2EBE4] hover:bg-[#E2EBE4]/20'
            }`}
          >
            ⭐ Show All
          </button>
          <button
            onClick={() => setActiveCategory('indian')}
            aria-pressed={activeCategory === 'indian'}
            className={`chip3d px-3 py-1.5 rounded-full border cursor-pointer ${
              activeCategory === 'indian'
                ? 'bg-[#D06A3B] text-white border-[#D06A3B] shadow-sm'
                : 'bg-white text-[#D06A3B] border-[#F1DDC6] hover:bg-[#FEF1E2]'
            }`}
          >
            🍢 Indian & Snacks
          </button>
          <button
            onClick={() => setActiveCategory('western')}
            aria-pressed={activeCategory === 'western'}
            className={`chip3d px-3 py-1.5 rounded-full border cursor-pointer ${
              activeCategory === 'western'
                ? 'bg-[#C04C36] text-white border-[#C04C36] shadow-sm'
                : 'bg-white text-[#C04C36] border-[#E0DCD3] hover:bg-[#F0ECE1]'
            }`}
          >
            🍝 Western & Pasta
          </button>
          <button
            onClick={() => setActiveCategory('cafe')}
            aria-pressed={activeCategory === 'cafe'}
            className={`chip3d px-3 py-1.5 rounded-full border cursor-pointer ${
              activeCategory === 'cafe'
                ? 'bg-[#568D74] text-white border-[#568D74] shadow-sm'
                : 'bg-white text-[#568D74] border-[#D2EAE0] hover:bg-[#EBF7F2]'
            }`}
          >
            ☕ Drinks & Café
          </button>
        </div>

      </div>

      {/* Curated Cravings & Trending Section Header */}
      {searchQuery.trim() === '' && activeFilter === 'all' && (
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 bg-gradient-to-r from-[#FEF1E2]/40 to-transparent p-4 rounded-2xl border-l-4 border-[#D06A3B]">
          <div>
            <h4 className="font-serif text-xl font-bold text-[#4A3B32] flex items-center gap-1.5">
              🔥 Trending & Cottage Cravings
            </h4>
            <p className="text-xs text-[#7E6C5F] mt-0.5">
              Loved by the cottage circle (Paneer specialties, loaded fries, cold coffee, and comforting pasta).
            </p>
          </div>
          <button
            onClick={handleRefreshRecipes}
            className="flex items-center gap-1.5 bg-white border border-[#E2EBE4] hover:border-[#D06A3B] text-xs font-bold text-[#D06A3B] hover:text-[#B75428] px-4 py-2 rounded-full chip3d cursor-pointer group"
          >
            <RefreshCw size={12} className="group-hover:rotate-180 transition-transform duration-500" />
            Refresh Cravings 🔄
          </button>
        </div>
      )}

      {/* AI SPRITE RECIPE CHATBOX */}
      {isChatOpen && (
        <div className="bg-[#FAF6EE] border-2 border-[#E7DEC9] rounded-3xl p-6 shadow-rustic enter">
          <div className="flex items-center justify-between pb-3 border-b border-[#E7DEC9] mb-4">
            <h4 className="font-serif text-lg font-bold text-[#4A3B32] flex items-center gap-2">
              <Sparkle className="text-[#C87A53]" size={16} />
              Ask the AI Fusion Chef 🧑‍🍳
            </h4>
            {isGeminiConnected !== null && (
              <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${isGeminiConnected ? 'bg-[#E2EBE4] text-[#6D7E69]' : 'bg-[#F8EAE8] text-[#B97C70]'}`}>
                {isGeminiConnected ? 'Gemini Chef Active' : 'Gemini not connected'}
              </span>
            )}
          </div>

          <div className="h-64 overflow-y-auto border border-[#E7DEC9] bg-[#FDFBF7] rounded-2xl p-4 space-y-3 mb-4 text-xs shadow-inner">
            {chatMessages.map((msg, index) => (
              <div 
                key={index} 
                className={`flex gap-2.5 max-w-[85%] ${msg.sender === 'user' ? 'ml-auto flex-row-reverse' : ''}`}
              >
                {msg.sender === 'sprite' ? (
                  <div className="w-6 h-6 bg-[#FAF3E3] border border-[#C87A53]/25 rounded-full flex-shrink-0 flex items-center justify-center text-xs shadow-sm">
                    🧑‍🍳
                  </div>
                ) : (
                  <div className="w-6 h-6 bg-[#E2EBE4] border border-[#8F9E8B]/25 rounded-full flex-shrink-0 flex items-center justify-center text-xs shadow-sm">
                    👤
                  </div>
                )}
                <div 
                  className={`p-3 rounded-2xl leading-relaxed ${
                    msg.sender === 'sprite' 
                      ? 'bg-[#FAF6EE] text-[#4A3B32] border border-[#E7DEC9]' 
                      : 'bg-[#8F9E8B] text-white'
                  }`}
                >
                  {msg.sender === 'sprite' ? renderFormattedChatText(msg.text) : <p>{msg.text}</p>}
                </div>
              </div>
            ))}
            {chatLoading && (
              <div className="flex gap-2.5 items-center text-[#7E6C5F] italic">
                <div className="w-6 h-6 bg-[#FAF3E3] rounded-full flex items-center justify-center animate-bounce">🧑‍🍳</div>
                <span>The Chef is writing the recipe scroll...</span>
              </div>
            )}
            <div ref={chatEndRef}></div>
          </div>

          <form onSubmit={handleSendChatMessage} className="flex gap-2">
            <input
              type="text"
              placeholder="Ask fusion tips (e.g. How to make Paneer Butter Masala? or thick iced latte hack?)..."
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              className="flex-grow bg-[#FDFBF7] border-2 border-[#E2EBE4] rounded-xl px-4 py-2.5 text-xs text-[#4A3B32] focus:outline-none focus:border-[#8F9E8B]"
              required
            />
            <button
              type="submit"
              disabled={chatLoading}
              className="key3d key-clay bg-[#C87A53] hover:bg-[#A15A36] text-white p-2.5 rounded-xl cursor-pointer shadow-sm flex items-center justify-center transition-colors"
            >
              <Send size={16} />
            </button>
          </form>
        </div>
      )}

      {error && (
        <div className="bg-[#F8EAE8] border border-[#B97C70] text-[#B97C70] px-4 py-2.5 rounded-2xl text-sm">
          {error}
        </div>
      )}

      {loading && (
        <div className="text-center py-16">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#8F9E8B] mx-auto"></div>
          <p className="mt-4 font-serif text-lg text-[#7E6C5F] italic">Consulting spellbooks...</p>
        </div>
      )}

      {!loading && filteredRecipes.length === 0 && (
        <div className="text-center py-16 bg-[#F9F6F0] rounded-3xl border border-dashed border-[#E2EBE4] p-8">
          <p className="font-serif text-lg text-[#7E6C5F] italic">No recipes matched your filters.</p>
          <p className="text-xs text-[#7E6C5F]/70 mt-1">Try spelling the dish name differently or search by a single ingredient!</p>
        </div>
      )}

      {/* Recipe Grid */}
      {!loading && filteredRecipes.length > 0 && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-7">
          {filteredRecipes.map((recipe, index) => {
            const isFav = currentUser?.favorites?.includes(recipe.id);
            return (
              <div key={recipe.id} className="enter-3d" style={{ animationDelay: `${Math.min(index, 8) * 55}ms` }}>
              <Tilt max={9} className="h-full">
              <div
                className="recipe-card h-full bg-white shadow-rustic transition-shadow duration-300 flex flex-col floral-border p-4 cursor-pointer group relative"
                onClick={() => setSelectedRecipe(recipe)}
              >
                <div className="lift-1 h-48 w-full relative">
                  <div className="recipe-photo h-full w-full rounded-2xl overflow-hidden relative">
                  <img 
                    src={recipe.image} 
                    alt={recipe.title} 
                    className="w-full h-full object-cover group-hover:scale-108 transition-transform duration-700"
                    onError={(e) => {
                      e.target.src = "https://images.unsplash.com/photo-1495521821757-a1efb6729352?auto=format&fit=crop&q=80&w=600";
                    }}
                  />
                  <div className="glare" />
                  </div>

                  <span className={`lift-2 absolute top-2 left-2 text-[10px] font-bold px-2 py-0.5 rounded-full shadow-sm border ${getDietBadgeColor(recipe.diet)}`}>
                    {recipe.diet === 'Vegetarian' && '🟢 Veg'}
                    {recipe.diet === 'Contains Eggs' && '🥚 Contains Eggs'}
                    {recipe.diet === 'Non-Vegetarian' && '🔴 Non-Veg'}
                  </span>

                  {recipe.seasonalStamp && (
                    <span className="lift-2 absolute bottom-2 left-2 bg-[#FAF3E3]/90 text-[#C87A53] text-[9px] font-bold px-2 py-0.5 rounded-full border border-[#C87A53]/35 shadow-sm">
                      {recipe.seasonalStamp}
                    </span>
                  )}

                  {currentUser && (
                    <button
                      onClick={(e) => handleToggleFavorite(recipe.id, e)}
                      aria-pressed={isFav}
                      aria-label={isFav ? `Remove ${recipe.title} from favorites` : `Add ${recipe.title} to favorites`}
                      className={`lift-2 absolute top-2 right-2 p-2.5 rounded-full shadow-rustic transition-colors border cursor-pointer ${
                        isFav 
                          ? 'bg-[#F8EAE8] text-[#B97C70] border-[#B97C70]/30' 
                          : 'bg-[#FDFBF7]/90 text-[#7E6C5F]/60 border-[#E2EBE4] hover:text-[#B97C70]'
                      }`}
                    >
                      <Heart key={String(isFav)} size={16} className="heart-pop" fill={isFav ? "currentColor" : "none"} />
                    </button>
                  )}
                </div>

                <div className="lift-1 p-2 pt-4 flex-grow flex flex-col justify-between font-sans">
                  <div>
                    <h4 className="font-serif font-bold text-base text-[#4A3B32] leading-tight group-hover:text-[#B97C70] transition-colors">
                      {recipe.title}
                    </h4>
                    <p className="text-xs text-[#7E6C5F]/80 line-clamp-2 mt-1 mb-3">
                      {recipe.summary}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 text-[10px] font-semibold text-[#C87A53] mb-3">
                    <Star size={10} fill="currentColor" />
                    <span>
                      {recipe.reviews?.length > 0 
                        ? `${(recipe.reviews.reduce((acc, curr) => acc + curr.rating, 0) / recipe.reviews.length).toFixed(1)} (${recipe.reviews.length} ${recipe.reviews.length === 1 ? 'review' : 'reviews'})`
                        : 'No reviews yet'
                      }
                    </span>
                    {recipe.createdBy && (
                      <span className="text-[#7E6C5F]/50 ml-auto flex items-center gap-0.5">
                        <User size={10} /> Shared by {recipe.createdBy}
                      </span>
                    )}
                  </div>

                  <button className="w-full text-xs font-bold text-[#B97C70] group-hover:underline text-center border-t border-[#E2EBE4]/30 pt-3">
                    View Recipe Details →
                  </button>
                </div>
              </div>
              </Tilt>
              </div>
            );
          })}
        </div>
      )}

      {/* DETAILED RECIPE DETAILS MODAL */}
      {selectedRecipe && (
        <Modal
          label={selectedRecipe.title}
          onClose={() => { setSelectedRecipe(null); setIsCustomizing(false); }}
          dismissable={!isCustomizing}
          className="max-w-2xl max-h-[85vh] flex flex-col overflow-hidden"
        >
            
            <div className="h-48 relative w-full flex-shrink-0">
              <img 
                src={selectedRecipe.image} 
                alt={selectedRecipe.title} 
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.target.src = "https://images.unsplash.com/photo-1495521821757-a1efb6729352?auto=format&fit=crop&q=80&w=600";
                }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#FDFBF7] to-transparent"></div>
              
              <button 
                onClick={() => { setSelectedRecipe(null); setIsCustomizing(false); }}
                className="absolute top-4 right-4 bg-[#FDFBF7]/90 text-[#4A3B32] p-2 rounded-full hover:bg-white transition-colors shadow-md cursor-pointer"
              >
                <X size={18} />
              </button>

              <div className="absolute bottom-4 left-6 flex gap-2">
                <span className={`text-xs font-bold px-3 py-1 rounded-full border shadow-sm ${getDietBadgeColor(selectedRecipe.diet)}`}>
                  {selectedRecipe.diet}
                </span>
                {selectedRecipe.createdBy && (
                  <span className="bg-[#E2EBE4] text-[#6D7E69] text-xs font-bold px-3 py-1 rounded-full border border-[#8F9E8B]/30 shadow-sm">
                    👤 Shared by {selectedRecipe.createdBy}
                  </span>
                )}
              </div>
            </div>

            <div className="p-6 md:p-8 space-y-6 overflow-y-auto flex-grow font-sans">
              {isCustomizing ? (
                <form onSubmit={handleSaveCustomized} className="space-y-4 text-xs">
                  <div>
                    <label className="block text-[10px] font-bold text-[#7E6C5F] uppercase tracking-wider mb-1">
                      Customized Title
                    </label>
                    <input
                      type="text"
                      value={customizedTitle}
                      onChange={(e) => setCustomizedTitle(e.target.value)}
                      className="w-full bg-[#FDFBF7] border-2 border-[#E2EBE4] rounded-xl px-4 py-2 text-sm text-[#4A3B32] focus:outline-none focus:border-[#8F9E8B]"
                      required
                    />
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-bold text-[#7E6C5F] uppercase tracking-wider mb-1">
                        Cooking Time (min)
                      </label>
                      <input
                        type="number"
                        value={customizedTime}
                        onChange={(e) => setCustomizedTime(e.target.value)}
                        className="w-full bg-[#FDFBF7] border-2 border-[#E2EBE4] rounded-xl px-4 py-2 text-sm text-[#4A3B32] focus:outline-none focus:border-[#8F9E8B]"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-[#7E6C5F] uppercase tracking-wider mb-1">
                        Category
                      </label>
                      <select
                        value={customizedCategory}
                        onChange={(e) => setCustomizedCategory(e.target.value)}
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
                    <label className="block text-[10px] font-bold text-[#7E6C5F] uppercase tracking-wider mb-1">
                      Ingredients (One per line)
                    </label>
                    <textarea
                      rows={5}
                      value={customizedIngredients}
                      onChange={(e) => setCustomizedIngredients(e.target.value)}
                      placeholder="e.g. 200g tofu (swapped for paneer)&#10;1 cup oat milk (swapped for whole milk)"
                      className="w-full bg-[#FDFBF7] border-2 border-[#E2EBE4] rounded-xl px-4 py-2 text-xs text-[#4A3B32] focus:outline-none focus:border-[#8F9E8B] font-mono leading-relaxed"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-[#7E6C5F] uppercase tracking-wider mb-1">
                      Instructions (One step per line)
                    </label>
                    <textarea
                      rows={5}
                      value={customizedInstructions}
                      onChange={(e) => setCustomizedInstructions(e.target.value)}
                      className="w-full bg-[#FDFBF7] border-2 border-[#E2EBE4] rounded-xl px-4 py-2 text-xs text-[#4A3B32] focus:outline-none focus:border-[#8F9E8B] font-mono leading-relaxed"
                      required
                    />
                  </div>

                  <div className="flex gap-4 pt-2">
                    <button
                      type="button"
                      onClick={() => setIsCustomizing(false)}
                      className="flex-1 key3d key-mist bg-[#E2EBE4] hover:bg-[#8F9E8B]/20 text-[#6D7E69] font-semibold py-2.5 px-4 rounded-xl cursor-pointer text-xs"
                    >
                      Cancel Customization
                    </button>
                    <button
                      type="submit"
                      disabled={customizingSubmitting}
                      className="flex-grow key3d key-sage bg-[#8F9E8B] hover:bg-[#6D7E69] text-white font-semibold py-2.5 px-4 rounded-xl cursor-pointer text-xs shadow-sm"
                    >
                      {customizingSubmitting ? 'Saving version...' : 'Save My Version 🧚'}
                    </button>
                  </div>
                </form>
              ) : (
                <>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E2EBE4]/60">
                    <div className="flex-grow">
                      <h3 className="font-serif text-2xl font-bold text-[#4A3B32] leading-tight">
                        {selectedRecipe.title}
                      </h3>
                      <p className="text-xs text-[#7E6C5F] mt-1.5 italic font-serif leading-relaxed">
                        {selectedRecipe.summary}
                      </p>
                    </div>
                    {currentUser && (
                      <button
                        onClick={startCustomization}
                        className="bg-[#FAF3E3] key3d key-cream border border-[#C87A53]/35 text-[#C87A53] hover:bg-[#C87A53] hover:text-white text-xs font-bold py-2 px-4 rounded-xl shadow-sm cursor-pointer flex items-center justify-center gap-1.5 self-start sm:self-center flex-shrink-0"
                      >
                        <Settings size={13} />
                        Customize This Recipe
                      </button>
                    )}
                  </div>

              <div className="bg-[#F9F6F0] border border-[#E2EBE4] rounded-2xl p-5">
                <h4 className="font-serif text-base font-bold text-[#4A3B32] mb-3 flex items-center gap-2">
                  <Utensils size={15} className="text-[#8F9E8B]" />
                  What you will need:
                </h4>
                <CheckList
                  key={selectedRecipe.id}
                  items={selectedRecipe.detailedIngredients}
                  className="grid sm:grid-cols-2 gap-1 text-sm text-[#4A3B32]"
                />
              </div>

              <div className="space-y-3">
                <h4 className="font-serif text-base font-bold text-[#4A3B32] flex items-center gap-2">
                  <Clock size={15} className="text-[#D3A297]" />
                  How to make it:
                </h4>
                <CheckList
                  key={selectedRecipe.id}
                  ordered
                  items={selectedRecipe.instructions}
                  className="space-y-1.5 text-sm text-[#7E6C5F] leading-relaxed"
                />
              </div>

              <div className="border-t border-[#E2EBE4]/60 pt-6 space-y-4">
                <h4 className="font-serif text-base font-bold text-[#4A3B32]">
                  Reviews & Community Ratings 🍄
                </h4>

                <div className="space-y-3">
                  {(!selectedRecipe.reviews || selectedRecipe.reviews.length === 0) ? (
                    <p className="text-xs text-[#7E6C5F] italic">No ratings yet. Be the first to leave a cottage review!</p>
                  ) : (
                    selectedRecipe.reviews.map((rev, index) => (
                      <div key={index} className="bg-[#F9F6F0]/60 border border-[#E2EBE4]/40 rounded-xl p-3 space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-[#4A3B32]">{rev.name}</span>
                          <span className="text-[10px] text-[#7E6C5F]/60">{new Date(rev.date).toLocaleDateString()}</span>
                        </div>
                        <div className="flex gap-0.5 text-[#C87A53]">
                          {[...Array(5)].map((_, i) => (
                            <Star 
                              key={i} 
                              size={10} 
                              fill={i < rev.rating ? "currentColor" : "none"} 
                              className={i < rev.rating ? "text-[#C87A53]" : "text-[#7E6C5F]/20"}
                            />
                          ))}
                        </div>
                        {rev.comment && (
                          <p className="text-xs text-[#7E6C5F] font-serif leading-relaxed italic">
                            "{rev.comment}"
                          </p>
                        )}
                      </div>
                    ))
                  )}
                </div>

                <form onSubmit={handleSubmitReview} className="bg-[#FDFBF7] border border-[#E2EBE4] rounded-2xl p-4 space-y-3">
                  <span className="block text-xs font-bold text-[#4A3B32]">Leave your review:</span>
                  
                  {reviewError && (
                    <div className="bg-[#F8EAE8] border border-[#B97C70] text-[#B97C70] px-3 py-1 text-[10px] rounded-lg">
                      {reviewError}
                    </div>
                  )}

                  <div className="flex items-center gap-3">
                    <span className="text-xs text-[#7E6C5F]">Rating:</span>
                    <div className="flex gap-1.5">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setRatingValue(star)}
                          className="text-[#C87A53] hover:scale-110 transition-transform cursor-pointer"
                        >
                          <Star size={18} fill={star <= ratingValue ? "currentColor" : "none"} />
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      placeholder="Your Name (e.g. Sprite Chef)"
                      value={reviewerName}
                      onChange={(e) => setReviewerName(e.target.value)}
                      className="bg-[#FDFBF7] border-2 border-[#E2EBE4] rounded-xl px-3 py-2 text-xs text-[#4A3B32] focus:outline-none focus:border-[#8F9E8B]"
                      required
                    />
                    <input
                      type="text"
                      placeholder="Comment (e.g. Flaky and delicious!)"
                      value={reviewComment}
                      onChange={(e) => setReviewComment(e.target.value)}
                      className="bg-[#FDFBF7] border-2 border-[#E2EBE4] rounded-xl px-3 py-2 text-xs text-[#4A3B32] focus:outline-none focus:border-[#8F9E8B]"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={reviewSubmitting}
                    className="w-full key3d key-sage bg-[#8F9E8B] hover:bg-[#6D7E69] text-white font-semibold py-2 rounded-xl text-xs cursor-pointer shadow-sm"
                  >
                    {reviewSubmitting ? 'Posting Review...' : 'Post Review'}
                  </button>
                </form>
              </div>
            </>
          )}
        </div>

        <div className="p-4 bg-[#F9F6F0] border-t border-[#E2EBE4] flex justify-end flex-shrink-0">
          <button
            onClick={() => { setSelectedRecipe(null); setIsCustomizing(false); }}
            className="key3d key-sage bg-[#8F9E8B] hover:bg-[#6D7E69] text-white font-semibold py-2 px-5 rounded-xl cursor-pointer transition-colors shadow-sm text-sm"
          >
            Close Grimoire
          </button>
        </div>

        </Modal>
      )}

      {/* WRITE / SHARE CUSTOM RECIPE FORM MODAL */}
      {isWriteModalOpen && (
        <Modal
          label="Write your recipe"
          onClose={() => setIsWriteModalOpen(false)}
          className="max-w-lg max-h-[85vh] flex flex-col overflow-hidden"
        >
            
            <div className="p-5 border-b border-[#E2EBE4] flex justify-between items-center bg-[#F9F6F0]">
              <h3 className="font-serif text-xl font-bold text-[#4A3B32]">Write Your Recipe 📝</h3>
              <button 
                onClick={() => setIsWriteModalOpen(false)}
                className="text-[#7E6C5F]/60 hover:text-[#B97C70] transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateCustomRecipe} className="p-6 space-y-4 overflow-y-auto flex-grow text-xs font-sans">
              
              {customError && (
                <div className="bg-[#F8EAE8] border border-[#B97C70] text-[#B97C70] px-4 py-2 rounded-xl">
                  {customError}
                </div>
              )}

              <div>
                <label className="block font-semibold text-[#7E6C5F] uppercase mb-1">
                  Recipe Title *
                </label>
                <input
                  type="text"
                  placeholder="e.g. Rosemary Honey Bread"
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  className="w-full bg-[#FDFBF7] border-2 border-[#E2EBE4] rounded-xl px-3 py-2 text-xs text-[#4A3B32] focus:outline-none focus:border-[#8F9E8B]"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-[#7E6C5F] uppercase mb-1">
                    Dietary Classification
                  </label>
                  <select
                    value={customDiet}
                    onChange={(e) => setCustomDiet(e.target.value)}
                    className="w-full bg-[#FDFBF7] border-2 border-[#E2EBE4] rounded-xl px-3 py-2 text-xs text-[#4A3B32] focus:outline-none focus:border-[#8F9E8B]"
                  >
                    <option value="Vegetarian">🟢 Veg (Vegetarian)</option>
                    <option value="Contains Eggs">🥚 Contains Eggs</option>
                    <option value="Non-Vegetarian">🔴 Non-Veg (Non-Vegetarian)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-[#7E6C5F] uppercase mb-1">
                    Image Link (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="Unsplash image URL"
                    value={customImage}
                    onChange={(e) => setCustomImage(e.target.value)}
                    className="w-full bg-[#FDFBF7] border-2 border-[#E2EBE4] rounded-xl px-3 py-2 text-xs text-[#4A3B32] focus:outline-none focus:border-[#8F9E8B]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#7E6C5F] uppercase mb-1">
                  Brief Summary / Story
                </label>
                <input
                  type="text"
                  placeholder="e.g. A family recipe baked on crisp autumn afternoons."
                  value={customSummary}
                  onChange={(e) => setCustomSummary(e.target.value)}
                  className="w-full bg-[#FDFBF7] border-2 border-[#E2EBE4] rounded-xl px-3 py-2 text-xs text-[#4A3B32] focus:outline-none focus:border-[#8F9E8B]"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#7E6C5F] uppercase mb-1">
                  Ingredients * (One per line)
                </label>
                <textarea
                  rows="3"
                  placeholder="e.g.&#10;2 cups unbleached flour&#10;1 tbsp honey&#10;2 sprigs rosemary"
                  value={customIngredients}
                  onChange={(e) => setCustomIngredients(e.target.value)}
                  className="w-full bg-[#FDFBF7] border-2 border-[#E2EBE4] rounded-xl px-3 py-2 text-xs text-[#4A3B32] focus:outline-none focus:border-[#8F9E8B]"
                  required
                ></textarea>
              </div>

              <div>
                <label className="block font-semibold text-[#7E6C5F] uppercase mb-1">
                  Instructions / Steps * (One per line)
                </label>
                <textarea
                  rows="3"
                  placeholder="e.g.&#10;Mix flour and yeast in a bowl.&#10;Add honey and knead with warm water.&#10;Bake until golden brown."
                  value={customInstructions}
                  onChange={(e) => setCustomInstructions(e.target.value)}
                  className="w-full bg-[#FDFBF7] border-2 border-[#E2EBE4] rounded-xl px-3 py-2 text-xs text-[#4A3B32] focus:outline-none focus:border-[#8F9E8B]"
                  required
                ></textarea>
              </div>

              <button
                type="submit"
                disabled={customSubmitting}
                className="w-full key3d key-sage bg-[#8F9E8B] hover:bg-[#6D7E69] text-white font-semibold py-3 rounded-xl text-xs cursor-pointer shadow-sm mt-2"
              >
                {customSubmitting ? 'Sharing with Cottage Community...' : 'Share Recipe 🌾'}
              </button>
            </form>

        </Modal>
      )}

    </div>
  );
};

export default RecipeList;
