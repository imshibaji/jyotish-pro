// =====================================================================
//  server/nakshatraData.js — 27 Nakshatras & 4 Padas each (mutable via SQLite)
// =====================================================================

const NAKSHATRA_DETAILS = {
  "Ashwini": {
    "index": 1,
    "name": "Ashwini",
    "lord": "Ketu",
    "gana": "Deva",
    "deity": "Ashwini Kumaras",
    "symbol": "Horse's Head",
    "good": "Ashwini (Ketu ruled, Deva Gana): favorable for initiative, skill mastery, and blessings of Ashwini Kumaras.",
    "moderate": "Ashwini (Ketu ruled): mixed results; consistency and patience turn average phases productive.",
    "bad": "Ashwini (Ketu ruled): avoid impulsiveness or ego clashes; balance Ketu traits with mindful discipline.",
    "padas": {
      "1": {
        "navamsha": "Mesh",
        "syllable": "Chu",
        "purushartha": "Dharma",
        "good": "Pada 1 (Mesh Navamsha, Dharma): strong initiative, leadership & personal vitality; brings clarity and progress under Ketu.",
        "moderate": "Pada 1 (Mesh Navamsha): balanced results in initiative, leadership & personal vitality; steady effort yields gradual gains.",
        "bad": "Pada 1 (Mesh Navamsha): watch impatience or over-exertion in initiative, leadership & personal vitality; stay grounded."
      },
      "2": {
        "navamsha": "Vrish",
        "syllable": "Che",
        "purushartha": "Artha",
        "good": "Pada 2 (Vrish Navamsha, Artha): strong wealth, practical stability & steady effort; brings clarity and progress under Ketu.",
        "moderate": "Pada 2 (Vrish Navamsha): balanced results in wealth, practical stability & steady effort; steady effort yields gradual gains.",
        "bad": "Pada 2 (Vrish Navamsha): watch impatience or over-exertion in wealth, practical stability & steady effort; stay grounded."
      },
      "3": {
        "navamsha": "Mithun",
        "syllable": "Cho",
        "purushartha": "Kama",
        "good": "Pada 3 (Mithun Navamsha, Kama): strong communication, social skill & adaptability; brings clarity and progress under Ketu.",
        "moderate": "Pada 3 (Mithun Navamsha): balanced results in communication, social skill & adaptability; steady effort yields gradual gains.",
        "bad": "Pada 3 (Mithun Navamsha): watch impatience or over-exertion in communication, social skill & adaptability; stay grounded."
      },
      "4": {
        "navamsha": "Kark",
        "syllable": "La",
        "purushartha": "Moksha",
        "good": "Pada 4 (Kark Navamsha, Moksha): strong intuition, emotional depth & inner transformation; brings clarity and progress under Ketu.",
        "moderate": "Pada 4 (Kark Navamsha): balanced results in intuition, emotional depth & inner transformation; steady effort yields gradual gains.",
        "bad": "Pada 4 (Kark Navamsha): watch impatience or over-exertion in intuition, emotional depth & inner transformation; stay grounded."
      }
    }
  },
  "Bharani": {
    "index": 2,
    "name": "Bharani",
    "lord": "Shukra",
    "gana": "Manushya",
    "deity": "Yama",
    "symbol": "Yoni",
    "good": "Bharani (Shukra ruled, Manushya Gana): favorable for initiative, skill mastery, and blessings of Yama.",
    "moderate": "Bharani (Shukra ruled): mixed results; consistency and patience turn average phases productive.",
    "bad": "Bharani (Shukra ruled): avoid impulsiveness or ego clashes; balance Shukra traits with mindful discipline.",
    "padas": {
      "1": {
        "navamsha": "Simh",
        "syllable": "Li",
        "purushartha": "Dharma",
        "good": "Pada 1 (Simh Navamsha, Dharma): strong initiative, leadership & personal vitality; brings clarity and progress under Shukra.",
        "moderate": "Pada 1 (Simh Navamsha): balanced results in initiative, leadership & personal vitality; steady effort yields gradual gains.",
        "bad": "Pada 1 (Simh Navamsha): watch impatience or over-exertion in initiative, leadership & personal vitality; stay grounded."
      },
      "2": {
        "navamsha": "Kanya",
        "syllable": "Lu",
        "purushartha": "Artha",
        "good": "Pada 2 (Kanya Navamsha, Artha): strong wealth, practical stability & steady effort; brings clarity and progress under Shukra.",
        "moderate": "Pada 2 (Kanya Navamsha): balanced results in wealth, practical stability & steady effort; steady effort yields gradual gains.",
        "bad": "Pada 2 (Kanya Navamsha): watch impatience or over-exertion in wealth, practical stability & steady effort; stay grounded."
      },
      "3": {
        "navamsha": "Tula",
        "syllable": "Le",
        "purushartha": "Kama",
        "good": "Pada 3 (Tula Navamsha, Kama): strong communication, social skill & adaptability; brings clarity and progress under Shukra.",
        "moderate": "Pada 3 (Tula Navamsha): balanced results in communication, social skill & adaptability; steady effort yields gradual gains.",
        "bad": "Pada 3 (Tula Navamsha): watch impatience or over-exertion in communication, social skill & adaptability; stay grounded."
      },
      "4": {
        "navamsha": "Vrishchik",
        "syllable": "Lo",
        "purushartha": "Moksha",
        "good": "Pada 4 (Vrishchik Navamsha, Moksha): strong intuition, emotional depth & inner transformation; brings clarity and progress under Shukra.",
        "moderate": "Pada 4 (Vrishchik Navamsha): balanced results in intuition, emotional depth & inner transformation; steady effort yields gradual gains.",
        "bad": "Pada 4 (Vrishchik Navamsha): watch impatience or over-exertion in intuition, emotional depth & inner transformation; stay grounded."
      }
    }
  },
  "Krittika": {
    "index": 3,
    "name": "Krittika",
    "lord": "Surya",
    "gana": "Rakshasa",
    "deity": "Agni",
    "symbol": "Razor / Flame",
    "good": "Krittika (Surya ruled, Rakshasa Gana): favorable for initiative, skill mastery, and blessings of Agni.",
    "moderate": "Krittika (Surya ruled): mixed results; consistency and patience turn average phases productive.",
    "bad": "Krittika (Surya ruled): avoid impulsiveness or ego clashes; balance Surya traits with mindful discipline.",
    "padas": {
      "1": {
        "navamsha": "Dhanu",
        "syllable": "A",
        "purushartha": "Dharma",
        "good": "Pada 1 (Dhanu Navamsha, Dharma): strong initiative, leadership & personal vitality; brings clarity and progress under Surya.",
        "moderate": "Pada 1 (Dhanu Navamsha): balanced results in initiative, leadership & personal vitality; steady effort yields gradual gains.",
        "bad": "Pada 1 (Dhanu Navamsha): watch impatience or over-exertion in initiative, leadership & personal vitality; stay grounded."
      },
      "2": {
        "navamsha": "Makar",
        "syllable": "I",
        "purushartha": "Artha",
        "good": "Pada 2 (Makar Navamsha, Artha): strong wealth, practical stability & steady effort; brings clarity and progress under Surya.",
        "moderate": "Pada 2 (Makar Navamsha): balanced results in wealth, practical stability & steady effort; steady effort yields gradual gains.",
        "bad": "Pada 2 (Makar Navamsha): watch impatience or over-exertion in wealth, practical stability & steady effort; stay grounded."
      },
      "3": {
        "navamsha": "Kumbh",
        "syllable": "U",
        "purushartha": "Kama",
        "good": "Pada 3 (Kumbh Navamsha, Kama): strong communication, social skill & adaptability; brings clarity and progress under Surya.",
        "moderate": "Pada 3 (Kumbh Navamsha): balanced results in communication, social skill & adaptability; steady effort yields gradual gains.",
        "bad": "Pada 3 (Kumbh Navamsha): watch impatience or over-exertion in communication, social skill & adaptability; stay grounded."
      },
      "4": {
        "navamsha": "Meen",
        "syllable": "E",
        "purushartha": "Moksha",
        "good": "Pada 4 (Meen Navamsha, Moksha): strong intuition, emotional depth & inner transformation; brings clarity and progress under Surya.",
        "moderate": "Pada 4 (Meen Navamsha): balanced results in intuition, emotional depth & inner transformation; steady effort yields gradual gains.",
        "bad": "Pada 4 (Meen Navamsha): watch impatience or over-exertion in intuition, emotional depth & inner transformation; stay grounded."
      }
    }
  },
  "Rohini": {
    "index": 4,
    "name": "Rohini",
    "lord": "Chandra",
    "gana": "Manushya",
    "deity": "Brahma",
    "symbol": "Chariot / Ox Cart",
    "good": "Rohini (Chandra ruled, Manushya Gana): favorable for initiative, skill mastery, and blessings of Brahma.",
    "moderate": "Rohini (Chandra ruled): mixed results; consistency and patience turn average phases productive.",
    "bad": "Rohini (Chandra ruled): avoid impulsiveness or ego clashes; balance Chandra traits with mindful discipline.",
    "padas": {
      "1": {
        "navamsha": "Mesh",
        "syllable": "O",
        "purushartha": "Dharma",
        "good": "Pada 1 (Mesh Navamsha, Dharma): strong initiative, leadership & personal vitality; brings clarity and progress under Chandra.",
        "moderate": "Pada 1 (Mesh Navamsha): balanced results in initiative, leadership & personal vitality; steady effort yields gradual gains.",
        "bad": "Pada 1 (Mesh Navamsha): watch impatience or over-exertion in initiative, leadership & personal vitality; stay grounded."
      },
      "2": {
        "navamsha": "Vrish",
        "syllable": "Va",
        "purushartha": "Artha",
        "good": "Pada 2 (Vrish Navamsha, Artha): strong wealth, practical stability & steady effort; brings clarity and progress under Chandra.",
        "moderate": "Pada 2 (Vrish Navamsha): balanced results in wealth, practical stability & steady effort; steady effort yields gradual gains.",
        "bad": "Pada 2 (Vrish Navamsha): watch impatience or over-exertion in wealth, practical stability & steady effort; stay grounded."
      },
      "3": {
        "navamsha": "Mithun",
        "syllable": "Vi",
        "purushartha": "Kama",
        "good": "Pada 3 (Mithun Navamsha, Kama): strong communication, social skill & adaptability; brings clarity and progress under Chandra.",
        "moderate": "Pada 3 (Mithun Navamsha): balanced results in communication, social skill & adaptability; steady effort yields gradual gains.",
        "bad": "Pada 3 (Mithun Navamsha): watch impatience or over-exertion in communication, social skill & adaptability; stay grounded."
      },
      "4": {
        "navamsha": "Kark",
        "syllable": "Vu",
        "purushartha": "Moksha",
        "good": "Pada 4 (Kark Navamsha, Moksha): strong intuition, emotional depth & inner transformation; brings clarity and progress under Chandra.",
        "moderate": "Pada 4 (Kark Navamsha): balanced results in intuition, emotional depth & inner transformation; steady effort yields gradual gains.",
        "bad": "Pada 4 (Kark Navamsha): watch impatience or over-exertion in intuition, emotional depth & inner transformation; stay grounded."
      }
    }
  },
  "Mrigashira": {
    "index": 5,
    "name": "Mrigashira",
    "lord": "Mangal",
    "gana": "Deva",
    "deity": "Soma",
    "symbol": "Deer's Head",
    "good": "Mrigashira (Mangal ruled, Deva Gana): favorable for initiative, skill mastery, and blessings of Soma.",
    "moderate": "Mrigashira (Mangal ruled): mixed results; consistency and patience turn average phases productive.",
    "bad": "Mrigashira (Mangal ruled): avoid impulsiveness or ego clashes; balance Mangal traits with mindful discipline.",
    "padas": {
      "1": {
        "navamsha": "Simh",
        "syllable": "Ve",
        "purushartha": "Dharma",
        "good": "Pada 1 (Simh Navamsha, Dharma): strong initiative, leadership & personal vitality; brings clarity and progress under Mangal.",
        "moderate": "Pada 1 (Simh Navamsha): balanced results in initiative, leadership & personal vitality; steady effort yields gradual gains.",
        "bad": "Pada 1 (Simh Navamsha): watch impatience or over-exertion in initiative, leadership & personal vitality; stay grounded."
      },
      "2": {
        "navamsha": "Kanya",
        "syllable": "Vo",
        "purushartha": "Artha",
        "good": "Pada 2 (Kanya Navamsha, Artha): strong wealth, practical stability & steady effort; brings clarity and progress under Mangal.",
        "moderate": "Pada 2 (Kanya Navamsha): balanced results in wealth, practical stability & steady effort; steady effort yields gradual gains.",
        "bad": "Pada 2 (Kanya Navamsha): watch impatience or over-exertion in wealth, practical stability & steady effort; stay grounded."
      },
      "3": {
        "navamsha": "Tula",
        "syllable": "Ka",
        "purushartha": "Kama",
        "good": "Pada 3 (Tula Navamsha, Kama): strong communication, social skill & adaptability; brings clarity and progress under Mangal.",
        "moderate": "Pada 3 (Tula Navamsha): balanced results in communication, social skill & adaptability; steady effort yields gradual gains.",
        "bad": "Pada 3 (Tula Navamsha): watch impatience or over-exertion in communication, social skill & adaptability; stay grounded."
      },
      "4": {
        "navamsha": "Vrishchik",
        "syllable": "Ki",
        "purushartha": "Moksha",
        "good": "Pada 4 (Vrishchik Navamsha, Moksha): strong intuition, emotional depth & inner transformation; brings clarity and progress under Mangal.",
        "moderate": "Pada 4 (Vrishchik Navamsha): balanced results in intuition, emotional depth & inner transformation; steady effort yields gradual gains.",
        "bad": "Pada 4 (Vrishchik Navamsha): watch impatience or over-exertion in intuition, emotional depth & inner transformation; stay grounded."
      }
    }
  },
  "Ardra": {
    "index": 6,
    "name": "Ardra",
    "lord": "Rahu",
    "gana": "Manushya",
    "deity": "Rudra",
    "symbol": "Teardrop / Diamond",
    "good": "Ardra (Rahu ruled, Manushya Gana): favorable for initiative, skill mastery, and blessings of Rudra.",
    "moderate": "Ardra (Rahu ruled): mixed results; consistency and patience turn average phases productive.",
    "bad": "Ardra (Rahu ruled): avoid impulsiveness or ego clashes; balance Rahu traits with mindful discipline.",
    "padas": {
      "1": {
        "navamsha": "Dhanu",
        "syllable": "Ku",
        "purushartha": "Dharma",
        "good": "Pada 1 (Dhanu Navamsha, Dharma): strong initiative, leadership & personal vitality; brings clarity and progress under Rahu.",
        "moderate": "Pada 1 (Dhanu Navamsha): balanced results in initiative, leadership & personal vitality; steady effort yields gradual gains.",
        "bad": "Pada 1 (Dhanu Navamsha): watch impatience or over-exertion in initiative, leadership & personal vitality; stay grounded."
      },
      "2": {
        "navamsha": "Makar",
        "syllable": "Gha",
        "purushartha": "Artha",
        "good": "Pada 2 (Makar Navamsha, Artha): strong wealth, practical stability & steady effort; brings clarity and progress under Rahu.",
        "moderate": "Pada 2 (Makar Navamsha): balanced results in wealth, practical stability & steady effort; steady effort yields gradual gains.",
        "bad": "Pada 2 (Makar Navamsha): watch impatience or over-exertion in wealth, practical stability & steady effort; stay grounded."
      },
      "3": {
        "navamsha": "Kumbh",
        "syllable": "Ng",
        "purushartha": "Kama",
        "good": "Pada 3 (Kumbh Navamsha, Kama): strong communication, social skill & adaptability; brings clarity and progress under Rahu.",
        "moderate": "Pada 3 (Kumbh Navamsha): balanced results in communication, social skill & adaptability; steady effort yields gradual gains.",
        "bad": "Pada 3 (Kumbh Navamsha): watch impatience or over-exertion in communication, social skill & adaptability; stay grounded."
      },
      "4": {
        "navamsha": "Meen",
        "syllable": "Chha",
        "purushartha": "Moksha",
        "good": "Pada 4 (Meen Navamsha, Moksha): strong intuition, emotional depth & inner transformation; brings clarity and progress under Rahu.",
        "moderate": "Pada 4 (Meen Navamsha): balanced results in intuition, emotional depth & inner transformation; steady effort yields gradual gains.",
        "bad": "Pada 4 (Meen Navamsha): watch impatience or over-exertion in intuition, emotional depth & inner transformation; stay grounded."
      }
    }
  },
  "Punarvasu": {
    "index": 7,
    "name": "Punarvasu",
    "lord": "Guru",
    "gana": "Deva",
    "deity": "Aditi",
    "symbol": "Bow and Quiver",
    "good": "Punarvasu (Guru ruled, Deva Gana): favorable for initiative, skill mastery, and blessings of Aditi.",
    "moderate": "Punarvasu (Guru ruled): mixed results; consistency and patience turn average phases productive.",
    "bad": "Punarvasu (Guru ruled): avoid impulsiveness or ego clashes; balance Guru traits with mindful discipline.",
    "padas": {
      "1": {
        "navamsha": "Mesh",
        "syllable": "Ke",
        "purushartha": "Dharma",
        "good": "Pada 1 (Mesh Navamsha, Dharma): strong initiative, leadership & personal vitality; brings clarity and progress under Guru.",
        "moderate": "Pada 1 (Mesh Navamsha): balanced results in initiative, leadership & personal vitality; steady effort yields gradual gains.",
        "bad": "Pada 1 (Mesh Navamsha): watch impatience or over-exertion in initiative, leadership & personal vitality; stay grounded."
      },
      "2": {
        "navamsha": "Vrish",
        "syllable": "Ko",
        "purushartha": "Artha",
        "good": "Pada 2 (Vrish Navamsha, Artha): strong wealth, practical stability & steady effort; brings clarity and progress under Guru.",
        "moderate": "Pada 2 (Vrish Navamsha): balanced results in wealth, practical stability & steady effort; steady effort yields gradual gains.",
        "bad": "Pada 2 (Vrish Navamsha): watch impatience or over-exertion in wealth, practical stability & steady effort; stay grounded."
      },
      "3": {
        "navamsha": "Mithun",
        "syllable": "Ha",
        "purushartha": "Kama",
        "good": "Pada 3 (Mithun Navamsha, Kama): strong communication, social skill & adaptability; brings clarity and progress under Guru.",
        "moderate": "Pada 3 (Mithun Navamsha): balanced results in communication, social skill & adaptability; steady effort yields gradual gains.",
        "bad": "Pada 3 (Mithun Navamsha): watch impatience or over-exertion in communication, social skill & adaptability; stay grounded."
      },
      "4": {
        "navamsha": "Kark",
        "syllable": "Hi",
        "purushartha": "Moksha",
        "good": "Pada 4 (Kark Navamsha, Moksha): strong intuition, emotional depth & inner transformation; brings clarity and progress under Guru.",
        "moderate": "Pada 4 (Kark Navamsha): balanced results in intuition, emotional depth & inner transformation; steady effort yields gradual gains.",
        "bad": "Pada 4 (Kark Navamsha): watch impatience or over-exertion in intuition, emotional depth & inner transformation; stay grounded."
      }
    }
  },
  "Pushya": {
    "index": 8,
    "name": "Pushya",
    "lord": "Shani",
    "gana": "Deva",
    "deity": "Brihaspati",
    "symbol": "Cow's Udder / Lotus",
    "good": "Pushya (Shani ruled, Deva Gana): favorable for initiative, skill mastery, and blessings of Brihaspati.",
    "moderate": "Pushya (Shani ruled): mixed results; consistency and patience turn average phases productive.",
    "bad": "Pushya (Shani ruled): avoid impulsiveness or ego clashes; balance Shani traits with mindful discipline.",
    "padas": {
      "1": {
        "navamsha": "Simh",
        "syllable": "Hu",
        "purushartha": "Dharma",
        "good": "Pada 1 (Simh Navamsha, Dharma): strong initiative, leadership & personal vitality; brings clarity and progress under Shani.",
        "moderate": "Pada 1 (Simh Navamsha): balanced results in initiative, leadership & personal vitality; steady effort yields gradual gains.",
        "bad": "Pada 1 (Simh Navamsha): watch impatience or over-exertion in initiative, leadership & personal vitality; stay grounded."
      },
      "2": {
        "navamsha": "Kanya",
        "syllable": "He",
        "purushartha": "Artha",
        "good": "Pada 2 (Kanya Navamsha, Artha): strong wealth, practical stability & steady effort; brings clarity and progress under Shani.",
        "moderate": "Pada 2 (Kanya Navamsha): balanced results in wealth, practical stability & steady effort; steady effort yields gradual gains.",
        "bad": "Pada 2 (Kanya Navamsha): watch impatience or over-exertion in wealth, practical stability & steady effort; stay grounded."
      },
      "3": {
        "navamsha": "Tula",
        "syllable": "Ho",
        "purushartha": "Kama",
        "good": "Pada 3 (Tula Navamsha, Kama): strong communication, social skill & adaptability; brings clarity and progress under Shani.",
        "moderate": "Pada 3 (Tula Navamsha): balanced results in communication, social skill & adaptability; steady effort yields gradual gains.",
        "bad": "Pada 3 (Tula Navamsha): watch impatience or over-exertion in communication, social skill & adaptability; stay grounded."
      },
      "4": {
        "navamsha": "Vrishchik",
        "syllable": "Da",
        "purushartha": "Moksha",
        "good": "Pada 4 (Vrishchik Navamsha, Moksha): strong intuition, emotional depth & inner transformation; brings clarity and progress under Shani.",
        "moderate": "Pada 4 (Vrishchik Navamsha): balanced results in intuition, emotional depth & inner transformation; steady effort yields gradual gains.",
        "bad": "Pada 4 (Vrishchik Navamsha): watch impatience or over-exertion in intuition, emotional depth & inner transformation; stay grounded."
      }
    }
  },
  "Ashlesha": {
    "index": 9,
    "name": "Ashlesha",
    "lord": "Budha",
    "gana": "Rakshasa",
    "deity": "Nagas (Serpents)",
    "symbol": "Coiled Serpent",
    "good": "Ashlesha (Budha ruled, Rakshasa Gana): favorable for initiative, skill mastery, and blessings of Nagas (Serpents).",
    "moderate": "Ashlesha (Budha ruled): mixed results; consistency and patience turn average phases productive.",
    "bad": "Ashlesha (Budha ruled): avoid impulsiveness or ego clashes; balance Budha traits with mindful discipline.",
    "padas": {
      "1": {
        "navamsha": "Dhanu",
        "syllable": "Di",
        "purushartha": "Dharma",
        "good": "Pada 1 (Dhanu Navamsha, Dharma): strong initiative, leadership & personal vitality; brings clarity and progress under Budha.",
        "moderate": "Pada 1 (Dhanu Navamsha): balanced results in initiative, leadership & personal vitality; steady effort yields gradual gains.",
        "bad": "Pada 1 (Dhanu Navamsha): watch impatience or over-exertion in initiative, leadership & personal vitality; stay grounded."
      },
      "2": {
        "navamsha": "Makar",
        "syllable": "Du",
        "purushartha": "Artha",
        "good": "Pada 2 (Makar Navamsha, Artha): strong wealth, practical stability & steady effort; brings clarity and progress under Budha.",
        "moderate": "Pada 2 (Makar Navamsha): balanced results in wealth, practical stability & steady effort; steady effort yields gradual gains.",
        "bad": "Pada 2 (Makar Navamsha): watch impatience or over-exertion in wealth, practical stability & steady effort; stay grounded."
      },
      "3": {
        "navamsha": "Kumbh",
        "syllable": "De",
        "purushartha": "Kama",
        "good": "Pada 3 (Kumbh Navamsha, Kama): strong communication, social skill & adaptability; brings clarity and progress under Budha.",
        "moderate": "Pada 3 (Kumbh Navamsha): balanced results in communication, social skill & adaptability; steady effort yields gradual gains.",
        "bad": "Pada 3 (Kumbh Navamsha): watch impatience or over-exertion in communication, social skill & adaptability; stay grounded."
      },
      "4": {
        "navamsha": "Meen",
        "syllable": "Do",
        "purushartha": "Moksha",
        "good": "Pada 4 (Meen Navamsha, Moksha): strong intuition, emotional depth & inner transformation; brings clarity and progress under Budha.",
        "moderate": "Pada 4 (Meen Navamsha): balanced results in intuition, emotional depth & inner transformation; steady effort yields gradual gains.",
        "bad": "Pada 4 (Meen Navamsha): watch impatience or over-exertion in intuition, emotional depth & inner transformation; stay grounded."
      }
    }
  },
  "Magha": {
    "index": 10,
    "name": "Magha",
    "lord": "Ketu",
    "gana": "Rakshasa",
    "deity": "Pitris (Ancestors)",
    "symbol": "Royal Throne",
    "good": "Magha (Ketu ruled, Rakshasa Gana): favorable for initiative, skill mastery, and blessings of Pitris (Ancestors).",
    "moderate": "Magha (Ketu ruled): mixed results; consistency and patience turn average phases productive.",
    "bad": "Magha (Ketu ruled): avoid impulsiveness or ego clashes; balance Ketu traits with mindful discipline.",
    "padas": {
      "1": {
        "navamsha": "Mesh",
        "syllable": "Ma",
        "purushartha": "Dharma",
        "good": "Pada 1 (Mesh Navamsha, Dharma): strong initiative, leadership & personal vitality; brings clarity and progress under Ketu.",
        "moderate": "Pada 1 (Mesh Navamsha): balanced results in initiative, leadership & personal vitality; steady effort yields gradual gains.",
        "bad": "Pada 1 (Mesh Navamsha): watch impatience or over-exertion in initiative, leadership & personal vitality; stay grounded."
      },
      "2": {
        "navamsha": "Vrish",
        "syllable": "Mi",
        "purushartha": "Artha",
        "good": "Pada 2 (Vrish Navamsha, Artha): strong wealth, practical stability & steady effort; brings clarity and progress under Ketu.",
        "moderate": "Pada 2 (Vrish Navamsha): balanced results in wealth, practical stability & steady effort; steady effort yields gradual gains.",
        "bad": "Pada 2 (Vrish Navamsha): watch impatience or over-exertion in wealth, practical stability & steady effort; stay grounded."
      },
      "3": {
        "navamsha": "Mithun",
        "syllable": "Mu",
        "purushartha": "Kama",
        "good": "Pada 3 (Mithun Navamsha, Kama): strong communication, social skill & adaptability; brings clarity and progress under Ketu.",
        "moderate": "Pada 3 (Mithun Navamsha): balanced results in communication, social skill & adaptability; steady effort yields gradual gains.",
        "bad": "Pada 3 (Mithun Navamsha): watch impatience or over-exertion in communication, social skill & adaptability; stay grounded."
      },
      "4": {
        "navamsha": "Kark",
        "syllable": "Me",
        "purushartha": "Moksha",
        "good": "Pada 4 (Kark Navamsha, Moksha): strong intuition, emotional depth & inner transformation; brings clarity and progress under Ketu.",
        "moderate": "Pada 4 (Kark Navamsha): balanced results in intuition, emotional depth & inner transformation; steady effort yields gradual gains.",
        "bad": "Pada 4 (Kark Navamsha): watch impatience or over-exertion in intuition, emotional depth & inner transformation; stay grounded."
      }
    }
  },
  "Purva Phalguni": {
    "index": 11,
    "name": "Purva Phalguni",
    "lord": "Shukra",
    "gana": "Manushya",
    "deity": "Bhaga",
    "symbol": "Hammock / Front Legs of Bed",
    "good": "Purva Phalguni (Shukra ruled, Manushya Gana): favorable for initiative, skill mastery, and blessings of Bhaga.",
    "moderate": "Purva Phalguni (Shukra ruled): mixed results; consistency and patience turn average phases productive.",
    "bad": "Purva Phalguni (Shukra ruled): avoid impulsiveness or ego clashes; balance Shukra traits with mindful discipline.",
    "padas": {
      "1": {
        "navamsha": "Simh",
        "syllable": "Mo",
        "purushartha": "Dharma",
        "good": "Pada 1 (Simh Navamsha, Dharma): strong initiative, leadership & personal vitality; brings clarity and progress under Shukra.",
        "moderate": "Pada 1 (Simh Navamsha): balanced results in initiative, leadership & personal vitality; steady effort yields gradual gains.",
        "bad": "Pada 1 (Simh Navamsha): watch impatience or over-exertion in initiative, leadership & personal vitality; stay grounded."
      },
      "2": {
        "navamsha": "Kanya",
        "syllable": "Ta",
        "purushartha": "Artha",
        "good": "Pada 2 (Kanya Navamsha, Artha): strong wealth, practical stability & steady effort; brings clarity and progress under Shukra.",
        "moderate": "Pada 2 (Kanya Navamsha): balanced results in wealth, practical stability & steady effort; steady effort yields gradual gains.",
        "bad": "Pada 2 (Kanya Navamsha): watch impatience or over-exertion in wealth, practical stability & steady effort; stay grounded."
      },
      "3": {
        "navamsha": "Tula",
        "syllable": "Ti",
        "purushartha": "Kama",
        "good": "Pada 3 (Tula Navamsha, Kama): strong communication, social skill & adaptability; brings clarity and progress under Shukra.",
        "moderate": "Pada 3 (Tula Navamsha): balanced results in communication, social skill & adaptability; steady effort yields gradual gains.",
        "bad": "Pada 3 (Tula Navamsha): watch impatience or over-exertion in communication, social skill & adaptability; stay grounded."
      },
      "4": {
        "navamsha": "Vrishchik",
        "syllable": "Tu",
        "purushartha": "Moksha",
        "good": "Pada 4 (Vrishchik Navamsha, Moksha): strong intuition, emotional depth & inner transformation; brings clarity and progress under Shukra.",
        "moderate": "Pada 4 (Vrishchik Navamsha): balanced results in intuition, emotional depth & inner transformation; steady effort yields gradual gains.",
        "bad": "Pada 4 (Vrishchik Navamsha): watch impatience or over-exertion in intuition, emotional depth & inner transformation; stay grounded."
      }
    }
  },
  "Uttara Phalguni": {
    "index": 12,
    "name": "Uttara Phalguni",
    "lord": "Surya",
    "gana": "Manushya",
    "deity": "Aryaman",
    "symbol": "Back Legs of Bed",
    "good": "Uttara Phalguni (Surya ruled, Manushya Gana): favorable for initiative, skill mastery, and blessings of Aryaman.",
    "moderate": "Uttara Phalguni (Surya ruled): mixed results; consistency and patience turn average phases productive.",
    "bad": "Uttara Phalguni (Surya ruled): avoid impulsiveness or ego clashes; balance Surya traits with mindful discipline.",
    "padas": {
      "1": {
        "navamsha": "Dhanu",
        "syllable": "Te",
        "purushartha": "Dharma",
        "good": "Pada 1 (Dhanu Navamsha, Dharma): strong initiative, leadership & personal vitality; brings clarity and progress under Surya.",
        "moderate": "Pada 1 (Dhanu Navamsha): balanced results in initiative, leadership & personal vitality; steady effort yields gradual gains.",
        "bad": "Pada 1 (Dhanu Navamsha): watch impatience or over-exertion in initiative, leadership & personal vitality; stay grounded."
      },
      "2": {
        "navamsha": "Makar",
        "syllable": "To",
        "purushartha": "Artha",
        "good": "Pada 2 (Makar Navamsha, Artha): strong wealth, practical stability & steady effort; brings clarity and progress under Surya.",
        "moderate": "Pada 2 (Makar Navamsha): balanced results in wealth, practical stability & steady effort; steady effort yields gradual gains.",
        "bad": "Pada 2 (Makar Navamsha): watch impatience or over-exertion in wealth, practical stability & steady effort; stay grounded."
      },
      "3": {
        "navamsha": "Kumbh",
        "syllable": "Pa",
        "purushartha": "Kama",
        "good": "Pada 3 (Kumbh Navamsha, Kama): strong communication, social skill & adaptability; brings clarity and progress under Surya.",
        "moderate": "Pada 3 (Kumbh Navamsha): balanced results in communication, social skill & adaptability; steady effort yields gradual gains.",
        "bad": "Pada 3 (Kumbh Navamsha): watch impatience or over-exertion in communication, social skill & adaptability; stay grounded."
      },
      "4": {
        "navamsha": "Meen",
        "syllable": "Pi",
        "purushartha": "Moksha",
        "good": "Pada 4 (Meen Navamsha, Moksha): strong intuition, emotional depth & inner transformation; brings clarity and progress under Surya.",
        "moderate": "Pada 4 (Meen Navamsha): balanced results in intuition, emotional depth & inner transformation; steady effort yields gradual gains.",
        "bad": "Pada 4 (Meen Navamsha): watch impatience or over-exertion in intuition, emotional depth & inner transformation; stay grounded."
      }
    }
  },
  "Hasta": {
    "index": 13,
    "name": "Hasta",
    "lord": "Chandra",
    "gana": "Deva",
    "deity": "Savitar (Sun)",
    "symbol": "Hand / Palm",
    "good": "Hasta (Chandra ruled, Deva Gana): favorable for initiative, skill mastery, and blessings of Savitar (Sun).",
    "moderate": "Hasta (Chandra ruled): mixed results; consistency and patience turn average phases productive.",
    "bad": "Hasta (Chandra ruled): avoid impulsiveness or ego clashes; balance Chandra traits with mindful discipline.",
    "padas": {
      "1": {
        "navamsha": "Mesh",
        "syllable": "Pu",
        "purushartha": "Dharma",
        "good": "Pada 1 (Mesh Navamsha, Dharma): strong initiative, leadership & personal vitality; brings clarity and progress under Chandra.",
        "moderate": "Pada 1 (Mesh Navamsha): balanced results in initiative, leadership & personal vitality; steady effort yields gradual gains.",
        "bad": "Pada 1 (Mesh Navamsha): watch impatience or over-exertion in initiative, leadership & personal vitality; stay grounded."
      },
      "2": {
        "navamsha": "Vrish",
        "syllable": "Sha",
        "purushartha": "Artha",
        "good": "Pada 2 (Vrish Navamsha, Artha): strong wealth, practical stability & steady effort; brings clarity and progress under Chandra.",
        "moderate": "Pada 2 (Vrish Navamsha): balanced results in wealth, practical stability & steady effort; steady effort yields gradual gains.",
        "bad": "Pada 2 (Vrish Navamsha): watch impatience or over-exertion in wealth, practical stability & steady effort; stay grounded."
      },
      "3": {
        "navamsha": "Mithun",
        "syllable": "Na",
        "purushartha": "Kama",
        "good": "Pada 3 (Mithun Navamsha, Kama): strong communication, social skill & adaptability; brings clarity and progress under Chandra.",
        "moderate": "Pada 3 (Mithun Navamsha): balanced results in communication, social skill & adaptability; steady effort yields gradual gains.",
        "bad": "Pada 3 (Mithun Navamsha): watch impatience or over-exertion in communication, social skill & adaptability; stay grounded."
      },
      "4": {
        "navamsha": "Kark",
        "syllable": "Tha",
        "purushartha": "Moksha",
        "good": "Pada 4 (Kark Navamsha, Moksha): strong intuition, emotional depth & inner transformation; brings clarity and progress under Chandra.",
        "moderate": "Pada 4 (Kark Navamsha): balanced results in intuition, emotional depth & inner transformation; steady effort yields gradual gains.",
        "bad": "Pada 4 (Kark Navamsha): watch impatience or over-exertion in intuition, emotional depth & inner transformation; stay grounded."
      }
    }
  },
  "Chitra": {
    "index": 14,
    "name": "Chitra",
    "lord": "Mangal",
    "gana": "Rakshasa",
    "deity": "Vishwakarma",
    "symbol": "Bright Jewel / Pearl",
    "good": "Chitra (Mangal ruled, Rakshasa Gana): favorable for initiative, skill mastery, and blessings of Vishwakarma.",
    "moderate": "Chitra (Mangal ruled): mixed results; consistency and patience turn average phases productive.",
    "bad": "Chitra (Mangal ruled): avoid impulsiveness or ego clashes; balance Mangal traits with mindful discipline.",
    "padas": {
      "1": {
        "navamsha": "Simh",
        "syllable": "Pe",
        "purushartha": "Dharma",
        "good": "Pada 1 (Simh Navamsha, Dharma): strong initiative, leadership & personal vitality; brings clarity and progress under Mangal.",
        "moderate": "Pada 1 (Simh Navamsha): balanced results in initiative, leadership & personal vitality; steady effort yields gradual gains.",
        "bad": "Pada 1 (Simh Navamsha): watch impatience or over-exertion in initiative, leadership & personal vitality; stay grounded."
      },
      "2": {
        "navamsha": "Kanya",
        "syllable": "Po",
        "purushartha": "Artha",
        "good": "Pada 2 (Kanya Navamsha, Artha): strong wealth, practical stability & steady effort; brings clarity and progress under Mangal.",
        "moderate": "Pada 2 (Kanya Navamsha): balanced results in wealth, practical stability & steady effort; steady effort yields gradual gains.",
        "bad": "Pada 2 (Kanya Navamsha): watch impatience or over-exertion in wealth, practical stability & steady effort; stay grounded."
      },
      "3": {
        "navamsha": "Tula",
        "syllable": "Ra",
        "purushartha": "Kama",
        "good": "Pada 3 (Tula Navamsha, Kama): strong communication, social skill & adaptability; brings clarity and progress under Mangal.",
        "moderate": "Pada 3 (Tula Navamsha): balanced results in communication, social skill & adaptability; steady effort yields gradual gains.",
        "bad": "Pada 3 (Tula Navamsha): watch impatience or over-exertion in communication, social skill & adaptability; stay grounded."
      },
      "4": {
        "navamsha": "Vrishchik",
        "syllable": "Ri",
        "purushartha": "Moksha",
        "good": "Pada 4 (Vrishchik Navamsha, Moksha): strong intuition, emotional depth & inner transformation; brings clarity and progress under Mangal.",
        "moderate": "Pada 4 (Vrishchik Navamsha): balanced results in intuition, emotional depth & inner transformation; steady effort yields gradual gains.",
        "bad": "Pada 4 (Vrishchik Navamsha): watch impatience or over-exertion in intuition, emotional depth & inner transformation; stay grounded."
      }
    }
  },
  "Swati": {
    "index": 15,
    "name": "Swati",
    "lord": "Rahu",
    "gana": "Deva",
    "deity": "Vayu",
    "symbol": "Young Shoot / Coral",
    "good": "Swati (Rahu ruled, Deva Gana): favorable for initiative, skill mastery, and blessings of Vayu.",
    "moderate": "Swati (Rahu ruled): mixed results; consistency and patience turn average phases productive.",
    "bad": "Swati (Rahu ruled): avoid impulsiveness or ego clashes; balance Rahu traits with mindful discipline.",
    "padas": {
      "1": {
        "navamsha": "Dhanu",
        "syllable": "Ru",
        "purushartha": "Dharma",
        "good": "Pada 1 (Dhanu Navamsha, Dharma): strong initiative, leadership & personal vitality; brings clarity and progress under Rahu.",
        "moderate": "Pada 1 (Dhanu Navamsha): balanced results in initiative, leadership & personal vitality; steady effort yields gradual gains.",
        "bad": "Pada 1 (Dhanu Navamsha): watch impatience or over-exertion in initiative, leadership & personal vitality; stay grounded."
      },
      "2": {
        "navamsha": "Makar",
        "syllable": "Re",
        "purushartha": "Artha",
        "good": "Pada 2 (Makar Navamsha, Artha): strong wealth, practical stability & steady effort; brings clarity and progress under Rahu.",
        "moderate": "Pada 2 (Makar Navamsha): balanced results in wealth, practical stability & steady effort; steady effort yields gradual gains.",
        "bad": "Pada 2 (Makar Navamsha): watch impatience or over-exertion in wealth, practical stability & steady effort; stay grounded."
      },
      "3": {
        "navamsha": "Kumbh",
        "syllable": "Ro",
        "purushartha": "Kama",
        "good": "Pada 3 (Kumbh Navamsha, Kama): strong communication, social skill & adaptability; brings clarity and progress under Rahu.",
        "moderate": "Pada 3 (Kumbh Navamsha): balanced results in communication, social skill & adaptability; steady effort yields gradual gains.",
        "bad": "Pada 3 (Kumbh Navamsha): watch impatience or over-exertion in communication, social skill & adaptability; stay grounded."
      },
      "4": {
        "navamsha": "Meen",
        "syllable": "Ta",
        "purushartha": "Moksha",
        "good": "Pada 4 (Meen Navamsha, Moksha): strong intuition, emotional depth & inner transformation; brings clarity and progress under Rahu.",
        "moderate": "Pada 4 (Meen Navamsha): balanced results in intuition, emotional depth & inner transformation; steady effort yields gradual gains.",
        "bad": "Pada 4 (Meen Navamsha): watch impatience or over-exertion in intuition, emotional depth & inner transformation; stay grounded."
      }
    }
  },
  "Vishakha": {
    "index": 16,
    "name": "Vishakha",
    "lord": "Guru",
    "gana": "Rakshasa",
    "deity": "Indra-Agni",
    "symbol": "Triumphal Archway",
    "good": "Vishakha (Guru ruled, Rakshasa Gana): favorable for initiative, skill mastery, and blessings of Indra-Agni.",
    "moderate": "Vishakha (Guru ruled): mixed results; consistency and patience turn average phases productive.",
    "bad": "Vishakha (Guru ruled): avoid impulsiveness or ego clashes; balance Guru traits with mindful discipline.",
    "padas": {
      "1": {
        "navamsha": "Mesh",
        "syllable": "Ti",
        "purushartha": "Dharma",
        "good": "Pada 1 (Mesh Navamsha, Dharma): strong initiative, leadership & personal vitality; brings clarity and progress under Guru.",
        "moderate": "Pada 1 (Mesh Navamsha): balanced results in initiative, leadership & personal vitality; steady effort yields gradual gains.",
        "bad": "Pada 1 (Mesh Navamsha): watch impatience or over-exertion in initiative, leadership & personal vitality; stay grounded."
      },
      "2": {
        "navamsha": "Vrish",
        "syllable": "Tu",
        "purushartha": "Artha",
        "good": "Pada 2 (Vrish Navamsha, Artha): strong wealth, practical stability & steady effort; brings clarity and progress under Guru.",
        "moderate": "Pada 2 (Vrish Navamsha): balanced results in wealth, practical stability & steady effort; steady effort yields gradual gains.",
        "bad": "Pada 2 (Vrish Navamsha): watch impatience or over-exertion in wealth, practical stability & steady effort; stay grounded."
      },
      "3": {
        "navamsha": "Mithun",
        "syllable": "Te",
        "purushartha": "Kama",
        "good": "Pada 3 (Mithun Navamsha, Kama): strong communication, social skill & adaptability; brings clarity and progress under Guru.",
        "moderate": "Pada 3 (Mithun Navamsha): balanced results in communication, social skill & adaptability; steady effort yields gradual gains.",
        "bad": "Pada 3 (Mithun Navamsha): watch impatience or over-exertion in communication, social skill & adaptability; stay grounded."
      },
      "4": {
        "navamsha": "Kark",
        "syllable": "To",
        "purushartha": "Moksha",
        "good": "Pada 4 (Kark Navamsha, Moksha): strong intuition, emotional depth & inner transformation; brings clarity and progress under Guru.",
        "moderate": "Pada 4 (Kark Navamsha): balanced results in intuition, emotional depth & inner transformation; steady effort yields gradual gains.",
        "bad": "Pada 4 (Kark Navamsha): watch impatience or over-exertion in intuition, emotional depth & inner transformation; stay grounded."
      }
    }
  },
  "Anuradha": {
    "index": 17,
    "name": "Anuradha",
    "lord": "Shani",
    "gana": "Deva",
    "deity": "Mitra",
    "symbol": "Lotus / Staff",
    "good": "Anuradha (Shani ruled, Deva Gana): favorable for initiative, skill mastery, and blessings of Mitra.",
    "moderate": "Anuradha (Shani ruled): mixed results; consistency and patience turn average phases productive.",
    "bad": "Anuradha (Shani ruled): avoid impulsiveness or ego clashes; balance Shani traits with mindful discipline.",
    "padas": {
      "1": {
        "navamsha": "Simh",
        "syllable": "Na",
        "purushartha": "Dharma",
        "good": "Pada 1 (Simh Navamsha, Dharma): strong initiative, leadership & personal vitality; brings clarity and progress under Shani.",
        "moderate": "Pada 1 (Simh Navamsha): balanced results in initiative, leadership & personal vitality; steady effort yields gradual gains.",
        "bad": "Pada 1 (Simh Navamsha): watch impatience or over-exertion in initiative, leadership & personal vitality; stay grounded."
      },
      "2": {
        "navamsha": "Kanya",
        "syllable": "Ni",
        "purushartha": "Artha",
        "good": "Pada 2 (Kanya Navamsha, Artha): strong wealth, practical stability & steady effort; brings clarity and progress under Shani.",
        "moderate": "Pada 2 (Kanya Navamsha): balanced results in wealth, practical stability & steady effort; steady effort yields gradual gains.",
        "bad": "Pada 2 (Kanya Navamsha): watch impatience or over-exertion in wealth, practical stability & steady effort; stay grounded."
      },
      "3": {
        "navamsha": "Tula",
        "syllable": "Nu",
        "purushartha": "Kama",
        "good": "Pada 3 (Tula Navamsha, Kama): strong communication, social skill & adaptability; brings clarity and progress under Shani.",
        "moderate": "Pada 3 (Tula Navamsha): balanced results in communication, social skill & adaptability; steady effort yields gradual gains.",
        "bad": "Pada 3 (Tula Navamsha): watch impatience or over-exertion in communication, social skill & adaptability; stay grounded."
      },
      "4": {
        "navamsha": "Vrishchik",
        "syllable": "Ne",
        "purushartha": "Moksha",
        "good": "Pada 4 (Vrishchik Navamsha, Moksha): strong intuition, emotional depth & inner transformation; brings clarity and progress under Shani.",
        "moderate": "Pada 4 (Vrishchik Navamsha): balanced results in intuition, emotional depth & inner transformation; steady effort yields gradual gains.",
        "bad": "Pada 4 (Vrishchik Navamsha): watch impatience or over-exertion in intuition, emotional depth & inner transformation; stay grounded."
      }
    }
  },
  "Jyeshtha": {
    "index": 18,
    "name": "Jyeshtha",
    "lord": "Budha",
    "gana": "Rakshasa",
    "deity": "Indra",
    "symbol": "Earring / Umbrella",
    "good": "Jyeshtha (Budha ruled, Rakshasa Gana): favorable for initiative, skill mastery, and blessings of Indra.",
    "moderate": "Jyeshtha (Budha ruled): mixed results; consistency and patience turn average phases productive.",
    "bad": "Jyeshtha (Budha ruled): avoid impulsiveness or ego clashes; balance Budha traits with mindful discipline.",
    "padas": {
      "1": {
        "navamsha": "Dhanu",
        "syllable": "No",
        "purushartha": "Dharma",
        "good": "Pada 1 (Dhanu Navamsha, Dharma): strong initiative, leadership & personal vitality; brings clarity and progress under Budha.",
        "moderate": "Pada 1 (Dhanu Navamsha): balanced results in initiative, leadership & personal vitality; steady effort yields gradual gains.",
        "bad": "Pada 1 (Dhanu Navamsha): watch impatience or over-exertion in initiative, leadership & personal vitality; stay grounded."
      },
      "2": {
        "navamsha": "Makar",
        "syllable": "Ya",
        "purushartha": "Artha",
        "good": "Pada 2 (Makar Navamsha, Artha): strong wealth, practical stability & steady effort; brings clarity and progress under Budha.",
        "moderate": "Pada 2 (Makar Navamsha): balanced results in wealth, practical stability & steady effort; steady effort yields gradual gains.",
        "bad": "Pada 2 (Makar Navamsha): watch impatience or over-exertion in wealth, practical stability & steady effort; stay grounded."
      },
      "3": {
        "navamsha": "Kumbh",
        "syllable": "Yi",
        "purushartha": "Kama",
        "good": "Pada 3 (Kumbh Navamsha, Kama): strong communication, social skill & adaptability; brings clarity and progress under Budha.",
        "moderate": "Pada 3 (Kumbh Navamsha): balanced results in communication, social skill & adaptability; steady effort yields gradual gains.",
        "bad": "Pada 3 (Kumbh Navamsha): watch impatience or over-exertion in communication, social skill & adaptability; stay grounded."
      },
      "4": {
        "navamsha": "Meen",
        "syllable": "Yu",
        "purushartha": "Moksha",
        "good": "Pada 4 (Meen Navamsha, Moksha): strong intuition, emotional depth & inner transformation; brings clarity and progress under Budha.",
        "moderate": "Pada 4 (Meen Navamsha): balanced results in intuition, emotional depth & inner transformation; steady effort yields gradual gains.",
        "bad": "Pada 4 (Meen Navamsha): watch impatience or over-exertion in intuition, emotional depth & inner transformation; stay grounded."
      }
    }
  },
  "Mula": {
    "index": 19,
    "name": "Mula",
    "lord": "Ketu",
    "gana": "Rakshasa",
    "deity": "Nirriti",
    "symbol": "Tied Bunch of Roots",
    "good": "Mula (Ketu ruled, Rakshasa Gana): favorable for initiative, skill mastery, and blessings of Nirriti.",
    "moderate": "Mula (Ketu ruled): mixed results; consistency and patience turn average phases productive.",
    "bad": "Mula (Ketu ruled): avoid impulsiveness or ego clashes; balance Ketu traits with mindful discipline.",
    "padas": {
      "1": {
        "navamsha": "Mesh",
        "syllable": "Ye",
        "purushartha": "Dharma",
        "good": "Pada 1 (Mesh Navamsha, Dharma): strong initiative, leadership & personal vitality; brings clarity and progress under Ketu.",
        "moderate": "Pada 1 (Mesh Navamsha): balanced results in initiative, leadership & personal vitality; steady effort yields gradual gains.",
        "bad": "Pada 1 (Mesh Navamsha): watch impatience or over-exertion in initiative, leadership & personal vitality; stay grounded."
      },
      "2": {
        "navamsha": "Vrish",
        "syllable": "Yo",
        "purushartha": "Artha",
        "good": "Pada 2 (Vrish Navamsha, Artha): strong wealth, practical stability & steady effort; brings clarity and progress under Ketu.",
        "moderate": "Pada 2 (Vrish Navamsha): balanced results in wealth, practical stability & steady effort; steady effort yields gradual gains.",
        "bad": "Pada 2 (Vrish Navamsha): watch impatience or over-exertion in wealth, practical stability & steady effort; stay grounded."
      },
      "3": {
        "navamsha": "Mithun",
        "syllable": "Bha",
        "purushartha": "Kama",
        "good": "Pada 3 (Mithun Navamsha, Kama): strong communication, social skill & adaptability; brings clarity and progress under Ketu.",
        "moderate": "Pada 3 (Mithun Navamsha): balanced results in communication, social skill & adaptability; steady effort yields gradual gains.",
        "bad": "Pada 3 (Mithun Navamsha): watch impatience or over-exertion in communication, social skill & adaptability; stay grounded."
      },
      "4": {
        "navamsha": "Kark",
        "syllable": "Bhi",
        "purushartha": "Moksha",
        "good": "Pada 4 (Kark Navamsha, Moksha): strong intuition, emotional depth & inner transformation; brings clarity and progress under Ketu.",
        "moderate": "Pada 4 (Kark Navamsha): balanced results in intuition, emotional depth & inner transformation; steady effort yields gradual gains.",
        "bad": "Pada 4 (Kark Navamsha): watch impatience or over-exertion in intuition, emotional depth & inner transformation; stay grounded."
      }
    }
  },
  "Purva Ashadha": {
    "index": 20,
    "name": "Purva Ashadha",
    "lord": "Shukra",
    "gana": "Manushya",
    "deity": "Apah (Water)",
    "symbol": "Elephant Tusk / Fan",
    "good": "Purva Ashadha (Shukra ruled, Manushya Gana): favorable for initiative, skill mastery, and blessings of Apah (Water).",
    "moderate": "Purva Ashadha (Shukra ruled): mixed results; consistency and patience turn average phases productive.",
    "bad": "Purva Ashadha (Shukra ruled): avoid impulsiveness or ego clashes; balance Shukra traits with mindful discipline.",
    "padas": {
      "1": {
        "navamsha": "Simh",
        "syllable": "Bhu",
        "purushartha": "Dharma",
        "good": "Pada 1 (Simh Navamsha, Dharma): strong initiative, leadership & personal vitality; brings clarity and progress under Shukra.",
        "moderate": "Pada 1 (Simh Navamsha): balanced results in initiative, leadership & personal vitality; steady effort yields gradual gains.",
        "bad": "Pada 1 (Simh Navamsha): watch impatience or over-exertion in initiative, leadership & personal vitality; stay grounded."
      },
      "2": {
        "navamsha": "Kanya",
        "syllable": "Dha",
        "purushartha": "Artha",
        "good": "Pada 2 (Kanya Navamsha, Artha): strong wealth, practical stability & steady effort; brings clarity and progress under Shukra.",
        "moderate": "Pada 2 (Kanya Navamsha): balanced results in wealth, practical stability & steady effort; steady effort yields gradual gains.",
        "bad": "Pada 2 (Kanya Navamsha): watch impatience or over-exertion in wealth, practical stability & steady effort; stay grounded."
      },
      "3": {
        "navamsha": "Tula",
        "syllable": "Pha",
        "purushartha": "Kama",
        "good": "Pada 3 (Tula Navamsha, Kama): strong communication, social skill & adaptability; brings clarity and progress under Shukra.",
        "moderate": "Pada 3 (Tula Navamsha): balanced results in communication, social skill & adaptability; steady effort yields gradual gains.",
        "bad": "Pada 3 (Tula Navamsha): watch impatience or over-exertion in communication, social skill & adaptability; stay grounded."
      },
      "4": {
        "navamsha": "Vrishchik",
        "syllable": "Dha",
        "purushartha": "Moksha",
        "good": "Pada 4 (Vrishchik Navamsha, Moksha): strong intuition, emotional depth & inner transformation; brings clarity and progress under Shukra.",
        "moderate": "Pada 4 (Vrishchik Navamsha): balanced results in intuition, emotional depth & inner transformation; steady effort yields gradual gains.",
        "bad": "Pada 4 (Vrishchik Navamsha): watch impatience or over-exertion in intuition, emotional depth & inner transformation; stay grounded."
      }
    }
  },
  "Uttara Ashadha": {
    "index": 21,
    "name": "Uttara Ashadha",
    "lord": "Surya",
    "gana": "Manushya",
    "deity": "Vishvedevas",
    "symbol": "Elephant Tusk / Planks",
    "good": "Uttara Ashadha (Surya ruled, Manushya Gana): favorable for initiative, skill mastery, and blessings of Vishvedevas.",
    "moderate": "Uttara Ashadha (Surya ruled): mixed results; consistency and patience turn average phases productive.",
    "bad": "Uttara Ashadha (Surya ruled): avoid impulsiveness or ego clashes; balance Surya traits with mindful discipline.",
    "padas": {
      "1": {
        "navamsha": "Dhanu",
        "syllable": "Bhe",
        "purushartha": "Dharma",
        "good": "Pada 1 (Dhanu Navamsha, Dharma): strong initiative, leadership & personal vitality; brings clarity and progress under Surya.",
        "moderate": "Pada 1 (Dhanu Navamsha): balanced results in initiative, leadership & personal vitality; steady effort yields gradual gains.",
        "bad": "Pada 1 (Dhanu Navamsha): watch impatience or over-exertion in initiative, leadership & personal vitality; stay grounded."
      },
      "2": {
        "navamsha": "Makar",
        "syllable": "Bho",
        "purushartha": "Artha",
        "good": "Pada 2 (Makar Navamsha, Artha): strong wealth, practical stability & steady effort; brings clarity and progress under Surya.",
        "moderate": "Pada 2 (Makar Navamsha): balanced results in wealth, practical stability & steady effort; steady effort yields gradual gains.",
        "bad": "Pada 2 (Makar Navamsha): watch impatience or over-exertion in wealth, practical stability & steady effort; stay grounded."
      },
      "3": {
        "navamsha": "Kumbh",
        "syllable": "Ja",
        "purushartha": "Kama",
        "good": "Pada 3 (Kumbh Navamsha, Kama): strong communication, social skill & adaptability; brings clarity and progress under Surya.",
        "moderate": "Pada 3 (Kumbh Navamsha): balanced results in communication, social skill & adaptability; steady effort yields gradual gains.",
        "bad": "Pada 3 (Kumbh Navamsha): watch impatience or over-exertion in communication, social skill & adaptability; stay grounded."
      },
      "4": {
        "navamsha": "Meen",
        "syllable": "Ji",
        "purushartha": "Moksha",
        "good": "Pada 4 (Meen Navamsha, Moksha): strong intuition, emotional depth & inner transformation; brings clarity and progress under Surya.",
        "moderate": "Pada 4 (Meen Navamsha): balanced results in intuition, emotional depth & inner transformation; steady effort yields gradual gains.",
        "bad": "Pada 4 (Meen Navamsha): watch impatience or over-exertion in intuition, emotional depth & inner transformation; stay grounded."
      }
    }
  },
  "Shravana": {
    "index": 22,
    "name": "Shravana",
    "lord": "Chandra",
    "gana": "Deva",
    "deity": "Vishnu",
    "symbol": "Ear / Three Footprints",
    "good": "Shravana (Chandra ruled, Deva Gana): favorable for initiative, skill mastery, and blessings of Vishnu.",
    "moderate": "Shravana (Chandra ruled): mixed results; consistency and patience turn average phases productive.",
    "bad": "Shravana (Chandra ruled): avoid impulsiveness or ego clashes; balance Chandra traits with mindful discipline.",
    "padas": {
      "1": {
        "navamsha": "Mesh",
        "syllable": "Khi",
        "purushartha": "Dharma",
        "good": "Pada 1 (Mesh Navamsha, Dharma): strong initiative, leadership & personal vitality; brings clarity and progress under Chandra.",
        "moderate": "Pada 1 (Mesh Navamsha): balanced results in initiative, leadership & personal vitality; steady effort yields gradual gains.",
        "bad": "Pada 1 (Mesh Navamsha): watch impatience or over-exertion in initiative, leadership & personal vitality; stay grounded."
      },
      "2": {
        "navamsha": "Vrish",
        "syllable": "Khu",
        "purushartha": "Artha",
        "good": "Pada 2 (Vrish Navamsha, Artha): strong wealth, practical stability & steady effort; brings clarity and progress under Chandra.",
        "moderate": "Pada 2 (Vrish Navamsha): balanced results in wealth, practical stability & steady effort; steady effort yields gradual gains.",
        "bad": "Pada 2 (Vrish Navamsha): watch impatience or over-exertion in wealth, practical stability & steady effort; stay grounded."
      },
      "3": {
        "navamsha": "Mithun",
        "syllable": "Khe",
        "purushartha": "Kama",
        "good": "Pada 3 (Mithun Navamsha, Kama): strong communication, social skill & adaptability; brings clarity and progress under Chandra.",
        "moderate": "Pada 3 (Mithun Navamsha): balanced results in communication, social skill & adaptability; steady effort yields gradual gains.",
        "bad": "Pada 3 (Mithun Navamsha): watch impatience or over-exertion in communication, social skill & adaptability; stay grounded."
      },
      "4": {
        "navamsha": "Kark",
        "syllable": "Kho",
        "purushartha": "Moksha",
        "good": "Pada 4 (Kark Navamsha, Moksha): strong intuition, emotional depth & inner transformation; brings clarity and progress under Chandra.",
        "moderate": "Pada 4 (Kark Navamsha): balanced results in intuition, emotional depth & inner transformation; steady effort yields gradual gains.",
        "bad": "Pada 4 (Kark Navamsha): watch impatience or over-exertion in intuition, emotional depth & inner transformation; stay grounded."
      }
    }
  },
  "Dhanishta": {
    "index": 23,
    "name": "Dhanishta",
    "lord": "Mangal",
    "gana": "Rakshasa",
    "deity": "Ashta Vasus",
    "symbol": "Drum (Damru)",
    "good": "Dhanishta (Mangal ruled, Rakshasa Gana): favorable for initiative, skill mastery, and blessings of Ashta Vasus.",
    "moderate": "Dhanishta (Mangal ruled): mixed results; consistency and patience turn average phases productive.",
    "bad": "Dhanishta (Mangal ruled): avoid impulsiveness or ego clashes; balance Mangal traits with mindful discipline.",
    "padas": {
      "1": {
        "navamsha": "Simh",
        "syllable": "Ga",
        "purushartha": "Dharma",
        "good": "Pada 1 (Simh Navamsha, Dharma): strong initiative, leadership & personal vitality; brings clarity and progress under Mangal.",
        "moderate": "Pada 1 (Simh Navamsha): balanced results in initiative, leadership & personal vitality; steady effort yields gradual gains.",
        "bad": "Pada 1 (Simh Navamsha): watch impatience or over-exertion in initiative, leadership & personal vitality; stay grounded."
      },
      "2": {
        "navamsha": "Kanya",
        "syllable": "Gi",
        "purushartha": "Artha",
        "good": "Pada 2 (Kanya Navamsha, Artha): strong wealth, practical stability & steady effort; brings clarity and progress under Mangal.",
        "moderate": "Pada 2 (Kanya Navamsha): balanced results in wealth, practical stability & steady effort; steady effort yields gradual gains.",
        "bad": "Pada 2 (Kanya Navamsha): watch impatience or over-exertion in wealth, practical stability & steady effort; stay grounded."
      },
      "3": {
        "navamsha": "Tula",
        "syllable": "Gu",
        "purushartha": "Kama",
        "good": "Pada 3 (Tula Navamsha, Kama): strong communication, social skill & adaptability; brings clarity and progress under Mangal.",
        "moderate": "Pada 3 (Tula Navamsha): balanced results in communication, social skill & adaptability; steady effort yields gradual gains.",
        "bad": "Pada 3 (Tula Navamsha): watch impatience or over-exertion in communication, social skill & adaptability; stay grounded."
      },
      "4": {
        "navamsha": "Vrishchik",
        "syllable": "Ge",
        "purushartha": "Moksha",
        "good": "Pada 4 (Vrishchik Navamsha, Moksha): strong intuition, emotional depth & inner transformation; brings clarity and progress under Mangal.",
        "moderate": "Pada 4 (Vrishchik Navamsha): balanced results in intuition, emotional depth & inner transformation; steady effort yields gradual gains.",
        "bad": "Pada 4 (Vrishchik Navamsha): watch impatience or over-exertion in intuition, emotional depth & inner transformation; stay grounded."
      }
    }
  },
  "Shatabhisha": {
    "index": 24,
    "name": "Shatabhisha",
    "lord": "Rahu",
    "gana": "Rakshasa",
    "deity": "Varuna",
    "symbol": "Empty Circle / 100 Stars",
    "good": "Shatabhisha (Rahu ruled, Rakshasa Gana): favorable for initiative, skill mastery, and blessings of Varuna.",
    "moderate": "Shatabhisha (Rahu ruled): mixed results; consistency and patience turn average phases productive.",
    "bad": "Shatabhisha (Rahu ruled): avoid impulsiveness or ego clashes; balance Rahu traits with mindful discipline.",
    "padas": {
      "1": {
        "navamsha": "Dhanu",
        "syllable": "Go",
        "purushartha": "Dharma",
        "good": "Pada 1 (Dhanu Navamsha, Dharma): strong initiative, leadership & personal vitality; brings clarity and progress under Rahu.",
        "moderate": "Pada 1 (Dhanu Navamsha): balanced results in initiative, leadership & personal vitality; steady effort yields gradual gains.",
        "bad": "Pada 1 (Dhanu Navamsha): watch impatience or over-exertion in initiative, leadership & personal vitality; stay grounded."
      },
      "2": {
        "navamsha": "Makar",
        "syllable": "Sa",
        "purushartha": "Artha",
        "good": "Pada 2 (Makar Navamsha, Artha): strong wealth, practical stability & steady effort; brings clarity and progress under Rahu.",
        "moderate": "Pada 2 (Makar Navamsha): balanced results in wealth, practical stability & steady effort; steady effort yields gradual gains.",
        "bad": "Pada 2 (Makar Navamsha): watch impatience or over-exertion in wealth, practical stability & steady effort; stay grounded."
      },
      "3": {
        "navamsha": "Kumbh",
        "syllable": "Si",
        "purushartha": "Kama",
        "good": "Pada 3 (Kumbh Navamsha, Kama): strong communication, social skill & adaptability; brings clarity and progress under Rahu.",
        "moderate": "Pada 3 (Kumbh Navamsha): balanced results in communication, social skill & adaptability; steady effort yields gradual gains.",
        "bad": "Pada 3 (Kumbh Navamsha): watch impatience or over-exertion in communication, social skill & adaptability; stay grounded."
      },
      "4": {
        "navamsha": "Meen",
        "syllable": "Su",
        "purushartha": "Moksha",
        "good": "Pada 4 (Meen Navamsha, Moksha): strong intuition, emotional depth & inner transformation; brings clarity and progress under Rahu.",
        "moderate": "Pada 4 (Meen Navamsha): balanced results in intuition, emotional depth & inner transformation; steady effort yields gradual gains.",
        "bad": "Pada 4 (Meen Navamsha): watch impatience or over-exertion in intuition, emotional depth & inner transformation; stay grounded."
      }
    }
  },
  "Purva Bhadrapada": {
    "index": 25,
    "name": "Purva Bhadrapada",
    "lord": "Guru",
    "gana": "Manushya",
    "deity": "Aja Ekapada",
    "symbol": "Sword / Front of Cot",
    "good": "Purva Bhadrapada (Guru ruled, Manushya Gana): favorable for initiative, skill mastery, and blessings of Aja Ekapada.",
    "moderate": "Purva Bhadrapada (Guru ruled): mixed results; consistency and patience turn average phases productive.",
    "bad": "Purva Bhadrapada (Guru ruled): avoid impulsiveness or ego clashes; balance Guru traits with mindful discipline.",
    "padas": {
      "1": {
        "navamsha": "Mesh",
        "syllable": "Se",
        "purushartha": "Dharma",
        "good": "Pada 1 (Mesh Navamsha, Dharma): strong initiative, leadership & personal vitality; brings clarity and progress under Guru.",
        "moderate": "Pada 1 (Mesh Navamsha): balanced results in initiative, leadership & personal vitality; steady effort yields gradual gains.",
        "bad": "Pada 1 (Mesh Navamsha): watch impatience or over-exertion in initiative, leadership & personal vitality; stay grounded."
      },
      "2": {
        "navamsha": "Vrish",
        "syllable": "So",
        "purushartha": "Artha",
        "good": "Pada 2 (Vrish Navamsha, Artha): strong wealth, practical stability & steady effort; brings clarity and progress under Guru.",
        "moderate": "Pada 2 (Vrish Navamsha): balanced results in wealth, practical stability & steady effort; steady effort yields gradual gains.",
        "bad": "Pada 2 (Vrish Navamsha): watch impatience or over-exertion in wealth, practical stability & steady effort; stay grounded."
      },
      "3": {
        "navamsha": "Mithun",
        "syllable": "Da",
        "purushartha": "Kama",
        "good": "Pada 3 (Mithun Navamsha, Kama): strong communication, social skill & adaptability; brings clarity and progress under Guru.",
        "moderate": "Pada 3 (Mithun Navamsha): balanced results in communication, social skill & adaptability; steady effort yields gradual gains.",
        "bad": "Pada 3 (Mithun Navamsha): watch impatience or over-exertion in communication, social skill & adaptability; stay grounded."
      },
      "4": {
        "navamsha": "Kark",
        "syllable": "Di",
        "purushartha": "Moksha",
        "good": "Pada 4 (Kark Navamsha, Moksha): strong intuition, emotional depth & inner transformation; brings clarity and progress under Guru.",
        "moderate": "Pada 4 (Kark Navamsha): balanced results in intuition, emotional depth & inner transformation; steady effort yields gradual gains.",
        "bad": "Pada 4 (Kark Navamsha): watch impatience or over-exertion in intuition, emotional depth & inner transformation; stay grounded."
      }
    }
  },
  "Uttara Bhadrapada": {
    "index": 26,
    "name": "Uttara Bhadrapada",
    "lord": "Shani",
    "gana": "Manushya",
    "deity": "Ahir Budhnya",
    "symbol": "Twins / Back of Cot",
    "good": "Uttara Bhadrapada (Shani ruled, Manushya Gana): favorable for initiative, skill mastery, and blessings of Ahir Budhnya.",
    "moderate": "Uttara Bhadrapada (Shani ruled): mixed results; consistency and patience turn average phases productive.",
    "bad": "Uttara Bhadrapada (Shani ruled): avoid impulsiveness or ego clashes; balance Shani traits with mindful discipline.",
    "padas": {
      "1": {
        "navamsha": "Simh",
        "syllable": "Du",
        "purushartha": "Dharma",
        "good": "Pada 1 (Simh Navamsha, Dharma): strong initiative, leadership & personal vitality; brings clarity and progress under Shani.",
        "moderate": "Pada 1 (Simh Navamsha): balanced results in initiative, leadership & personal vitality; steady effort yields gradual gains.",
        "bad": "Pada 1 (Simh Navamsha): watch impatience or over-exertion in initiative, leadership & personal vitality; stay grounded."
      },
      "2": {
        "navamsha": "Kanya",
        "syllable": "Tha",
        "purushartha": "Artha",
        "good": "Pada 2 (Kanya Navamsha, Artha): strong wealth, practical stability & steady effort; brings clarity and progress under Shani.",
        "moderate": "Pada 2 (Kanya Navamsha): balanced results in wealth, practical stability & steady effort; steady effort yields gradual gains.",
        "bad": "Pada 2 (Kanya Navamsha): watch impatience or over-exertion in wealth, practical stability & steady effort; stay grounded."
      },
      "3": {
        "navamsha": "Tula",
        "syllable": "Jha",
        "purushartha": "Kama",
        "good": "Pada 3 (Tula Navamsha, Kama): strong communication, social skill & adaptability; brings clarity and progress under Shani.",
        "moderate": "Pada 3 (Tula Navamsha): balanced results in communication, social skill & adaptability; steady effort yields gradual gains.",
        "bad": "Pada 3 (Tula Navamsha): watch impatience or over-exertion in communication, social skill & adaptability; stay grounded."
      },
      "4": {
        "navamsha": "Vrishchik",
        "syllable": "Da",
        "purushartha": "Moksha",
        "good": "Pada 4 (Vrishchik Navamsha, Moksha): strong intuition, emotional depth & inner transformation; brings clarity and progress under Shani.",
        "moderate": "Pada 4 (Vrishchik Navamsha): balanced results in intuition, emotional depth & inner transformation; steady effort yields gradual gains.",
        "bad": "Pada 4 (Vrishchik Navamsha): watch impatience or over-exertion in intuition, emotional depth & inner transformation; stay grounded."
      }
    }
  },
  "Revati": {
    "index": 27,
    "name": "Revati",
    "lord": "Budha",
    "gana": "Deva",
    "deity": "Pushan",
    "symbol": "Fish / Drum",
    "good": "Revati (Budha ruled, Deva Gana): favorable for initiative, skill mastery, and blessings of Pushan.",
    "moderate": "Revati (Budha ruled): mixed results; consistency and patience turn average phases productive.",
    "bad": "Revati (Budha ruled): avoid impulsiveness or ego clashes; balance Budha traits with mindful discipline.",
    "padas": {
      "1": {
        "navamsha": "Dhanu",
        "syllable": "De",
        "purushartha": "Dharma",
        "good": "Pada 1 (Dhanu Navamsha, Dharma): strong initiative, leadership & personal vitality; brings clarity and progress under Budha.",
        "moderate": "Pada 1 (Dhanu Navamsha): balanced results in initiative, leadership & personal vitality; steady effort yields gradual gains.",
        "bad": "Pada 1 (Dhanu Navamsha): watch impatience or over-exertion in initiative, leadership & personal vitality; stay grounded."
      },
      "2": {
        "navamsha": "Makar",
        "syllable": "Do",
        "purushartha": "Artha",
        "good": "Pada 2 (Makar Navamsha, Artha): strong wealth, practical stability & steady effort; brings clarity and progress under Budha.",
        "moderate": "Pada 2 (Makar Navamsha): balanced results in wealth, practical stability & steady effort; steady effort yields gradual gains.",
        "bad": "Pada 2 (Makar Navamsha): watch impatience or over-exertion in wealth, practical stability & steady effort; stay grounded."
      },
      "3": {
        "navamsha": "Kumbh",
        "syllable": "Cha",
        "purushartha": "Kama",
        "good": "Pada 3 (Kumbh Navamsha, Kama): strong communication, social skill & adaptability; brings clarity and progress under Budha.",
        "moderate": "Pada 3 (Kumbh Navamsha): balanced results in communication, social skill & adaptability; steady effort yields gradual gains.",
        "bad": "Pada 3 (Kumbh Navamsha): watch impatience or over-exertion in communication, social skill & adaptability; stay grounded."
      },
      "4": {
        "navamsha": "Meen",
        "syllable": "Chi",
        "purushartha": "Moksha",
        "good": "Pada 4 (Meen Navamsha, Moksha): strong intuition, emotional depth & inner transformation; brings clarity and progress under Budha.",
        "moderate": "Pada 4 (Meen Navamsha): balanced results in intuition, emotional depth & inner transformation; steady effort yields gradual gains.",
        "bad": "Pada 4 (Meen Navamsha): watch impatience or over-exertion in intuition, emotional depth & inner transformation; stay grounded."
      }
    }
  }
};

module.exports = {
  NAKSHATRA_DETAILS,
};
