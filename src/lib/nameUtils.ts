// Heuristics for guessing gender from a name and transliterating Latin → Arabic
// for in-game display. Pure presentation, no network calls.

export type Gender = "male" | "female" | "unknown";

// Explicit aliases only: unknown names keep their spelling and need confirmation.
const NAME_ENTRIES: Array<[string, Gender, string]> = [
  ["محمد", "male", "mohammed mohamed muhammad muhammed mohammed"],
  ["أحمد", "male", "ahmed ahmad"], ["علي", "male", "ali"],
  ["عمر", "male", "omar oumar"], ["ياسين", "male", "yassine yassin yacine"],
  ["يوسف", "male", "youssef youssouf youssef yusuf"],
  ["حسن", "male", "hassan hasan"], ["حسين", "male", "hussein houssine"],
  ["كريم", "male", "karim kareem"], ["خالد", "male", "khalid khaled"],
  ["سعيد", "male", "said saeed"], ["سعد", "male", "saad"],
  ["أمين", "male", "amine amin"], ["أنس", "male", "anas anass"],
  ["أيوب", "male", "ayoub ayyoub"], ["مهدي", "male", "mehdi mahdi"],
  ["إسماعيل", "male", "ismail ismael"], ["إبراهيم", "male", "ibrahim brahim"],
  ["عبد الرحمن", "male", "abderrahman abdelrahman"],
  ["عبد الله", "male", "abdellah abdallah abdullah"],
  ["رضا", "male", "reda rida"], ["بدر", "male", "badr"],
  ["وليد", "male", "walid"], ["أسامة", "male", "oussama osama"],
  ["طارق", "male", "tarik tariq"], ["حمزة", "male", "hamza"],
  ["زياد", "male", "ziad ziyad"], ["زيد", "male", "zaid zayd"],
  ["رشيد", "male", "rachid rashid"], ["آدم", "male", "adam"],
  ["عادل", "male", "adel adil"], ["نزار", "male", "nizar"],
  ["أمير", "male", "amir"], ["عامر", "male", "amer"],
  ["سامي", "male", "sami"], ["سيف", "male", "saif"],
  ["منير", "male", "mounir munir"], ["موهاب", "male", "mouhab mohab"],
  ["سارة", "female", "sara sarah"], ["سلمى", "female", "salma"],
  ["فاطمة", "female", "fatima fatma fatimazahra"], ["أمينة", "female", "amina"],
  ["عائشة", "female", "aicha aisha"], ["خديجة", "female", "khadija"],
  ["ليلى", "female", "leila laila layla"], ["ياسمين", "female", "yasmine yasmin"],
  ["مريم", "female", "mariam maryam"], ["منى", "female", "mona"],
  ["لينا", "female", "lina"], ["ريم", "female", "rim reem"],
  ["كوثر", "female", "kawtar kaoutar"], ["إيناس", "female", "ines inas"],
  ["زينب", "female", "zineb zaynab"], ["هاجر", "female", "hajar hajer"],
  ["إيمان", "female", "imane iman"], ["هدى", "female", "houda huda"],
  ["صوفيا", "female", "sofia soufia"], ["نادية", "female", "nadia"],
  ["أميمة", "female", "oumaima omaima"], ["رانيا", "female", "rania ranya"],
  ["سناء", "female", "sana sanae"], ["غيثة", "female", "ghita"],
  ["دعاء", "female", "douaa doua"], ["هبة", "female", "hiba"],
  ["حنان", "female", "hanane hanan"],
];

const normalizeName = (name: string): string => name.trim().toLowerCase()
  .normalize("NFD").replace(/[\u0300-\u036f\u064b-\u065f\u0670]/g, "")
  .replace(/[أإآ]/g, "ا").replace(/[\s'-]/g, "");

const NAME_DICTIONARY = new Map<string, { arabic: string; gender: Gender }>();
for (const [arabic, gender, aliases] of NAME_ENTRIES) {
  for (const alias of [arabic, ...aliases.split(" ")]) {
    NAME_DICTIONARY.set(normalizeName(alias), { arabic, gender });
  }
}

export const lookupKnownName = (rawName: string) => NAME_DICTIONARY.get(normalizeName(rawName));

const COMMON_FEMININE_NAMES = new Set([
  "sara","sarah","salma","fatima","fatma","amina","aicha","aisha","khadija","leila","laila",
  "yasmine","yasmin","nour","mariam","maryam","mona","lina","rim","reem","kawtar","ines","inas",
  "zineb","zaynab","hajar","hajer","imane","iman","houda","sofia","soufia","nadia","wiam","oumaima",
  "rania","rim","rita","lola","lila","mira","sana","ghita","douaa","doua","ranya","layla","hiba",
  "نور","فاطمة","سارة","عائشة","خديجة","ليلى","ياسمين","مريم","لينا","ريم","كوثر","زينب","هاجر",
  "إيمان","هدى","صوفيا","نادية","وئام","أميمة","رانيا","ريتا","ميرا","سناء","غيثة","حنان","سلمى"
]);
const COMMON_MASCULINE_NAMES = new Set([
  "mohammed","mohamed","ahmed","ahmad","ali","omar","yassine","yacine","youssef","youssouf","hassan","hussein",
  "karim","khalid","khaled","said","saad","amine","amin","anas","ayoub","mehdi","mahdi","ismail","ismael",
  "ibrahim","abderrahman","abdellah","reda","rida","badr","walid","oussama","osama","tarik","tariq","hamza",
  "ziad","zaid","rachid","rashid","adam","adel","adil","nizar","amir","amer","sami","saif","mounir","munir",
  "محمد","أحمد","علي","عمر","ياسين","يوسف","حسن","حسين","كريم","خالد","سعيد","سعد","أمين","أنس","أيوب","مهدي",
  "إسماعيل","إبراهيم","عبدالرحمن","عبدالله","رضا","بدر","وليد","أسامة","طارق","حمزة","زياد","رشيد","آدم","عادل","نزار","سامي"
]);

export const guessGender = (rawName: string): Gender => {
  const name = (rawName || "").trim().toLowerCase();
  if (!name) return "unknown";
  if (["nour", "نور", "wiam", "وئام"].includes(name)) return "unknown";
  const known = lookupKnownName(name);
  if (known) return known.gender;
  if (COMMON_FEMININE_NAMES.has(name)) return "female";
  if (COMMON_MASCULINE_NAMES.has(name)) return "male";
  return "unknown";
};

export const genderEmoji = (g: Gender): string =>
  g === "female" ? "👩" : g === "male" ? "👨" : "🙂";

export const toArabicName = (rawName: string): string => {
  if (!rawName) return "";
  return lookupKnownName(rawName)?.arabic || rawName;
};

export const displayName = (raw: string, lang: "ar" | "en"): string => {
  if (!raw) return "";
  if (lang !== "ar") return raw;
  const known = lookupKnownName(raw);
  if (known) return known.arabic;
  // Prefer AI-resolved real Arabic name (e.g. Mohammed → محمد) when available.
  try {
    const cached = (typeof window !== "undefined")
      ? JSON.parse(localStorage.getItem("betweenatna:profiles") || "{}")?.[raw.trim().toLowerCase()]
      : null;
    if (cached?.arabic) return cached.arabic;
  } catch { /* storage unavailable: ignore */ }
  return toArabicName(raw);
};
