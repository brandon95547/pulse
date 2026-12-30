// Which language a comment is written in, so a voice for it can read it.
// Comments are a few words long, where statistical detectors guess badly, so this
// only answers when a writing system or everyday words make it clear.

// A writing system used by one language here says which it is. Kana comes before
// Han, because Japanese mixes the two.
const SCRIPTS = [
  ['ja', /[\p{Script=Hiragana}\p{Script=Katakana}]/u],
  ['ko', /\p{Script=Hangul}/u],
  ['zh', /\p{Script=Han}/u],
  ['ru', /\p{Script=Cyrillic}/u],
  ['ar', /\p{Script=Arabic}/u],
  ['he', /\p{Script=Hebrew}/u],
  ['el', /\p{Script=Greek}/u],
  ['th', /\p{Script=Thai}/u],
  ['hi', /\p{Script=Devanagari}/u],
];

// Everyday chat words, with and without accents. A word two languages share is in
// both lists, so it can't decide between them alone.
const WORDS = {
  en: `the you your are is was what how why where when who this that these have has with from for and
    but not love like good great nice hello hi hey thanks thank please yes can will would just so much
    very my me we they it its i'm it's don't what's bro guys watching stream live new day night`,
  ht: `mwen ou li nou yo sa ki ak pou nan pa se te ap gen genyen bonjou bonswa kijan koman kòman mèsi
    mesi anpil kounye konnen konn vle renmen zanmi fè tout bèl byen sak pase boule ayiti ayisyen
    kreyòl kreyol wi anyen kisa poukisa toujou bondye beni frè sè cheri moun jodi demen yè kote konsa
    tande gade di ale vini manje travay lakay piti gwo anko ankò paske men m'ap n'ap`,
  es: `hola que qué como cómo estas estás esta está gracias por para muy bien bueno buena buenos buenas
    días noches amigo amiga saludos desde quiero tengo eres soy es yo tu tú te se de la el los las un
    una con pero porque donde dónde cuando mucho todo todos también sí mi su del al lo`,
  fr: `bonjour bonsoir salut merci je tu il elle nous vous ils est sont suis c'est ça comment pourquoi
    quoi très bien avec pour dans sur pas mais oui le la les des une un et de du au mon ma toi moi
    beaucoup aussi j'ai j'aime ici depuis tout`,
  pt: `olá ola oi obrigado obrigada você voce vocês não nao sim muito bem bom boa dia noite eu ele ela
    nós meu minha seu sua está estou tudo com para que como mas porque onde quando também saudades
    amo de do da os as um uma é`,
  it: `ciao grazie buongiorno buonasera sono sei è siamo come perché perche cosa molto bene bello bella
    anche tutto tutti io lui lei noi voi mio mia tuo tua che non con per il lo gli una di della sì`,
  de: `hallo danke bitte ich du er sie wir ihr ist bin bist sind nicht und oder aber mit für fur auf
    das der den ein eine wie warum was wo wann sehr gut guten tag abend schön schon auch mein dein
    ja nein`,
  nl: `hoi hallo dank dankje ik jij je hij zij wij jullie is ben bent zijn niet en of maar met voor op
    het de een hoe waarom wat waar wanneer heel goed goedemorgen mooi ook mijn jouw ja nee`,
  id: `halo apa kabar terima kasih saya aku kamu dia kita mereka yang dan atau tapi dengan untuk dari
    ini itu tidak gak bisa sudah belum selamat pagi malam bang kak semangat`,
  tr: `merhaba selam teşekkürler teşekkür nasılsın ben sen biz siz bir bu şu ve ama ile için çok iyi
    güzel değil evet hayır nasıl neden nerede`,
  pl: `cześć czesc dzień dobry dziękuję dzięki ja ty on ona my wy jest jestem nie tak i ale z dla na
    to jak dlaczego gdzie kiedy bardzo dobrze`,
};

// Each word, and the languages that use it.
const LANGUAGES = new Map();
for (const [lang, list] of Object.entries(WORDS)) {
  for (const word of list.trim().split(/\s+/)) {
    LANGUAGES.set(word, [...(LANGUAGES.get(word) ?? []), lang]);
  }
}

function scriptOf(text) {
  const letters = text.match(/\p{L}/gu) ?? [];
  const found = SCRIPTS.find(([, script]) => letters.filter((l) => script.test(l)).length * 2 > letters.length);
  if (!found) return null;
  const [lang] = found;
  if (lang === 'ru' && /[іїєґ]/iu.test(text)) return 'uk';
  // Japanese written mostly in Han characters still has some kana.
  if (lang === 'zh' && SCRIPTS[0][1].test(text)) return 'ja';
  return lang;
}

/** The language code of `text` ('en', 'ht', 'es' …), or null when it isn't clear. */
export function detectLanguage(text) {
  const script = scriptOf(text);
  if (script) return script;

  const words =
    text
      .toLowerCase()
      .replaceAll('’', "'")
      .match(/\p{L}+(?:'\p{L}+)*/gu) ?? [];
  const scores = new Map();
  for (const word of words) {
    for (const lang of LANGUAGES.get(word) ?? []) scores.set(lang, (scores.get(lang) ?? 0) + 1);
  }
  const [first, second] = [...scores].sort((a, b) => b[1] - a[1]);
  if (!first || first[1] === second?.[1]) return null;
  return first[0];
}
