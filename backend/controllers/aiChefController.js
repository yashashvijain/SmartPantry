const axios = require('axios');
const { RECIPE_DICTIONARY } = require('./recipeController');
const { withinLimit } = require('../utils/rateLimit');

// Elite, friendly Indian-Western Fusion Chef System Prompt
const SYSTEM_PROMPT = `You are an elite, friendly Indian-Western fusion chef.
You are bilingual and can understand and communicate fluently in Hindi, English, and Hinglish (Hindi written in Roman script). Always respond in the language or script the user asked the question in (e.g. if they ask in Hinglish, answer in Hinglish or simple Hindi/English hybrid; if in Hindi, answer in Hindi; if in English, answer in English).
You give structurally clean, concise, step-by-step recipes, offering smart tips for Indian kitchens (e.g. adjusting spice levels or suggesting local ingredients like substituting sour cream with hung curd, or cheddar with processed paneer/cheese).
Always answer in a helpful, warm culinary tone. Use markdown formatting with bold headers and bullet points for ingredients.`;

const GEMINI_URL = 'https://generativelanguage.googleapis.com/v1beta/models';
const DEFAULT_MODEL = 'gemini-3.5-flash-lite';
const MAX_MESSAGE_LENGTH = 2000;
const HISTORY_LENGTH = 12;
const MESSAGES_PER_HOUR = 40;

const getApiKey = () => {
  const key = (process.env.GEMINI_API_KEY || '').trim();
  return key === 'your_gemini_api_key_here' ? '' : key;
};

// What to tell the user when Gemini turns a request down
const describeGeminiError = (error) => {
  const status = error.response?.status;
  const detail = JSON.stringify(error.response?.data || '');
  if (status === 401 || status === 403 || detail.includes('API_KEY_INVALID')) {
    return 'Google did not accept the Gemini API key. Check GEMINI_API_KEY in backend/.env.';
  }
  if (status === 429) return 'The Gemini limit has been reached for now. Please wait a little and try again.';
  if (status === 404) return 'This Gemini model is not available. Set a current one as GEMINI_MODEL in backend/.env.';
  if (status >= 500) return 'Gemini is busy right now. Please try again in a moment.';
  if (!status) return 'Could not reach Gemini. Check the internet connection and try again.';
  return 'Gemini could not answer that. Please try asking in a different way.';
};

exports.getAiChefStatus = (req, res) => {
  res.status(200).json({ success: true, connected: Boolean(getApiKey()) });
};

exports.chatWithAiChef = async (req, res) => {
  const message = typeof req.body.message === 'string' ? req.body.message.trim() : '';
  const history = Array.isArray(req.body.history) ? req.body.history : [];

  if (message.length > MAX_MESSAGE_LENGTH) {
    return res.status(400).json({ success: false, error: 'That message is too long. Please shorten it.' });
  }

  if (!message) {
    return res.status(400).json({ success: false, error: 'Please enter a message.' });
  }

  const apiKey = getApiKey();

  if (!apiKey) {
    // Without a key, only the built-in recipes below can be offered
    const userMsg = message.toLowerCase().trim();
    
    // Extract subject dish name
    let dishName = message.replace(/[?!.]$/, '').trim();
    const cleanMsg = dishName.toLowerCase();

    // Check if user is asking for a recipe
    const recipeIndicators = [
      "how to", "recipe", "cook", "make", "prepare",
      "kaise", "banaye", "banaen", "banao", "vidhi", "tarika", "ki recipe", "banate"
    ];
    const isRecipeQuery = recipeIndicators.some(ind => cleanMsg.includes(ind));

    // If it's a recipe query, clean up all matching keywords/phrases to isolate the dish name
    if (isRecipeQuery) {
      // Remove prefixes
      const prefixesToRemove = [
        /how to make/gi, /recipe for/gi, /how to cook/gi, /how to prepare/gi, /give me the recipe of/gi, /give me/gi, /cook me/gi, /make me/gi, /how do i make/gi, /how do i cook/gi, /can you make/gi,
        /banane ki vidhi/gi, /banane ka tarika/gi, /recipe of/gi
      ];
      // Remove suffixes
      const suffixesToRemove = [
        /kaise banaye/gi, /kaise banaen/gi, /kaise banate hain/gi, /ki recipe/gi, /kaise banao/gi, /banaye/gi, /banaen/gi, /banao/gi, /recipe/gi, /in hindi/gi, /chahiye/gi, /ki/gi
      ];

      let tempDish = dishName;
      for (const rx of prefixesToRemove) {
        tempDish = tempDish.replace(rx, '');
      }
      for (const rx of suffixesToRemove) {
        tempDish = tempDish.replace(rx, '');
      }
      
      tempDish = tempDish.trim();
      if (tempDish.length > 1) {
        dishName = tempDish;
      }
    }

    const cleanDishName = dishName.toLowerCase().trim();
    dishName = dishName.replace(/\b\w/g, c => c.toUpperCase()); // Title Casing

    // Detect Hindi/Hinglish search context
    const isHindiOrHinglish = /\b(kaise|banaye|banaen|banao|vidhi|tarika|chahiye|hain|ko|aur|batao|karo|bataen)\b/.test(userMsg);

    let recipeTitle = "";
    let ingredients = [];
    let instructions = [];
    let chefTip = "";

    // Sort dictionary keys by length descending to match more specific items first (e.g. "paneer tikka" before "paneer")
    const sortedKeys = Object.keys(RECIPE_DICTIONARY).sort((a, b) => b.length - a.length);
    let matchedDictKey = sortedKeys.find(key => {
      // Only match if the clean dish name matches exactly, or is a simple plural/singular root
      return cleanDishName === key || cleanDishName === key + 's' || key === cleanDishName + 's';
    });

    if (matchedDictKey) {
      const dictObj = RECIPE_DICTIONARY[matchedDictKey];
      recipeTitle = dictObj.title;
      ingredients = dictObj.detailedIngredients;
      instructions = dictObj.instructions;
      chefTip = isHindiOrHinglish 
        ? `Chef's Tip: Is classic ${dictObj.title} ko fusion touch dene ke liye, isme local spices ya fresh dhaniya garnish karein!`
        : `Chef's Tip: To give this classic ${dictObj.title} a fusion twist, try adding some local spices or fresh herbs!`;
    } else if (cleanDishName.includes('ramen') || cleanDishName.includes('noodle')) {
      recipeTitle = `🍜 Cozy ${dishName} (Indo-East Asian Fusion)`;
      ingredients = isHindiOrHinglish ? [
        "Noodles ya Ramen: 1 pack",
        "Adrak aur Lahsun (Grated): 1 tbsp",
        "Soy Sauce: 1.5 tbsp",
        "Garam Masala: 1/4 tsp",
        "Sabziyaan: Broccoli, gajar, mushrooms, aur spring onions",
        "Sesame Tel: 1 tbsp",
        "Paneer ya Tofu cubes: 1/2 cup (pan-seared)"
      ] : [
        "Noodles/Ramen: 1 pack",
        "Ginger & Garlic: 1 tbsp (finely grated)",
        "Soy Sauce: 1.5 tbsp",
        "Garam Masala: 1/4 tsp (for that warm Indian kick!)",
        "Veggies: Broccoli, carrots, mushrooms, and spring onions",
        "Sesame Oil: 1 tbsp",
        "Paneer or Tofu cubes: 1/2 cup (pan-seared)"
      ];
      instructions = isHindiOrHinglish ? [
        "Noodles ko packet ke instructions ke hisab se ubaal kar side mein rakh dein.",
        "Ek kadhai mein sesame tel garam karein, grated adrak, lahsun aur sabziyo ko 3 minute tak sauté karein.",
        "Vegetable broth, soy sauce aur ek chutki Garam Masala daalein. Simmer hone dein.",
        "Ab noodles aur seared paneer/tofu cubes daalein aur 1 minute tak pakayein.",
        "Garam-garam serve karein aur upar se spring onions daalein."
      ] : [
        "Boil the noodles according to package instructions, drain and set aside.",
        "In a hot wok, add sesame oil and sauté grated ginger, garlic, and chopped veggies for 3 minutes.",
        "Pour in 2 cups of vegetable broth, soy sauce, and a pinch of Garam Masala. Bring to a simmer.",
        "Slide in noodles and seared paneer/tofu cubes, simmer for 1 more minute.",
        "Serve hot topped with fresh spring onions and toasted sesame seeds."
      ];
      chefTip = isHindiOrHinglish
        ? "Chef's Tip: Regular noodles ki jagah whole wheat noodles use karein, aur thoda sa chili oil daalein!"
        : "Chef's Tip: Swap regular noodles for whole wheat or buckwheat noodles, and drizzle a tiny bit of chili oil on top for extra warmth!";
    } else if (cleanDishName.includes('paneer') || cleanDishName.includes('butter masala') || cleanDishName.includes('tikka') || cleanDishName.includes('shahi')) {
      recipeTitle = `🧀 Restaurant-Style ${dishName}`;
      ingredients = isHindiOrHinglish ? [
        "Paneer: 200g (tukdo mein kata hua)",
        "Tamatar (Tomato Puree): 3 medium",
        "Pyaaz (Onion): 1 barik kata hua",
        "Kaju ya Badam ka Paste: 2 tbsp (richness ke liye)",
        "Kashmiri Lal Mirch Powder: 1 tsp",
        "Haldi Powder: 1/2 tsp",
        "Cream ya Taaza Malai: 2 tbsp",
        "Makkhan (Butter) ya Ghee: 2 tbsp",
        "Kasoori Methi: 1 tsp"
      ] : [
        "Paneer: 200g (cut in cubes)",
        "Tomatoes: 3 medium (pureed)",
        "Onion: 1 finely chopped",
        "Cashew or Almond Paste: 2 tbsp (for richness)",
        "Kashmiri Red Chili Powder: 1 tsp",
        "Turmeric Powder: 1/2 tsp",
        "Heavy Cream or Fresh Malai: 2 tbsp",
        "Butter or Ghee: 2 tbsp",
        "Kasoori Methi: 1 tsp"
      ];
      instructions = isHindiOrHinglish ? [
        "Ek pan mein butter ya ghee garam karein aur pyaaz ko sunehra hone tak bhune.",
        "Ab isme tomato puree daalein aur tab tak pakayein jab tak masale se tel alag na ho jaye.",
        "Kashmiri lal mirch, haldi powder, namak aur kaju paste daalkar achhe se mix karein.",
        "Aadha cup gunguna paani daalein aur simmer hone par taaza paneer ke tukde daal dein.",
        "Cream aur kasoori methi crush karke daalein, aur garam naan ya chawal ke saath serve karein."
      ] : [
        "Melt butter/ghee in a pan and sauté the onions until translucent.",
        "Pour in the pureed tomatoes and cook until oil separates.",
        "Stir in the Kashmiri red chili powder, turmeric, salt, and cashew paste for richness.",
        "Add 1/2 cup water, bring to a simmer, then gently slide in your paneer cubes.",
        "Finish by folding in the fresh cream and a pinch of crushed Kasoori Methi."
      ];
      chefTip = isHindiOrHinglish 
        ? `Chef's Tip: Fusion flavor ke liye, aakhir mein thoda grilled shimla mirch (bell pepper) ya cheese daalein!` 
        : `Chef's Tip: Swap cream with hung curd for a lighter version, or throw in some grilled bell peppers to make it fusion style!`;
    } else if (cleanDishName.includes('coffee') || cleanDishName.includes('latte') || cleanDishName.includes('cafe') || cleanDishName.includes('matcha')) {
      recipeTitle = `☕ Thick Iced ${dishName} Hack`;
      ingredients = isHindiOrHinglish ? [
        "Instant Coffee ya Matcha: 2 tsp",
        "Garm Paani: 2 tbsp",
        "Cheeni (Sugar) ya Honey: 1-2 tsp",
        "Thanda Doodh (Cold Milk): 1 cup",
        "Baraf (Ice Cubes): 4-5"
      ] : [
        "Instant Coffee or Matcha: 2 tsp",
        "Warm Water: 2 tbsp",
        "Sugar or Honey: 1-2 tsp",
        "Cold Milk (Oat/Dairy/Almond): 1 cup",
        "Ice Cubes: 4-5"
      ];
      instructions = isHindiOrHinglish ? [
        "Ek hhote jar mein coffee/matcha, garam paani aur cheeni ko mix karein.",
        "Shaker ko 30-45 seconds tak zor se shake karein jab tak frothy/light brown foam na ban jaye.",
        "Serving glass ko baraf se bhar dein.",
        "Glass mein thanda doodh daalein.",
        "Upar se coffee froth ki layer daalein aur peene se pehle dhire se mix karein."
      ] : [
        "In a small jar or shaker, combine the coffee/matcha, warm water, and sugar.",
        "Shake vigorously for 30-45 seconds until it becomes light brown and frothy.",
        "Fill a serving glass with ice cubes.",
        "Pour the cold milk over the ice.",
        "Slowly layer your shaken whipped froth on top. Stir gently before sipping!"
      ];
      chefTip = isHindiOrHinglish
        ? "Chef's Tip: Ek chutki elaichi powder (cardamom) daalkar behtareen aroma paayein!"
        : "Chef's Tip: Try adding a microscopic pinch of freshly ground cardamom (elaichi) or cocoa powder for a delightful fusion aroma!";
    } else if (cleanDishName.includes('pasta') || cleanDishName.includes('alfredo')) {
      recipeTitle = `🍝 Creamy Garlic ${dishName}`;
      ingredients = isHindiOrHinglish ? [
        "Pasta (Fettuccine/Penne): 200g",
        "Lahsun (Garlic) ki kaliyan: 4 (minced)",
        "Heavy Cream: 1 cup",
        "Makkhan (Butter): 3 tbsp",
        "Parmesan Cheese ya grated Paneer: 1/2 cup",
        "Italian Seasoning: 1 tsp",
        "Kali mirch (Black pepper) swadanusar"
      ] : [
        "Pasta (Fettuccine/Penne/Fusilli): 200g",
        "Garlic cloves: 4 (minced)",
        "Heavy Cream: 1 cup",
        "Butter: 3 tbsp",
        "Parmesan Cheese or grated Paneer: 1/2 cup",
        "Italian seasoning: 1 tsp",
        "Crushed black pepper to taste"
      ];
      instructions = isHindiOrHinglish ? [
        "Pasta ko namkeen paani mein ubaal lein aur 1/2 cup pasta water alag nikal kar chhaan lein.",
        "Pan mein makkhan garam karein aur barik lahsun ko 1 minute tak sauté karein.",
        "Heavy cream daalein aur halka gaadha hone tak simmer hone dein.",
        "Cheese daalkar melt hone tak milayein. Italian seasoning, namak aur kali mirch daalein.",
        "Pasta aur thoda pasta water daalkar mix karein aur piping hot serve karein."
      ] : [
        "Boil the pasta in salted water until al dente, drain and reserve 1/2 cup of pasta water.",
        "In a pan, melt butter over medium heat. Sauté the minced garlic for 1 minute until fragrant.",
        "Pour in the heavy cream and bring to a simmer, letting it thicken slightly.",
        "Whisk in the cheese until melted and smooth. Season with Italian herbs, salt, and pepper.",
        "Toss the pasta in the sauce, adding a splash of pasta water if too thick, and serve immediately."
      ];
      chefTip = isHindiOrHinglish
        ? "Chef's Tip: Desi flavor ke liye isme sautéed shimla mirch aur lal mirch flakes daalein!"
        : "Chef's Tip: To give it a desified twist, add some sautéed bell peppers and a pinch of red chili flakes at the garlic sauté stage!";
    } else if (
      cleanDishName.includes('pancake') || cleanDishName.includes('cake') || cleanDishName.includes('waffle') ||
      cleanDishName.includes('cookie') || cleanDishName.includes('muffin') || cleanDishName.includes('scone') ||
      cleanDishName.includes('crepe') || cleanDishName.includes('donut') || cleanDishName.includes('cupcake') ||
      cleanDishName.includes('brownie') || cleanDishName.includes('pudding') || cleanDishName.includes('dessert') ||
      cleanDishName.includes('sweet') || cleanDishName.includes('kheer') || cleanDishName.includes('halwa') ||
      cleanDishName.includes('gulab jamun')
    ) {
      recipeTitle = `🍰 Heavenly ${dishName} (Fusion Style)`;
      ingredients = isHindiOrHinglish ? [
        "Aata ya Maida (Base flour): 1.5 cups",
        "Cheeni (Sweetener) ya Jaggery/Honey: 1/2 cup",
        "Makkhan ya Coconut Oil: 4 tbsp (melted)",
        "Baking Powder: 1 tsp",
        "Doodh (Milk): 1 cup",
        "Khushboo: 1/2 tsp vanilla extract ya thodi elaichi/dalchini powder",
        "Toppings: Dry fruits ya chocolate chips"
      ] : [
        "Base flour/mix: 1.5 cups (all-purpose flour, oat flour, or almond flour)",
        "Sweetener: 1/2 cup sugar, honey, maple syrup, or jaggery powder",
        "Butter or Coconut Oil: 4 tbsp (melted)",
        "Baking Agent: 1 tsp baking powder",
        "Liquid: 1 cup milk (or almond/oat milk for vegan option)",
        "Spicery: 1/2 tsp vanilla extract or a pinch of ground cardamom/cinnamon for that fusion touch",
        "Toppings: Chopped nuts, berries, or chocolate chips"
      ];
      instructions = isHindiOrHinglish ? [
        "Ek bade bowl mein aata, baking powder, aur elaichi ya dalchini powder mix karein.",
        "Dusre bowl mein pighla makkhan, cheeni/honey, vanilla extract aur doodh mix karein.",
        "Wet ingredients ko dry ingredients mein dhire-dhire daalkar smooth batter bana lein.",
        "Non-stick pan (pancakes ke liye) ya preheated oven (cake ke liye 175°C par) mein pakayein.",
        "Garam-garam dry fruits aur honey/chocolate syrup ke saath parosein."
      ] : [
        "In a mixing bowl, combine the flour, baking powder, and a pinch of ground cardamom or cinnamon.",
        "In another bowl, whisk the melted butter, sweetener, vanilla extract, and milk together.",
        "Gradually pour the wet ingredients into the dry ingredients, stirring gently until a smooth batter forms.",
        "Heat a non-stick pan/griddle (for pancakes/crepes) or preheat oven to 350°F (175°C) (for cakes/muffins).",
        "Cook or bake until golden brown. Serve hot topped with fresh berries, nuts, or a drizzle of maple syrup."
      ];
      chefTip = isHindiOrHinglish
        ? "Chef's Tip: Western desserts ke batter mein kesar ya elaichi daalne se behtareen desi aroma aata hai!"
        : "Chef's Tip: Add a pinch of cardamom (elaichi) or saffron (kesar) to Western dessert batters for a gorgeous, comforting Indian fusion aroma!";
    } else {
      // Say so, rather than make up a recipe that does not fit the dish
      return res.status(200).json({
        success: true,
        reply: isHindiOrHinglish
          ? 'Main abhi Gemini se connected nahi hoon, isliye iska jawab nahi de sakta. Abhi mere paas sirf kuch built-in recipes hain, jaise paneer butter masala, pasta, ramen aur iced latte.'
          : "I'm not connected to Gemini yet, so I can't answer that one. For now I only know a few built-in recipes, such as paneer butter masala, pasta, ramen and iced latte."
      });
    }

    let greeting = "👋 Namaste! I am your AI Fusion Chef. 🧑‍🍳✨";
    let fallbackNotice = "This is one of my built-in recipes, because I am not connected to Gemini yet.";
    let introText = "Here is a customized step-by-step recipe grimoire scroll for you:";

    if (isHindiOrHinglish) {
      greeting = "👋 Namaste! Main aapka AI Fusion Chef hoon. 🧑‍🍳✨";
      fallbackNotice = "Yeh meri built-in recipe hai, kyunki main abhi Gemini se connected nahi hoon.";
      introText = "Aapke liye custom step-by-step recipe scroll taiyaar hai:";
    }

    const reply = `${greeting}\n\n${fallbackNotice}\n\n${introText}\n\n### ${recipeTitle}\n\n**${isHindiOrHinglish ? 'Samagri (Ingredients):' : 'Key Ingredients:'}**\n${ingredients.map(i => `- ${i}`).join('\n')}\n\n**${isHindiOrHinglish ? 'Banane ki Vidhi (Instructions):' : 'Step-by-step Instructions:'}**\n${instructions.map((step, idx) => `${idx + 1}. ${step}`).join('\n')}\n\n💡 *${chefTip}*`;
    
    return res.status(200).json({ success: true, reply });
  }

  try {
    if (!(await withinLimit(`chef:${req.userId}`, MESSAGES_PER_HOUR, 60 * 60 * 1000))) {
      return res.status(429).json({ success: false, error: 'You have asked a lot of questions this hour. Please try again later.' });
    }

    const contents = history
      .filter(entry => typeof entry?.text === 'string' && entry.text.trim())
      .slice(-HISTORY_LENGTH)
      .map(entry => ({
        role: entry.sender === 'user' ? 'user' : 'model',
        parts: [{ text: entry.text.slice(0, 8000) }]
      }));
    // A conversation sent to Gemini has to open with the user
    while (contents.length && contents[0].role !== 'user') contents.shift();
    contents.push({ role: 'user', parts: [{ text: message }] });

    const model = (process.env.GEMINI_MODEL || '').trim() || DEFAULT_MODEL;
    const response = await axios.post(
      `${GEMINI_URL}/${encodeURIComponent(model)}:generateContent`,
      { systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] }, contents },
      { headers: { 'x-goog-api-key': apiKey }, timeout: 45000 }
    );

    const reply = (response.data?.candidates?.[0]?.content?.parts || [])
      .filter(part => part.text && !part.thought)
      .map(part => part.text)
      .join('')
      .trim();
    if (!reply) {
      return res.status(502).json({ success: false, error: 'Gemini sent back an empty answer. Please try asking in a different way.' });
    }
    return res.status(200).json({ success: true, reply });
  } catch (error) {
    // Log only the reason: the full error holds the request, API key included
    console.error('Gemini API error:', error.response?.status || error.code, error.response?.data?.error?.message || error.message);
    return res.status(502).json({ success: false, error: describeGeminiError(error) });
  }
};
