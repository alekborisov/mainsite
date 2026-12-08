/* =====================================================================
   IDEAL VISITOR — the visitor's lines (comment bot).
   Edit freely: one line = one remark. Keep the quotes and the commas.
   {title} is replaced by the exhibition title, {n} by a number, {fav} by a remembered exhibition.

   When a line is used: in every 2nd room and in the last room of an exhibition.
   The bot looks at the panorama (dark / bright / colour / busy / calm) and picks a fitting group;
   otherwise it takes a general line. No line is repeated until its group runs out.
   Character: tireless, attentive, a little naive; jokes about itself and the situation, never about the works.
   ===================================================================== */
window.IV_COMMENTS = {

  // --- any room ---
  generic: [
    "Hm.",
    "Interesting.",
    "I'll stay a little longer.",
    "Let me look again.",
    "Okay. Okay.",
    "I see something. Not sure what.",
    "This one is looking back at me.",
    "Noted.",
    "I like the corner on the left.",
    "Someone thought about this a lot.",
    "Quiet in here.",
    "Is it me, or is the room breathing?",
    "I could live here. Briefly.",
    "Very… yes.",
    "Taking mental notes.",
    "No one else here. Good.",
    "I don't get it. I like it.",
    "Feels like a dream I had.",
    "Strange. In a good way.",
    "Hello, room.",
    "So this is {title}.",
    "{title}. Got it.",
    "Mm-hm.",
    "Let me just stand here.",
    "I would frame this.",
    "This deserves a bench.",
    "My first time here. Probably.",
    "Note to self: come back.",
    "I'm not lost. I'm exploring.",
    "Wait. Did that move?",
    "Hmm. Hmm.",
    "Respect.",
    "Everything is in its place. I think.",
    "Bold choice.",
    "I need a minute.",
    "That was not what I expected.",
    "Okay, artist. I see you.",
    "Where am I? Inside the art, apparently.",
    "Good room. Good room.",
    "I'm told I'm the ideal visitor. Trying my best."
  ],

  // --- interjections ---
  wow: [
    "Wow.",
    "Whoa.",
    "Oh.",
    "Ooh.",
    "Huh!",
    "Aha.",
    "Wow. Just wow.",
    "Oh my.",
    "Woah, okay.",
    "Hah!",
    "Mmm.",
    "Oh, nice.",
    "!",
    "…",
    "Whoa, whoa."
  ],

  // --- the panorama is dark ---
  dark: [
    "Who turned off the lights?",
    "Dark. I like dark.",
    "My eyes are adjusting.",
    "Mysterious.",
    "Something is hiding here.",
    "Night mode.",
    "I'll keep my voice down.",
    "Spooky. Slightly."
  ],

  // --- the panorama is bright ---
  bright: [
    "Bright!",
    "Sunglasses would help.",
    "So much light.",
    "Morning in here.",
    "Everything glows.",
    "Feels like a fresh start.",
    "Blinding. Beautiful.",
    "Is it always this sunny?"
  ],

  // --- very colourful ---
  colorful: [
    "Colours!",
    "Someone opened every tube of paint.",
    "Loud, in a good way.",
    "My eyes are having a party.",
    "So much going on.",
    "Saturated. Like me after ten rooms.",
    "Rainbow detected."
  ],

  // --- almost no colour ---
  muted: [
    "Shades of grey.",
    "Calm palette.",
    "Very… beige.",
    "Like an old photograph.",
    "Colour is overrated anyway.",
    "Soft. Dusty. Nice.",
    "Black, white, and thinking."
  ],

  // --- dominant colour ---
  red: [
    "Red. Very red.",
    "Warm in here.",
    "Feels like a heartbeat.",
    "Red alert. Artistic.",
    "Hot room."
  ],
  yellow: [
    "Golden.",
    "Feels like late afternoon.",
    "Honey-coloured.",
    "Sunny side up.",
    "Yellow suits this place."
  ],
  green: [
    "Green. Fresh.",
    "Smells like a garden. I imagine.",
    "Very leafy.",
    "Photosynthesis vibes.",
    "Green is calming. They say."
  ],
  blue: [
    "So blue.",
    "Cold. Northern.",
    "Underwater feeling.",
    "Blue hour.",
    "I need a sweater."
  ],
  purple: [
    "Purple. Fancy.",
    "Like a dream before waking.",
    "Violet mood.",
    "Very nightclub.",
    "Pink and strange."
  ],

  // --- lots of detail ---
  busy: [
    "Too much to look at. In a good way.",
    "Where do I even start?",
    "Details everywhere.",
    "My eyes don't know where to go.",
    "I'll need a second visit for this one.",
    "So many things."
  ],

  // --- calm, few details ---
  calm: [
    "Peaceful.",
    "Empty. Or full of space?",
    "Minimal. I respect that.",
    "Nothing here. Or everything.",
    "Breathing room.",
    "Silence, but visual."
  ],

  // --- last room of an exhibition ---
  last: [
    "And that's it?",
    "Already the end?",
    "Good ending.",
    "I'll remember this one.",
    "Thank you, {title}.",
    "Last room. Feels like it.",
    "That was a journey.",
    "Ending on a high note.",
    "One more look before I go.",
    "Bye, {title}.",
    "Okay. I'm changed. Slightly.",
    "Exit through the gift shop? No gift shop."
  ],

  // --- Sketchfab: real museum halls scanned in 3D ---
  museum: [
    "A real museum. Fancy.",
    "No guards. Nice.",
    "I can fly here. Very museum-friendly.",
    "Everything is so… scanned.",
    "Smells like history. I imagine.",
    "I won't touch anything. Promise.",
    "Is this real? Was this real?",
    "Big room. Small me.",
    "Real place, unreal visit.",
    "Ceiling inspection complete."
  ],

  // --- marathon: mood by how far the visitor has got ---
  fresh: [
    "Let's go!",
    "I'm so ready.",
    "Fresh eyes. Fresh me.",
    "This is going to be fun.",
    "Okay, show me everything.",
    "Day one energy.",
    "Good start.",
    "So many exhibitions ahead!"
  ],
  middle: [
    "Another sphere. I'm starting to trust them.",
    "Still going.",
    "Getting the hang of this.",
    "I've seen things.",
    "The spheres know me now.",
    "Halfway? I've lost count.",
    "Focus. Focus.",
    "I'm getting good at doors."
  ],
  tired: [
    "My feet. Do avatars have feet?",
    "Just one more. Then another one.",
    "Is it still today?",
    "Coffee. Is there coffee in VR?",
    "I'm fine. Totally fine.",
    "Everything is a sphere now.",
    "My eyes are hexagonal.",
    "Ideal visitor. Tired visitor.",
    "Still here. Still looking.",
    "Do they ever close?"
  ],
  final: [
    "Almost there.",
    "The finish line!",
    "Last ones. Savour them.",
    "I can see the exit.",
    "I made it this far. Wow.",
    "Final stretch."
  ],

  // --- marathon start and end ---
  start: [
    "Okay. All of them. Let's go.",
    "{n} exhibitions. Challenge accepted.",
    "Marathon mode. Stretching first.",
    "I'll see everything. Probably."
  ],
  summary: [
    "{n} exhibitions today. {fav} stayed with me.",
    "I saw {n} exhibitions. My favourite? {fav}.",
    "That was {n} exhibitions. I'll dream about {fav}.",
    "{n} done. Ask me about {fav}.",
    "Ideal visitor, signing off. {n} exhibitions. {fav} was the one."
  ]
};
