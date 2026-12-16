// =====================================================================
//  constants.js — All astrology, geocoding, and KP constants
// =====================================================================
const swe = require('sweph');
const C = swe.constants;

const PORT = process.env.PORT || 3000;

// Moshier: works without separate ephemeris files (~1 arc-second accuracy)
// Download ephemeris files if you want to use SEFLG_SWIEPH
const FLAGS = C.SEFLG_MOSEPH | C.SEFLG_SIDEREAL | C.SEFLG_SPEED;

const YEAR_MS = 365.25 * 24 * 3600 * 1000;

// ---------------------------------------------------------------- Astrology Constants
const RASHI_NAMES = ["Mesh", "Vrish", "Mithun", "Kark", "Simh", "Kanya",
                     "Tula", "Vrishchik", "Dhanu", "Makar", "Kumbh", "Meen"];

const RASHI_LORD = ["Mangal", "Shukra", "Budha", "Chandra", "Surya", "Budha",
                    "Shukra", "Mangal", "Guru", "Shani", "Shani", "Guru"];

const EXALT = { Surya: 0, Chandra: 1, Mangal: 9, Budha: 5, Guru: 3, Shukra: 11, Shani: 6 };

const PLANETS = [
  ["Surya", C.SE_SUN], ["Chandra", C.SE_MOON], ["Mangal", C.SE_MARS],
  ["Budha", C.SE_MERCURY], ["Guru", C.SE_JUPITER], ["Shukra", C.SE_VENUS],
  ["Shani", C.SE_SATURN], ["Rahu", C.SE_MEAN_NODE], // Use C.SE_TRUE_NODE for True Node
];

const NAKSHATRAS = ["Ashwini", "Bharani", "Krittika", "Rohini", "Mrigashira", "Ardra",
  "Punarvasu", "Pushya", "Ashlesha", "Magha", "Purva Phalguni", "Uttara Phalguni",
  "Hasta", "Chitra", "Swati", "Vishakha", "Anuradha", "Jyeshtha", "Mula",
  "Purva Ashadha", "Uttara Ashadha", "Shravana", "Dhanishta", "Shatabhisha",
  "Purva Bhadrapada", "Uttara Bhadrapada", "Revati"];

// Vimshottari Dasha sequence and duration in years
const DASHA = [["Ketu", 7], ["Shukra", 20], ["Surya", 6], ["Chandra", 10], ["Mangal", 7],
               ["Rahu", 18], ["Guru", 16], ["Shani", 19], ["Budha", 17]];

// Auspicious transit houses from Moon (classical Gochar rules)
const GOCHAR_GOOD = {
  Surya: [3, 6, 10, 11], Chandra: [1, 3, 6, 7, 10, 11], Mangal: [3, 6, 11],
  Budha: [2, 4, 6, 8, 10, 11], Guru: [2, 5, 7, 9, 11],
  Shukra: [1, 2, 3, 4, 5, 8, 9, 11, 12], Shani: [3, 6, 11],
  Rahu: [3, 6, 11], Ketu: [3, 6, 11],
};

const PLANET_NATURE = {
  Surya: "Confidence, dignity & authority",
  Chandra: "Mind, emotions & mental peace",
  Mangal: "Energy, courage & conflict",
  Budha: "Intellect, communication & business",
  Guru: "Wisdom, fortune & growth",
  Shukra: "Relationships, happiness & comfort",
  Shani: "Hard work, responsibility & delay",
  Rahu: "Ambition, sudden change & confusion",
  Ketu: "Detachment, isolation & spirituality",
};

const HOUSE_THEME = [
  "", "Personality & Health", "Wealth & Family", "Initiative, Courage & Siblings",
  "Home, Mother & Peace of Mind", "Education, Children & Creativity", "Competition, Job & Debt",
  "Marriage & Partnership", "Sudden Change & Secrets", "Fortune, Elders & Long Travel",
  "Career & Social Status", "Income & Fulfillment of Desires", "Expenses, Foreign & Rest",
];

const SPOUSE_BY_SIGN = [
  "Energetic, courageous & outspoken; slightly short-tempered",
  "Calm, steady, comfort-loving & aesthetic",
  "Intelligent, articulate & lively",
  "Caring, emotional & family-oriented",
  "Dignified, generous & natural leader",
  "Analytical, organized, service-minded & practical",
  "Balanced, refined, social & artistic",
  "Deep, intense, reserved yet fiercely loyal",
  "Open-minded, optimistic, loves knowledge & travel",
  "Serious, responsible, hardworking & realistic",
  "Independent, friendly & unconventional thinker",
  "Gentle, imaginative, compassionate & spiritually inclined",
];

// ---------------------------------------------------------------- /api/ask Topics
const TOPICS = {
  marriage: {
    kw: ["marriage", "marry", "married", "wedding", "love marriage", "relationship", "divorce", "matrimony"],
    houses: [2, 7, 11], target: [7], mode: "good", min: 18, max: 50,
    karakas: (g) => g === "male" ? ["Shukra"] : g === "female" ? ["Guru"] : ["Shukra", "Guru"],
    label: "Marriage Timing",
    pastLabel: "Marriage Timing (In Past)",
    good: "Strong 2nd, 7th, and 11th house links with supportive Venus/Jupiter bring timely marriage, mutual understanding, and lasting harmony.",
    moderate: "Mixed 7th-house influences indicate marriage after thoughtful matching and patience; clear communication prevents minor misunderstandings.",
    bad: "Afflictions from 6th, 8th, or 12th houses, Saturn, or Rahu may cause delays or relationship strain; careful compatibility and patience are advised.",
    stress: { houses: [6, 8, 12], target: [7], mode: "bad", min: 18, max: 85, label: "Possible period of strain or differences in married life" },
  },
  spouse: {
    kw: ["spouse", "wife", "husband", "partner", "life partner", "soulmate", "bride", "groom"],
    houses: [7, 2, 11], target: [7], mode: "good", min: 18, max: 60,
    karakas: (g) => g === "male" ? ["Shukra"] : g === "female" ? ["Guru"] : ["Shukra", "Guru"],
    label: "Life Partner & Spouse Nature",
    good: "A well-placed 7th lord, Venus, and Jupiter indicate a caring, supportive, and loyal life partner who brings stability and prosperity.",
    moderate: "Balanced 7th-house influences point to a practical partner with occasional differences in temperament that settle through mutual respect.",
    bad: "Heavy malefic influence on the 7th house or Venus/Jupiter can bring ego clashes or communication gaps; empathy and patience strengthen the bond.",
  },
  children: {
    kw: ["child", "children", "baby", "kids", "kid", "son", "daughter", "progeny", "pregnancy", "conceive", "fertility", "offspring"],
    houses: [5, 9, 2], target: [5], mode: "good", min: 20, max: 45,
    karakas: () => ["Guru"],
    label: "Favorable Time for Children",
    pastLabel: "Favorable Time for Children (In Past)",
    good: "Supportive 5th and 9th houses with strong Jupiter bless progeny happiness, healthy growth, and pride through children's achievements.",
    moderate: "Moderate 5th-house strength indicates normal family progress; patience and timely medical guidance support smooth planning.",
    bad: "Malefic impact on the 5th house or Jupiter may delay childbirth or create worry regarding children's health or studies.",
  },
  career: {
    kw: ["job", "career", "government", "private", "business", "work", "profession", "occupation", "promotion", "salary", "income", "money", "wealth", "finance", "financial", "rich", "startup", "employment"],
    houses: [10, 6, 11], target: [10, 11], mode: "good", min: 18, max: 65,
    karakas: () => ["Shani", "Surya"],
    label: "Career Growth / Transition Period",
    pastLabel: "Career Growth / Transition Period (In Past)",
    good: "Strong 10th, 11th, and 6th houses with Saturn/Sun/Mercury support bring steady promotions, authority, and rewarding professional growth.",
    moderate: "Balanced career yogas indicate steady progress through consistent skill upgrades; avoid hasty job switches during mixed dashas.",
    bad: "8th/12th house pressure on the 10th lord can bring workplace friction, delays in recognition, or sudden role changes requiring adaptability.",
  },
  health: {
    kw: ["health", "recover", "recovery", "illness", "sick", "disease", "fitness", "medical", "hospital", "surgery", "mental", "stress", "pain"],
    houses: [6, 8, 12], target: [1], mode: "bad", min: 0,
    karakas: () => ["Surya", "Chandra"],
    label: "Period of Health Stress",
    pastLabel: "Difficult / Stressful Periods (Health & Mind)",
    good: "Strong Lagna (1st house), Sun, and Moon provide good vitality, strong immunity, and quick recovery from minor ailments.",
    moderate: "Generally manageable health; maintaining regular sleep, balanced diet, and stress control keeps seasonal fatigue away.",
    bad: "Active 6th, 8th, or 12th house periods may trigger fatigue, stress, or recurring health issues; prioritize preventive checkups and medical care.",
    relief: { houses: [1, 5, 9, 11], target: [1], mode: "good", min: 0, karakas: () => [], label: "Favorable Time for Relief & Recovery" },
  },
  father: {
    kw: ["father", "dad", "papa", "paternal"],
    houses: [2, 4, 8], target: [9], mode: "bad", min: 0,
    karakas: () => ["Surya"],
    label: "Period of Stress Concerning Father / Father's Health",
    pastLabel: "Period of Stress Concerning Father / Father's Health (In Past)",
    good: "Strong 9th house and Sun signify supportive guidance from father, good paternal health, and blessings from elders.",
    moderate: "Balanced 9th-house influences show steady paternal ties with occasional generational differences in viewpoints.",
    bad: "Stress on the 9th house or Sun indicates periods requiring extra care for father's health and respectful patience in communication.",
  },
  mother: {
    kw: ["mother", "mom", "mummy", "mama", "maternal"], // Single-word "Ma" in Bengali is matched via regex in detectTopics
    houses: [9, 11, 3], target: [4], mode: "bad", min: 0,
    karakas: () => ["Chandra"],
    label: "Period of Stress Concerning Mother / Mother's Health",
    pastLabel: "Period of Stress Concerning Mother / Mother's Health (In Past)",
    good: "Well-placed 4th house and Moon bring maternal warmth, emotional security, and peaceful domestic surroundings.",
    moderate: "Mixed 4th-house influences indicate normal domestic life; regular care and attention keep mother's health and peace steady.",
    bad: "Affliction to the 4th house or Moon may bring emotional restlessness or periods needing extra attention to mother's health.",
  },
  friends: {
    kw: ["friend", "friends", "friendship", "social", "companion"],
    houses: [11, 7], target: [11], mode: "good", min: 5,
    karakas: () => ["Budha"],
    label: "Time of New Friendships & Social Support",
    good: "Benefic influence on the 11th house and Mercury brings loyal friends, helpful networks, and collaborative opportunities.",
    moderate: "Normal social circle; keep expectations realistic and financial dealings transparent to preserve goodwill.",
    bad: "6th/8th/12th connection to the 11th house warns of misunderstandings or unreliable acquaintances; choose confidants carefully.",
    stress: { houses: [6, 8, 12], target: [11], mode: "bad", min: 5, label: "Possible Misunderstandings or Distance with Friends" },
  },
  siblings: {
    kw: ["sibling", "siblings", "brother", "sister"],
    houses: [3, 11], target: [3], mode: "good", min: 0,
    karakas: () => ["Mangal"],
    label: "Good Harmony & Support with Siblings",
    good: "Strong 3rd house and Mars foster warm bonding, mutual courage, and practical support among brothers and sisters.",
    moderate: "Cordial sibling ties overall; clear communication prevents minor disagreements over shared responsibilities.",
    bad: "Stress on the 3rd house or Mars may cause distance or friction with siblings; keep property and financial matters clearly documented.",
    stress: { houses: [6, 8, 12], target: [3], mode: "bad", min: 0, label: "Possible Differences or Stress Involving Siblings" },
  },
  relatives: {
    kw: ["relative", "relatives", "uncle", "aunt", "family", "cousin", "in-laws", "home", "house", "property", "land", "vehicle"],
    houses: [3, 4, 11], target: [4], mode: "good", min: 0,
    karakas: () => ["Chandra", "Budha"],
    label: "Increased Support & Bonding with Relatives",
    good: "Harmonious 3rd, 4th, and 11th houses bring cooperation, family warmth, and timely support from extended relatives.",
    moderate: "Balanced family interactions; polite boundaries and avoiding gossip keep extended family relations smooth.",
    bad: "Malefic transit or dasha over the 4th house may spark family disputes or property friction; stay calm and neutral.",
    stress: { houses: [6, 8, 12], target: [4], mode: "bad", min: 0, label: "Possible Friction or Issues with Relatives" },
  },
  education: {
    kw: ["education", "study", "studies", "exam", "degree", "college", "school", "subject", "stream", "course", "science", "commerce", "arts", "engineering", "medical"],
    houses: [4, 5, 9, 2], target: [4, 5, 9], mode: "good", min: 5, max: 35,
    karakas: () => ["Budha", "Guru"],
    label: "Education & Study Stream",
    pastLabel: "Education & Academic Milestones (In Past)",
    good: "Strong 4th, 5th, and 9th houses with Mercury and Jupiter grant sharp intellect, exam success, and higher academic honors.",
    moderate: "Steady academic progress through disciplined study habits; structured revision and mentor guidance yield good results.",
    bad: "Distractions or 6th/8th/12th interference on the 4th/5th house may cause study breaks or exam anxiety; maintain a fixed routine.",
  },
  foreign: {
    kw: ["abroad", "foreign", "visa", "overseas", "immigration", "settle", "passport", "travel"],
    houses: [12, 9, 3], target: [12, 9], mode: "good", min: 16, max: 60,
    karakas: () => ["Rahu"],
    label: "Opportunities for Foreign Travel or Work Abroad",
    pastLabel: "Opportunities for Foreign Travel or Work Abroad (In Past)",
    good: "Active 12th, 9th, and 3rd houses with Rahu or Moon support smooth visa approvals, overseas travel, and international career growth.",
    moderate: "Partial foreign yogas indicate short-term overseas travel or remote international work after thorough paperwork.",
    bad: "Strong 2nd/4th house ties or 8th-house delays may slow visa processes or create homesickness; double-check official documentation.",
  },
};

// Topics displayed in the past-events summary list
const PAST_EVENT_TOPICS = ["marriage", "children", "career", "foreign", "health", "father", "mother"];

const DEATH_KW = ["death", "die", "lifespan"];

// ---------------------------------------------------------------- Remedies
const PLANET_REMEDY = {
  Surya:   { mantra: "Om Ghrini Suryaya Namah", daan: "Donate a little jaggery or wheat on Sundays", habit: "Offer water to the morning Sun; care for father and elders" },
  Chandra: { mantra: "Om Somaya Namah", daan: "Donate milk or rice on Mondays", habit: "Care for mother, ensure adequate sleep and meditation" },
  Mangal:  { mantra: "Om Angarakaya Namah", daan: "Donate red lentils (masoor dal) on Tuesdays", habit: "Regular exercise, anger control, recite Hanuman Chalisa" },
  Budha:   { mantra: "Om Budhaya Namah", daan: "Donate green gram (moong dal) on Wednesdays", habit: "Reading and writing, speaking truthfully" },
  Guru:    { mantra: "Om Gurave Namah", daan: "Donate chickpea lentils or yellow items on Thursdays", habit: "Respect teachers and elders, share knowledge" },
  Shukra:  { mantra: "Om Shukraya Namah", daan: "Donate white sweets or rice on Fridays", habit: "Respect women, practice honesty and cleanliness in relationships" },
  Shani:   { mantra: "Om Sham Shanaischaraya Namah", daan: "Donate sesame seeds or black lentils on Saturdays", habit: "Help workers and the elderly, practice punctuality and discipline" },
  Rahu:    { mantra: "Om Ram Rahave Namah", daan: "Donate a blanket or coconut on Saturdays", habit: "Avoid falsehood, intoxication, and shortcuts; meditate regularly" },
  Ketu:    { mantra: "Om Kem Ketave Namah", daan: "Feed stray dogs", habit: "Pray to Lord Ganesha, spend a little quiet time alone daily" },
};

const TOPIC_PRACTICAL = {
  spouse: ["Prioritize shared core values, emotional maturity, and honest communication over superficial traits", "Discuss financial habits, family responsibilities, and career plans openly before commitment", "Maintain mutual respect and personal space in daily married life"],
  marriage: ["Expand introductions through family and trusted friends or relatives", "Clarify your own expectations along with financial and emotional readiness", "Have open conversations about values, family, and career before marriage", "Make decisions based on character and behavior, not charts alone"],
  children: ["Both partners should maintain regular health checkups and a healthy lifestyle", "If delayed, consult a gynecologist or fertility specialist rather than relying solely on astrology", "Reduce mental stress and maintain regular sleep and exercise"],
  career: ["Upgrade skills and keep your resume or portfolio up to date", "Prepare steadily for government exams while keeping private-sector or business options open", "Submit a set number of applications and network every week", "If starting a business, test it on a small scale with limited risk first"],
  health: ["Get regular health checkups and follow medical advice", "Maintain regular sleep, diet, and exercise habits", "Talk to a counselor or someone you trust during mental stress", "Never stop medical treatment to rely only on remedies"],
  father: ["Ensure father gets regular checkups and takes prescribed medications", "Spend quality time together and offer emotional companionship", "Keep health insurance and emergency contacts ready"],
  mother: ["Ensure mother gets regular checkups and takes prescribed medications", "Spend quality time together and offer emotional companionship", "Keep health insurance and emergency contacts ready"],
  friends: ["Stay in regular touch and express gratitude", "Keep financial transactions with friends clear and documented", "When misunderstandings arise, talk directly and calmly"],
  siblings: ["Keep property or financial matters clear and documented in advance", "In disputes, involve a neutral elder as mediator", "Check in regularly and share small gifts or time together"],
  relatives: ["Avoid unnecessary arguments and family gossip", "Set clear boundaries: help when possible, but think carefully before lending or co-signing", "Attending family gatherings helps keep relationships cordial"],
  education: ["Choose subjects aligned with both your natural interest and planetary strengths", "Follow a consistent daily study schedule with regular mock tests or practice", "Seek guidance from experienced teachers or mentors before finalizing a specialization"],
  foreign: ["Keep your passport and required documents ready in advance", "Focus on language tests (such as IELTS), skills, and certifications", "Verify visa rules on official government or embassy websites", "Be cautious of agents promising guarantees or demanding large upfront fees"],
};

const REMEDY_NOTE = "These are general practices based on traditional beliefs and are not scientifically proven. Avoid spending large sums on expensive gemstones or special rituals. Practical steps make the real difference. Never borrow money or donate beyond your means.";


// ---------------------------------------------------------------- Aspects, Friendship & Classification
// Planetary aspects (counted with the planet's own house as 1)
const ASPECTS = {
  Surya: [7], Chandra: [7], Mangal: [4, 7, 8], Budha: [7], Guru: [5, 7, 9],
  Shukra: [7], Shani: [3, 7, 10], Rahu: [5, 7, 9], Ketu: [5, 7, 9],
};

// Natural friends and enemies
const FRIENDS = {
  Surya:   { f: ["Chandra", "Mangal", "Guru"], e: ["Shukra", "Shani"] },
  Chandra: { f: ["Surya", "Budha"], e: [] },
  Mangal:  { f: ["Surya", "Chandra", "Guru"], e: ["Budha"] },
  Budha:   { f: ["Surya", "Shukra"], e: ["Chandra"] },
  Guru:    { f: ["Surya", "Chandra", "Mangal"], e: ["Budha", "Shukra"] },
  Shukra:  { f: ["Budha", "Shani"], e: ["Surya", "Chandra"] },
  Shani:   { f: ["Budha", "Shukra"], e: ["Surya", "Chandra", "Mangal"] },
  Rahu:    { f: ["Shukra", "Shani", "Budha"], e: ["Surya", "Chandra", "Mangal"] },
  Ketu:    { f: ["Mangal", "Shukra", "Shani"], e: ["Surya", "Chandra"] },
};

const NAT_BENEFIC = ["Guru", "Shukra", "Budha", "Chandra"];
const NAT_MALEFIC = ["Surya", "Mangal", "Shani", "Rahu", "Ketu"];
const DUSTHANA = [6, 8, 12];

// Planets within these degrees of the Sun are combust
const COMBUST_DEG = { Chandra: 12, Mangal: 17, Budha: 14, Guru: 11, Shukra: 10, Shani: 15 };

// ---------------------------------------------------------------- Auspicious & Challenging Results of the 12 Houses
const HOUSE_RESULTS = [null,
  { good: ["Healthy body and vitality", "Confidence and an attractive personality", "Ability to forge one's own path"],
    moderate: ["Steady energy with occasional tiredness; routine self-care keeps vitality balanced"],
    bad:  ["Physical weakness or frequent fatigue", "Lack of confidence or excessive ego", "Uncertainty about life direction"],
    note: "1st House (Tanu Bhava) governs self, physique, temperament, and overall life direction; the Lagna lord's strength shapes how all chart yogas manifest." },
  { good: ["Steady savings and income", "Pleasant speech and family happiness", "Family support and heritage"],
    moderate: ["Balanced income and expenses; mindful budgeting keeps family harmony steady"],
    bad:  ["Difficulty retaining money", "Harsh words straining relationships", "Family disagreements"],
    note: "2nd House (Dhana Bhava) represents accumulated wealth, family lineage, speech, and food habits; the 2nd lord and Jupiter anchor financial stability." },
  { good: ["Courage and initiative", "Support from siblings", "Success in writing, communication, and skills"],
    moderate: ["Moderate drive; consistent communication and small steps bring steady progress"],
    bad:  ["Low drive or hesitation", "Distance from siblings", "Misunderstandings in communication"],
    note: "3rd House (Sahaja Bhava) governs courage, willpower, younger siblings, short journeys, and communication skills; Mars and the 3rd lord drive initiative." },
  { good: ["Prospects of home, land, or vehicles", "Mother's affection and peace of mind", "Steady education"],
    moderate: ["Average domestic comfort; patience with property and family matters maintains peace"],
    bad:  ["Mental restlessness", "Issues with relocation or property", "Stress involving mother's health or relationship"],
    note: "4th House (Sukha Bhava) signifies mother, home, landed property, vehicles, emotional peace, and foundational education; the Moon and 4th lord reflect inner contentment." },
  { good: ["Sharp intellect and academic success", "Happiness through children", "Success in romance and creativity"],
    moderate: ["Steady learning and creativity; avoiding speculative risks keeps results balanced"],
    bad:  ["Lack of focus in studies", "Delays or worries regarding children", "Disappointment in romance or speculative risk"],
    note: "5th House (Putra Bhava) represents intellect, creativity, children, romance, and past-life merit (Purva Punya); Jupiter and the 5th lord guide wisdom." },
  { good: ["Victory in competition", "Overcoming debts and rivals", "Stability in job or service"],
    moderate: ["Manageable work pressure; disciplined routines help overcome routine competition"],
    bad:  ["Pressure from debts or legal disputes", "Rivalry or competition at work", "Tendency toward health issues"],
    note: "6th House (Ari Bhava) governs service, daily routine, competition, debts, and acute health issues; Mars and Saturn help conquer obstacles through discipline." },
  { good: ["Supportive life partner", "Successful partnerships and business", "Good reputation in social ties"],
    moderate: ["Balanced partnerships; open dialogue prevents minor misunderstandings"],
    bad:  ["Delay in marriage or understanding gaps", "Conflict or betrayal in partnerships", "Over-dependence in relationships"],
    note: "7th House (Kalatra Bhava) signifies marriage, spouse, business partnerships, and public dealings; Venus, Jupiter, and the 7th lord shape relationship harmony." },
  { good: ["Inheritance or sudden financial gains", "Skill in research and hidden subjects", "Resilience to bounce back from crises"],
    moderate: ["Gradual transformation; careful financial planning avoids unexpected surprises"],
    bad:  ["Sudden obstacles or changes", "Hidden losses or breach of trust", "Mental stress and worry"],
    note: "8th House (Randhra Bhava) governs longevity, sudden transformations, inheritance, research, and occult depth; Saturn and the 8th lord grant resilience through change." },
  { good: ["Support of fortune", "Blessings of elders and father", "Higher education and long-distance travel"],
    moderate: ["Luck supports steady effort; guidance from mentors brings gradual growth"],
    bad:  ["Less luck, requiring heavier effort", "Differences with elders or father", "Doubt regarding beliefs"],
    note: "9th House (Bhagya Bhava) represents fortune, father, mentors, higher learning, long journeys, and dharma; the Sun and Jupiter strengthen righteous luck." },
  { good: ["Career success and promotion", "Social respect and status", "Stable career trajectory"],
    moderate: ["Steady career progress; persistence and skill upgrades bring recognition over time"],
    bad:  ["Obstacles at work or frequent job changes", "Friction with superiors", "Delayed recognition"],
    note: "10th House (Karma Bhava) governs profession, public status, authority, and achievements; Sun, Saturn, Mercury, and the 10th lord drive career rise." },
  { good: ["Multiple sources of income", "Fulfillment of desires and gains", "Helpful friends and network"],
    moderate: ["Moderate gains; realistic goals and reliable networks yield steady returns"],
    bad:  ["Uncertainty in income", "Letdowns from friends", "Delays in reaching goals"],
    note: "11th House (Labha Bhava) signifies gains, multiple income streams, elder siblings, social networks, and fulfillment of desires; the 11th lord and Jupiter multiply rewards." },
  { good: ["Foreign connections or living afar", "Peaceful sleep and spiritual growth", "Charitable or noble expenses"],
    moderate: ["Controlled expenses and quiet reflection; balance rest with practical duties"],
    bad:  ["Unnecessary expenses", "Disturbed sleep or mental unease", "Isolation or wasteful spending"],
    note: "12th House (Vyaya Bhava) governs expenses, foreign residence, sleep, solitude, charity, and spiritual liberation; the 12th lord and Ketu balance loss with inner growth." },
];

const PLANET_PREDICTIONS = {
  Surya: {
    good: "Strong leadership, authority, government or senior support, and high vitality.",
    moderate: "Steady confidence and recognition; avoid ego clashes to keep progress smooth.",
    bad: "Low vitality, friction with superiors or father, and delayed recognition.",
  },
  Chandra: {
    good: "Emotional peace, strong intuition, public goodwill, and supportive mother/home.",
    moderate: "Fluctuating moods but adaptable mind; meditation and rest keep balance.",
    bad: "Mental restlessness, anxiety, sleep disturbance, or emotional sensitivity.",
  },
  Mangal: {
    good: "High courage, decisive action, property gains, and victory over rivals.",
    moderate: "Active energy that works best when channeled into disciplined tasks.",
    bad: "Impulsiveness, anger, conflicts, or minor injuries/blood-pressure strain.",
  },
  Budha: {
    good: "Sharp intellect, persuasive speech, business acumen, and academic success.",
    moderate: "Practical thinking and steady communication; double-check key documents.",
    bad: "Nervous overthinking, miscommunication, or indecisiveness in trade.",
  },
  Guru: {
    good: "Wisdom, fortune, wealth expansion, supportive mentors, and family blessings.",
    moderate: "Gradual growth through learning and ethical conduct; avoid over-optimism.",
    bad: "Delayed luck, financial over-extension, or differences with elders/teachers.",
  },
  Shukra: {
    good: "Harmonious relationships, comfort, artistic success, and material prosperity.",
    moderate: "Pleasant social life with balanced spending; nurture mutual appreciation.",
    bad: "Relationship friction, over-indulgence, or dissatisfaction in comforts.",
  },
  Shani: {
    good: "Enduring success, discipline, authority, property stability, and karmic rewards.",
    moderate: "Slow but steady progress; patience and hard work eventually pay off.",
    bad: "Delays, heavy workload, fatigue, or isolation requiring perseverance.",
  },
  Rahu: {
    good: "Sudden breakthroughs, foreign opportunities, innovation, and unconventional rise.",
    moderate: "Ambition runs high; verify facts carefully before taking bold leaps.",
    bad: "Confusion, illusions, sudden obstacles, or restless chasing of shortcuts.",
  },
  Ketu: {
    good: "Deep insight, spiritual clarity, research mastery, and intuitive protection.",
    moderate: "Detached perspective; focus on inner clarity while handling daily duties.",
    bad: "Lack of direction, sudden detachment, or hidden worries.",
  },
};

const RATING_ORDER = ["Auspicious", "Fairly Auspicious", "Mixed", "Somewhat Difficult", "Challenging"];

const MARRIAGE_STATUS_HINT = "If you are already married, pass status=married (with marriageDate=YYYY-MM-DD if possible); otherwise pass status=unmarried. This aligns the reading with your situation and helps verify birth time.";


// ---------------------------------------------------------------- Geocoding Settings
const GEO = {
  openMeteoUrl: 'https://geocoding-api.open-meteo.com/v1/search',
  nominatimUrl: 'https://nominatim.openstreetmap.org/search',
  // OpenStreetMap policy: provide an identifying User-Agent with app/email via GEOCODER_UA env var
  userAgent: process.env.GEOCODER_UA || 'astro-api/1.0 (set GEOCODER_UA=yourapp contact@email)',
  timeoutMs: 6000,
  nominatimGapMs: 1100,            // Nominatim: max 1 request per second
  cacheMax: 5000,
  maxCandidates: 5,
  // When multiple places share a name (if population is unknown), prefer these countries first. GEOCODER_PREFER=IN,BD,NP
  preferCountries: (process.env.GEOCODER_PREFER || 'IN').split(',').map(x => x.trim().toUpperCase()).filter(Boolean),
  offlineOnly: process.env.GEOCODER_OFFLINE === '1', // Set to 1 to use only the offline dataset (~148k cities)
};


// ---------------------------------------------------------------- KP (Krishnamurti Paddhati)
const KP = {
  // KP ayanamsa options: Standard (Krishnamurti), New (KPNA/VP291), and Lahiri
  ayanamsaOptions: [
    { key: 'kp', label: 'KP (Standard, Krishnamurti)', id: C.SE_SIDM_KRISHNAMURTI },
    { key: 'kpnew', label: 'KP New (KPNA / VP291)', id: C.SE_SIDM_KRISHNAMURTI_VP291 },
    { key: 'lahiri', label: 'Lahiri (Chitrapaksha)', id: C.SE_SIDM_LAHIRI },
  ],
  defaultAyanamsa: process.env.KP_AYANAMSA || 'kp',
  // Rahu-Ketu node: mean or true (both conventions are used in KP)
  defaultNode: process.env.KP_NODE || 'mean',
  // Significator weights by level: 1 = in star of house occupant ... 5 = Rahu-Ketu agent
  weights: { 1: 4, 2: 3, 3: 2, 4: 1, 5: 1 },
  levelNames: {
    1: 'In star of house occupant',
    2: 'Occupant of house',
    3: 'In star of house lord',
    4: 'House lord',
    5: 'Agent (Rahu-Ketu)',
  },
  // Weekday lords: in JS, Sunday = 0
  dayLords: ['Surya', 'Chandra', 'Mangal', 'Budha', 'Guru', 'Shukra', 'Shani'],
  horizonYears: 5, // Search horizon in years for Horary
};

// Topic -> cusp number, favorable houses (good), unfavorable houses (bad)
const KP_TOPICS = {
  marriage: {
    label: 'Marriage', cusp: 7, good: [2, 7, 11], bad: [1, 6, 10], min: 18, max: 50,
    kw: ['marriage', 'marry', 'married', 'wedding', 'spouse', 'wife', 'husband', 'partner', 'relationship', 'love marriage', 'divorce'],
    rule: '7th cusp Sub-Lord signifying houses 2, 7, 11 promises marriage; 1, 6, 10 indicates obstacles or delay',
    goodText: '7th cusp Sub-Lord signifying houses 2, 7, and 11 strongly promises marriage, harmonious partnership, and family expansion.',
    moderateText: 'Mixed significations (e.g., 2, 7, 11 alongside 1 or 6) indicate marriage after initial delays or careful negotiation.',
    badText: '7th cusp Sub-Lord signifying 1, 6, 10 without 2, 7, 11 indicates obstacles, delays, or separation tendencies in marriage.',
  },
  children: {
    label: 'Children', cusp: 5, good: [2, 5, 11], bad: [1, 4, 10], min: 20, max: 45,
    kw: ['child', 'children', 'baby', 'kids', 'kid', 'son', 'daughter', 'progeny', 'pregnancy', 'conceive', 'fertility'],
    rule: '5th cusp Sub-Lord signifying houses 2, 5, 11 promises children; 1, 4, 10 indicates obstacles',
    goodText: '5th cusp Sub-Lord signifying houses 2, 5, and 11 promises childbirth, healthy progeny, and family joy.',
    moderateText: 'Mixed 5th cusp significators suggest childbirth with patience or medical support during favorable Dasha-Bhukti.',
    badText: '5th cusp Sub-Lord signifying 1, 4, 10 indicates delays or obstacles in progeny; consult medical specialists alongside remedies.',
  },
  career: {
    label: 'Career & Work', cusp: 10, good: [2, 6, 10, 11], bad: [5, 8, 9, 12], min: 18, max: 65,
    kw: ['job', 'career', 'business', 'work', 'government', 'private', 'profession', 'promotion', 'employment', 'startup'],
    rule: '10th cusp Sub-Lord signifying houses 2, 6, 10, 11 brings career success; 5, 8, 9, 12 indicates setbacks or job change',
    goodText: '10th cusp Sub-Lord signifying 2, 6, 10, and 11 indicates strong career rise, promotion, steady income, and recognition.',
    moderateText: 'Mixed 10th cusp significators bring steady work with periodic role changes; align major moves with supportive Bhukti.',
    badText: '10th cusp Sub-Lord signifying 5, 8, 9, 12 warns of job instability, workplace setbacks, or sudden career transitions.',
  },
  money: {
    label: 'Wealth & Income', cusp: 2, good: [2, 6, 10, 11], bad: [5, 8, 12], min: 16, max: 80,
    kw: ['income', 'money', 'wealth', 'profit', 'salary', 'finance', 'financial', 'rich', 'earning', 'savings', 'debt', 'loan'],
    rule: '2nd cusp Sub-Lord signifying houses 2, 6, 10, 11 indicates wealth and income; 5, 8, 12 indicates loss or excess expense',
    goodText: '2nd cusp Sub-Lord signifying 2, 6, 10, and 11 indicates strong cash flow, savings growth, and financial gains.',
    moderateText: 'Mixed 2nd cusp significators show balanced income and expenses; disciplined budgeting prevents cash crunches.',
    badText: '2nd cusp Sub-Lord signifying 5, 8, 12 indicates heavy expenses, financial strain, or risk of loss in speculation.',
  },
  foreign: {
    label: 'Foreign Travel', cusp: 12, good: [3, 9, 12], bad: [2, 4, 11], min: 16, max: 60,
    kw: ['abroad', 'foreign', 'visa', 'overseas', 'immigration', 'settle', 'passport', 'travel'],
    rule: '12th cusp Sub-Lord signifying houses 3, 9, 12 supports foreign travel; 2, 4, 11 favors staying in homeland',
    goodText: '12th cusp Sub-Lord signifying 3, 9, and 12 strongly supports foreign travel, visa success, and overseas settlement.',
    moderateText: 'Mixed 12th cusp significators suggest temporary travel or work trips abroad followed by return to homeland.',
    badText: '12th cusp Sub-Lord signifying 2, 4, 11 favors staying in homeland and indicates delays in overseas relocation.',
  },
  education: {
    label: 'Education', cusp: 4, good: [4, 9, 11], bad: [3, 8, 12], min: 5, max: 35,
    kw: ['education', 'study', 'studies', 'exam', 'degree', 'college', 'school', 'university', 'scholarship', 'result'],
    rule: '4th cusp Sub-Lord signifying houses 4, 9, 11 brings academic success; 3, 8, 12 indicates breaks or obstacles',
    goodText: '4th cusp Sub-Lord signifying 4, 9, and 11 brings academic distinction, exam success, and higher degree completion.',
    moderateText: 'Mixed 4th cusp significators indicate steady learning requiring extra focus and structured exam preparation.',
    badText: '4th cusp Sub-Lord signifying 3, 8, 12 indicates academic breaks, distractions, or obstacles in completing studies.',
  },
  property: {
    label: 'Home, Land & Property', cusp: 4, good: [4, 11, 12], bad: [3, 5, 10], min: 20, max: 80,
    kw: ['property', 'house', 'home', 'land', 'flat', 'vehicle', 'car', 'bike', 'real estate', 'plot', 'apartment'],
    rule: '4th cusp Sub-Lord signifying houses 4, 11, 12 indicates acquiring property; 3, 5, 10 indicates selling or loss',
    goodText: '4th cusp Sub-Lord signifying 4, 11, and 12 indicates buying land, house, flat, or vehicle with lasting comfort.',
    moderateText: 'Mixed 4th cusp significators point to gradual property acquisition or renovation after careful legal verification.',
    badText: '4th cusp Sub-Lord signifying 3, 5, 10 indicates delays in buying, property disputes, or tendency toward selling assets.',
  },
  health: {
    label: 'Health', cusp: 1, good: [1, 5, 11], bad: [6, 8, 12], min: 0, max: 85, dual: true,
    kw: ['health', 'recover', 'recovery', 'illness', 'sick', 'disease', 'fitness', 'medical', 'hospital', 'surgery', 'stress', 'pain'],
    rule: '1st cusp Sub-Lord signifying houses 1, 5, 11 indicates good health; 6, 8, 12 calls for extra health care (not a medical diagnosis)',
    goodText: '1st cusp Sub-Lord signifying 1, 5, and 11 indicates strong vitality, good immunity, and smooth recovery.',
    moderateText: 'Mixed 1st cusp significators indicate manageable health; regular lifestyle habits keep energy balanced.',
    badText: '1st cusp Sub-Lord signifying 6, 8, 12 calls for proactive medical checkups, rest, and disciplined health care.',
  },
};

const KP_NOTE = 'In the KP system, judgment is based on cuspal Sub-Lords, Significators, and Dasha periods. These are rule-based probabilities, not scientifically proven. Do not rely on them for health, financial, or legal decisions. No longevity or death predictions are made.';

// ---------------------------------------------------------------- Messages
const DISCLAIMER = "These are rule-based traditional Vedic astrology tendencies. Dates indicate probable multi-month windows, not exact days. Not scientifically proven; do not use as a basis for health, financial, or legal decisions.";

const PREDICTION_DISCLAIMER = "These are rule-based traditional Vedic astrology tendencies. Not scientifically proven; do not use as a basis for financial, health, or legal decisions.";

const NO_TOPIC_HINT = "Could not identify a topic in your question. Ask about marriage, children, career/business, foreign travel, health, father, mother, siblings, friends, relatives, or spouse.";

module.exports = {
  swe, C, PORT, FLAGS, YEAR_MS,
  RASHI_NAMES, RASHI_LORD, EXALT, PLANETS, NAKSHATRAS, DASHA, GOCHAR_GOOD,
  PLANET_NATURE, PLANET_PREDICTIONS, HOUSE_THEME, SPOUSE_BY_SIGN,
  TOPICS, PAST_EVENT_TOPICS, DEATH_KW,
  PLANET_REMEDY, TOPIC_PRACTICAL, REMEDY_NOTE,
  DISCLAIMER, PREDICTION_DISCLAIMER, NO_TOPIC_HINT,
  ASPECTS, FRIENDS, NAT_BENEFIC, NAT_MALEFIC, DUSTHANA, COMBUST_DEG,
  HOUSE_RESULTS, RATING_ORDER, MARRIAGE_STATUS_HINT, GEO,
  KP, KP_TOPICS, KP_NOTE,
};
