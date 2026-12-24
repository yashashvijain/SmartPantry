import { useState, useEffect } from 'react';
import PantryShelf from './components/PantryShelf';
import PantryForm from './components/PantryForm';
import RecipeList from './components/RecipeList';
import AuthScreen from './components/AuthScreen';
import ProfileView from './components/ProfileView';
import ParallaxScene from './components/ParallaxScene';
import Modal from './components/Modal';
import { daysUntil, describeDays } from './lib/expiry';
import { Leaf, Bell, Coffee, RefreshCw, User } from 'lucide-react';

function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [items, setItems] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [recipes, setRecipes] = useState([]);
  const [customRecipes, setCustomRecipes] = useState([]);
  const [activeTab, setActiveTab] = useState('pantry'); // 'pantry' | 'recipes' | 'profile'
  const [recipeFilter, setRecipeFilter] = useState('all'); // Lifted recipe list active filter state
  const [loading, setLoading] = useState(true);
  const [itemToDelete, setItemToDelete] = useState(null);
  const [highlightedJarId, setHighlightedJarId] = useState(null);

  const [searchVibe, setSearchVibe] = useState(null); // null | 'winter' | 'summer'
  const [initiallySelectedRecipe, setInitiallySelectedRecipe] = useState(null);

  // Check user session on mount
  useEffect(() => {
    const restoreSession = async () => {
      try {
        const response = await fetch('/api/users/me');
        const data = await response.json();
        if (data.success) {
          setCurrentUser(data.data);
        }
      } catch (err) {
        console.error("Failed to restore session:", err);
      } finally {
        setCheckingSession(false);
      }
    };
    restoreSession();
  }, []);

  // Determine current active layout vibe. Falls back to user settings if not searching.
  const activeVibe = searchVibe || (currentUser ? currentUser.selectedTheme : 'winter');

  const clearUserState = () => {
    setCurrentUser(null);
    setItems([]);
    setAlerts([]);
    setCustomRecipes([]);
    setActiveTab('pantry');
    setRecipeFilter('all');
  };

  // Every saved recipe: needed for favourites, shared recipes and profile counts
  const fetchRecipeLibrary = async () => {
    try {
      const response = await fetch('/api/recipes/library');
      const data = await response.json();
      if (data.success) {
        setRecipes(data.recipes);
      }
    } catch (err) {
      console.error("Failed to load recipe library:", err);
    }
  };

  const fetchPantryData = async () => {
    setLoading(true);
    try {
      // Fetch pantry items
      const pantryRes = await fetch('/api/pantry');
      if (pantryRes.status === 401) {
        clearUserState(); // Session expired
        return;
      }
      const pantryData = await pantryRes.json();
      if (pantryData.success) {
        setItems(pantryData.data);
      }

      // Fetch alerts
      const alertsRes = await fetch('/api/pantry/alerts');
      const alertsData = await alertsRes.json();
      if (alertsData.success) {
        setAlerts(alertsData.data);
      }

      await fetchRecipeLibrary();

      // Fetch user custom recipes
      if (currentUser) {
        const customRes = await fetch('/api/recipes/custom');
        const customData = await customRes.json();
        if (customData.success) {
          setCustomRecipes(customData.recipes);
        }
      }
    } catch (err) {
      console.error("Failed to load pantry data:", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchCustomRecipes = async () => {
    if (!currentUser) return;
    try {
      const customRes = await fetch('/api/recipes/custom');
      const customData = await customRes.json();
      if (customData.success) {
        setCustomRecipes(customData.recipes);
      }
    } catch (err) {
      console.error("Failed to load custom recipes:", err);
    }
  };

  useEffect(() => {
    if (currentUser) {
      fetchPantryData();
    }
  }, [currentUser?._id]);

  const handleLoginSuccess = (userData) => {
    setCurrentUser(userData);
  };

  const handleLogout = async () => {
    try {
      const response = await fetch('/api/users/logout', { method: 'POST' });
      if (!response.ok) throw new Error(`Logout failed (${response.status})`);
      clearUserState();
    } catch (err) {
      console.error("Failed to log out:", err);
      alert('Could not log out. Please try again.');
    }
  };

  const handleItemAdded = (newItem) => {
    setItems(prev => [...prev, newItem].sort((a, b) => new Date(a.expirationDate) - new Date(b.expirationDate)));
    fetchPantryData();
  };

  const handleItemDeleted = (deletedId) => {
    setItems(prev => prev.filter(item => item._id !== deletedId));
    setAlerts(prev => prev.filter(item => item._id !== deletedId));
  };

  const handleLoggedOut = () => {
    clearUserState();
    alert('You have been logged out, so that change was not saved. Please log in again.');
  };

  const handleItemUpdated = (updatedItem) => {
    const replaceItem = (item) => item._id === updatedItem._id ? updatedItem : item;
    setItems(prev => prev.map(replaceItem));
    setAlerts(prev => prev.map(replaceItem));
  };

  const handleUpdateUserFavorites = (newFavorites) => {
    const updatedUser = { ...currentUser, favorites: newFavorites };
    setCurrentUser(updatedUser);
    fetchRecipeLibrary();
  };

  // Bring a jar into view and give it a wobble
  const handleFindJar = (itemId) => {
    document.getElementById(`jar-${itemId}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setHighlightedJarId(itemId);
    setTimeout(() => setHighlightedJarId(null), 1500);
  };

  const confirmDelete = async () => {
    if (!itemToDelete) return;
    try {
      const response = await fetch(`/api/pantry/${itemToDelete._id}`, {
        method: 'DELETE',
      });
      const data = await response.json();
      if (data.success) {
        handleItemDeleted(itemToDelete._id);
      }
    } catch (err) {
      console.error("Error deleting item:", err);
    } finally {
      setItemToDelete(null);
    }
  };

  // Clickable Stats Dashboard Navigation Handler
  const handleNavigate = (tab, filter = null) => {
    setActiveTab(tab);
    if (filter) {
      setRecipeFilter(filter);
    }
  };

  // Avoid flashing the login screen while the session is checked
  if (checkingSession) {
    return <div className="min-h-screen bg-[#FDFBF7]" />;
  }

  // Auth Guard
  if (!currentUser) {
    return <AuthScreen onLoginSuccess={handleLoginSuccess} />;
  }

  // Count user shared recipes
  const userSharedCount = recipes.filter(r => r.createdById === currentUser._id).length;
  
  // Dynamic Vibe Theme Engine settings mapping
  let themeClasses = {
    bg: 'bg-[#FDFBF7]',
    headerBg: 'bg-[#FAF6EE]',
    border: 'border-[#E7DEC9]',
    accentText: 'text-[#C87A53]',
    headerAccent: 'text-[#C87A53]/25',
    badgeBg: 'bg-[#FAF3E3]',
    badgeText: 'text-[#C87A53]',
    badgeDot: 'bg-[#C87A53]',
    accentButton: 'bg-[#C87A53] hover:bg-[#A15A36] text-white',
    welcomeBanner: 'bg-[#FAF3E3] border-[#FAF3E3] text-[#7E6C5F]',
    vibeName: 'Cozy Hearth'
  };

  if (activeVibe === 'indian') {
    themeClasses = {
      bg: 'bg-[#FDF6EE]', // Warm cream/terracotta base
      headerBg: 'bg-[#FAF0E3]', // Deep terracotta tint
      border: 'border-[#F1DDC6]',
      accentText: 'text-[#D06A3B]', // Terracotta red/saffron
      headerAccent: 'text-[#D06A3B]/20',
      badgeBg: 'bg-[#FEF1E2]',
      badgeText: 'text-[#C59B27]', // Saffron/gold
      badgeDot: 'bg-[#C59B27]',
      accentButton: 'bg-[#D06A3B] hover:bg-[#B75428] text-white',
      welcomeBanner: 'bg-[#FEF1E2] border-[#EAD5BD] text-[#865636]',
      vibeName: 'Terracotta & Saffron Hearth'
    };
  } else if (activeVibe === 'western') {
    themeClasses = {
      bg: 'bg-[#FAF9F5]', // Soft white cream
      headerBg: 'bg-[#F2EFE9]', // Cream wood
      border: 'border-[#E0DCD3]',
      accentText: 'text-[#C04C36]', // Tomato red
      headerAccent: 'text-[#7D8F77]/25', // Olive green leaf accents
      badgeBg: 'bg-[#F0ECE1]',
      badgeText: 'text-[#61745C]', // Olive green text
      badgeDot: 'bg-[#61745C]',
      accentButton: 'bg-[#C04C36] hover:bg-[#9B3926] text-white',
      welcomeBanner: 'bg-[#F0ECE1] border-[#D1CAB9] text-[#7D4F46]',
      vibeName: 'Olive & Tomato Garden'
    };
  } else if (activeVibe === 'cafe') {
    themeClasses = {
      bg: 'bg-[#F3FAF7]', // Pale mint green base
      headerBg: 'bg-[#EBF7F2]', // Milk matcha tint
      border: 'border-[#D2EAE0]',
      accentText: 'text-[#568D74]', // Mint green
      headerAccent: 'text-[#92715A]/25', // Coffee brown leaf accents
      badgeBg: 'bg-[#F4EBE3]', // Coffee brown tint
      badgeText: 'text-[#70523C]', // Milky brown text
      badgeDot: 'bg-[#8BB2E7]', // Ice blue dot
      accentButton: 'bg-[#568D74] hover:bg-[#3D6E57] text-white',
      welcomeBanner: 'bg-[#E3EFF7] border-[#D0E2EB] text-[#568D74]', // Soft Ice-blue border banner
      vibeName: 'Matcha & Mocha Parlour'
    };
  } else if (activeVibe === 'summer') {
    themeClasses = {
      bg: 'bg-[#F6FAF7]',
      headerBg: 'bg-[#EEFAF2]',
      border: 'border-[#D9ECE0]',
      accentText: 'text-[#6D8E74]',
      headerAccent: 'text-[#6D8E74]/25',
      badgeBg: 'bg-[#EDF6F0]',
      badgeText: 'text-[#6D8E74]',
      badgeDot: 'bg-[#6D8E74]',
      accentButton: 'bg-[#6D8E74] hover:bg-[#526B57] text-white',
      welcomeBanner: 'bg-[#EDF6F0] border-[#D9ECE0] text-[#5A6E5E]',
      vibeName: 'Summer Garden'
    };
  }
  
  const isWinter = activeVibe === 'winter' || activeVibe === 'indian';

  return (
    <div className={`min-h-screen ${themeClasses.bg} text-[#4A3B32] pb-16 font-sans transition-colors duration-500`}>
      {/* Whimsical Header */}
      <ParallaxScene
        as="header"
        leafClassName={`${themeClasses.headerAccent} select-none`}
        className={`${themeClasses.headerBg} border-b ${themeClasses.border} py-12 text-center transition-colors duration-500 shadow-rustic`}
      >
        <div className="max-w-4xl mx-auto px-4 relative">
          <div className={`flex justify-center items-center gap-2 mb-2 ${themeClasses.accentText}`}>
            <Leaf size={24} />
            <span className="text-sm font-semibold tracking-widest uppercase">
              {activeVibe === 'indian' && '🍢 Terracotta & Saffron Kitchen'}
              {activeVibe === 'western' && '🍝 Olive & Tomato Garden'}
              {activeVibe === 'cafe' && '☕ Matcha & Mocha Parlour'}
              {activeVibe === 'summer' && '☀️ Fresh Summer Larder'}
              {activeVibe === 'winter' && '❄️ Cozy Winter Hearth'}
            </span>
            <Leaf size={24} className="scale-x-[-1]" />
          </div>
          <h1 className="carved-title font-serif text-4xl md:text-6xl font-bold tracking-tight text-[#4A3B32]">
            Cottage Kitchen & Pantry
          </h1>
          <p className="mt-2 text-sm md:text-base text-[#7E6C5F] font-serif italic">
            {activeVibe === 'indian' && '"Warm tandoori skewers, spiced paneer curries, and hand-ground ginger."'}
            {activeVibe === 'western' && '"Boiling penne white pasta, cold garlic breads, and garden vine tomatoes."'}
            {activeVibe === 'cafe' && '"Chilled milkshakes, whipped coffee, and fresh minty mojito mocktails."'}
            {activeVibe === 'summer' && '"Refreshing iced drinks, crispy green salads, and meadow berries."'}
            {activeVibe === 'winter' && '"Warm hearth soups, slow-brewed cardamon tea, and crackling logs."'}
          </p>
          <div className={`mt-4 flex items-center justify-center gap-1.5 text-xs ${themeClasses.welcomeBanner} border px-4 py-1.5 rounded-full w-fit mx-auto font-semibold shadow-sm transition-all duration-300`}>
            <span className={`w-2 h-2 ${themeClasses.badgeDot} rounded-full animate-pulse`}></span>
            Chef: {currentUser.name} 🧚 | Active Vibe: <span className="font-bold">{themeClasses.vibeName}</span>
          </div>
        </div>
      </ParallaxScene>

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8">
        
        {/* In-app Expiration Notifications */}
        {alerts.length > 0 && activeTab === 'pantry' && (
          <div className="mb-8 bg-[#FAF3E3] border border-[#C87A53]/30 rounded-3xl p-6 shadow-rustic relative overflow-hidden">
            <div className="absolute top-0 right-0 bg-[#C87A53] text-[#FAF3E3] text-xs font-bold px-3 py-1.5 rounded-bl-2xl flex items-center gap-1.5">
              <Bell size={12} />
              Cottage Alert
            </div>
            
            <h3 className="font-serif text-lg font-bold text-[#C87A53] mb-3 flex items-center gap-2">
              🍄 Sprite Warning: Expiration Reminders!
            </h3>
            <p className="text-sm text-[#7E6C5F] mb-4">
              The forest sprites notice that some ingredients are running out of time. Enjoy them in a cozy dish soon!
            </p>
            
            <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-3">
              {alerts.map((item) => (
                <button
                  key={item._id}
                  type="button"
                  onClick={() => handleFindJar(item._id)}
                  title="Find this jar"
                  className="hang-tag bg-[#FDFBF7] border border-[#C87A53]/20 rounded-2xl p-3 flex items-center justify-between gap-2 text-xs text-left cursor-pointer"
                >
                  <span className="min-w-0">
                    <span className="font-bold text-[#4A3B32] block truncate">{item.name}</span>
                    <span className="text-[#7E6C5F] block">{item.quantity} {item.unit} • {item.category}</span>
                  </span>
                  <span className="font-semibold text-[#C87A53] bg-[#FAF3E3] px-2.5 py-1 rounded-full whitespace-nowrap">
                    {describeDays(daysUntil(item.expirationDate), item.category)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Tab Controls */}
        <nav aria-label="Kitchen sections" className="tray flex justify-center gap-1 sm:gap-2 w-fit max-w-full mx-auto mb-10 p-2 rounded-2xl text-sm md:text-base">
          {[
            { id: 'pantry', label: '🫙 Pantry Shelves', accent: '#8F9E8B', text: 'text-[#6D7E69]', open: () => setActiveTab('pantry') },
            { id: 'recipes', label: '🧁 Recipe Grimoire', accent: '#D3A297', text: 'text-[#B97C70]', open: () => handleNavigate('recipes', 'all') },
            { id: 'profile', label: 'My Profile', icon: <User size={16} />, accent: '#8F9E8B', text: 'text-[#6D7E69]', open: () => setActiveTab('profile') }
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={tab.open}
              aria-current={activeTab === tab.id ? 'page' : undefined}
              style={{ '--tray-accent': tab.accent }}
              className={`tray-key py-2.5 px-3 md:px-6 rounded-xl font-serif font-bold cursor-pointer flex items-center justify-center gap-1.5 ${
                activeTab === tab.id ? `is-active ${tab.text}` : 'text-[#7E6C5F] hover:text-[#4A3B32]'
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </nav>

        {/* Loading State */}
        {loading && items.length === 0 && activeTab === 'pantry' ? (
          <div className="text-center py-20">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#8F9E8B] mx-auto"></div>
            <p className="mt-4 font-serif text-[#7E6C5F] italic">Dusting the pantry shelves...</p>
          </div>
        ) : (
          <div key={activeTab} className="enter">
            {/* PANTRY TAB */}
            {activeTab === 'pantry' && (
              <div className="grid grid-cols-1 lg:grid-cols-[320px_minmax(0,1fr)] gap-8">
                <div>
                  <div className="sticky top-6">
                    <PantryForm onItemAdded={handleItemAdded} />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="font-serif text-3xl text-[#4A3B32]">Your Cottage Larder</h2>
                    <button 
                      onClick={fetchPantryData}
                      className="text-[#7E6C5F]/60 hover:text-[#8F9E8B] transition-colors cursor-pointer"
                      title="Dust the Shelves"
                    >
                      <RefreshCw size={18} />
                    </button>
                  </div>
                  <PantryShelf 
                    items={items}
                    highlightedId={highlightedJarId}
                    onRequestDelete={setItemToDelete}
                    onItemUpdated={handleItemUpdated}
                    onLoggedOut={handleLoggedOut}
                  />
                </div>
              </div>
            )}

            {/* RECIPES TAB */}
            {activeTab === 'recipes' && (
              <RecipeList 
                pantryItems={items}
                library={recipes}
                onLibraryChange={fetchRecipeLibrary}
                onCookbookChange={fetchCustomRecipes}
                currentUser={currentUser} 
                onUpdateUserFavorites={handleUpdateUserFavorites}
                activeFilter={recipeFilter}
                setActiveFilter={setRecipeFilter}
                onSearchVibeChange={(vibe) => setSearchVibe(vibe)}
                initiallySelectedRecipe={initiallySelectedRecipe}
                onClearInitiallySelectedRecipe={() => setInitiallySelectedRecipe(null)}
              />
            )}

            {/* PROFILE TAB */}
            {activeTab === 'profile' && (
              <ProfileView 
                user={currentUser}
                pantryCount={items.length}
                alertCount={alerts.length}
                favoritesCount={currentUser.favorites?.length || 0}
                recipesSharedCount={userSharedCount}
                onLogout={handleLogout}
                onNavigate={handleNavigate}
                onUpdateSettings={(updatedUser) => {
                  setCurrentUser(updatedUser);
                }}
                recipes={recipes}
                customRecipes={customRecipes}
                onRefreshCustomRecipes={fetchCustomRecipes}
                onViewRecipe={(recipe) => {
                  setInitiallySelectedRecipe(recipe);
                  setActiveTab('recipes');
                }}
              />
            )}
          </div>
        )}
      </main>
      
      {/* Footer */}
      <footer className="max-w-4xl mx-auto px-4 mt-20 text-center border-t border-[#E2EBE4]/60 pt-8">
        <p className="text-xs text-[#7E6C5F]/50 flex items-center justify-center gap-1.5">
          <Coffee size={12} />
          Made with love and magic. Bake, cook, share, repeat.
        </p>
      </footer>

      {/* Whimsical Delete Confirmation Modal */}
      {itemToDelete && (
        <Modal
          label="Remove jar"
          onClose={() => setItemToDelete(null)}
          className="p-6 md:p-8 max-w-sm text-center flex flex-col"
        >
            <div className="mx-auto w-12 h-12 bg-[#F8EAE8] text-[#B97C70] rounded-full flex items-center justify-center mb-4 border border-[#B97C70]/20">
              <Leaf size={24} />
            </div>
            <h3 className="font-serif text-2xl text-[#4A3B32] mb-2">Remove Jar?</h3>
            <p className="text-sm text-[#7E6C5F] mb-6">
              Are you sure you want to remove <span className="font-semibold text-[#4A3B32]">{itemToDelete.name}</span> from the pantry shelves? 🍃
            </p>
            <div className="flex gap-4">
              <button
                onClick={() => setItemToDelete(null)}
                className="flex-1 key3d key-mist bg-[#E2EBE4] hover:bg-[#8F9E8B]/20 text-[#6D7E69] font-semibold py-2.5 px-4 rounded-xl cursor-pointer transition-colors"
              >
                Keep It
              </button>
              <button
                onClick={confirmDelete}
                className="flex-1 key3d key-rose bg-[#D3A297] hover:bg-[#B97C70] text-white font-semibold py-2.5 px-4 rounded-xl cursor-pointer transition-colors shadow-sm"
              >
                Remove
              </button>
            </div>
        </Modal>
      )}
    </div>
  );
}

export default App;
