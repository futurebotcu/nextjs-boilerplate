import { User, Mode } from "./db";

export interface IcebreakerQuestion {
  id: string;
  question: string;
  category: "hobby" | "personality" | "lifestyle" | "dreams" | "fun";
  forUser?: string; // Which user this question is specifically for
  basedOn?: string; // What profile data this was based on
}

// Question templates by category
const QUESTION_TEMPLATES = {
  hobby: [
    { q: "Sen {hobby} ile ilgileniyorsun. {name}, bu konuda deneyimin var mı?", needsHobby: true },
    { q: "İkiniz de aktif görünüyorsunuz. Birlikte hangi aktiviteyi denemek istersiniz?", needsHobby: false },
    { q: "{name}'in profilinde {interest} dikkatimi çekti. Bunu ne zamandır yapıyorsun?", needsInterest: true },
  ],
  personality: [
    { q: "Profiline göre {trait} birisin. {name}, sen kendini nasıl tanımlarsın?", needsTrait: true },
    { q: "İlk buluşmada en çok neye dikkat edersiniz?", generic: true },
    { q: "Bir arkadaşınız sizi nasıl tanımlar?", generic: true },
  ],
  lifestyle: [
    { q: "Hafta sonları genellikle nasıl geçirirsiniz?", generic: true },
    { q: "Sabah insanı mısınız yoksa gece kuşu mu?", generic: true },
    { q: "Son zamanlarda izlediğiniz en iyi dizi/film ne?", generic: true },
  ],
  dreams: [
    { q: "5 yıl sonra kendinizi nerede görüyorsunuz?", generic: true },
    { q: "Hayalinizdeki tatil nereye olurdu?", generic: true },
    { q: "Öğrenmek istediğiniz bir yetenek var mı?", generic: true },
  ],
  fun: [
    { q: "Bir süper gücünüz olsaydı ne olmasını isterdiniz?", generic: true },
    { q: "Ünlü birisiyle yemek yiyebilseydiniz kim olurdu?", generic: true },
    { q: "Hayatınızda 'geriye dönüp bakınca gülüyorum' dediğiniz bir an var mı?", generic: true },
  ],
};

// BFF-specific questions
const BFF_QUESTIONS = [
  "Sizce iyi bir arkadaşlığın en önemli özelliği nedir?",
  "En uzun süredir tanıdığınız arkadaşınızla nasıl tanıştınız?",
  "Arkadaşlarınızla en çok ne yapmaktan hoşlanırsınız?",
  "Bir arkadaşınız zor bir dönemden geçerken nasıl destek olursunuz?",
  "Yeni insanlarla tanışmak konusunda nasıl hissediyorsunuz?",
];

// Dating-specific questions
const DATING_QUESTIONS = [
  "İlişkide sizin için en önemli şey nedir?",
  "İdeal bir ilk buluşma sizce nasıl olmalı?",
  "Partnerinizle en çok ne yapmak istersiniz?",
  "Sizi güldüren şeyler neler?",
  "Romantik bir jest olarak ne yaparsınız?",
];

/**
 * Extract interests/hobbies from bio text
 */
function extractInterests(bio: string): string[] {
  const interests: string[] = [];

  const patterns = [
    /seviyorum\s+(\w+)/gi,
    /(\w+)\s+seviyorum/gi,
    /ilgi(?:leniyorum|m)\s+(\w+)/gi,
    /(\w+)\s+yapıyorum/gi,
    /hobim?\s+(\w+)/gi,
    /tutkum\s+(\w+)/gi,
  ];

  const keywords = [
    "müzik", "spor", "seyahat", "yemek", "film", "kitap", "oyun",
    "fotoğraf", "dans", "yoga", "koşu", "yüzme", "tırmanış",
    "resim", "yazı", "kodlama", "tasarım", "doğa", "kamp",
  ];

  // Check for keywords in bio
  for (const keyword of keywords) {
    if (bio.toLowerCase().includes(keyword)) {
      interests.push(keyword);
    }
  }

  return [...new Set(interests)].slice(0, 5);
}

/**
 * Extract personality traits from bio
 */
function extractTraits(bio: string): string[] {
  const traits: string[] = [];

  const traitKeywords = {
    "eğlenceli": ["eğlenceli", "komik", "neşeli", "şen"],
    "sakin": ["sakin", "huzurlu", "rahat"],
    "enerjik": ["enerjik", "dinamik", "aktif"],
    "meraklı": ["meraklı", "öğrenmeyi seven"],
    "yaratıcı": ["yaratıcı", "sanatsal"],
    "sosyal": ["sosyal", "dışadönük"],
    "maceracı": ["maceracı", "cesur"],
  };

  const bioLower = bio.toLowerCase();
  for (const [trait, keywords] of Object.entries(traitKeywords)) {
    for (const keyword of keywords) {
      if (bioLower.includes(keyword)) {
        traits.push(trait);
        break;
      }
    }
  }

  return traits;
}

/**
 * Find common interests between two users
 */
function findCommonInterests(user1: User, user2: User): string[] {
  const interests1 = extractInterests(user1.bio || "");
  const interests2 = extractInterests(user2.bio || "");

  return interests1.filter(i => interests2.includes(i));
}

/**
 * Generate personalized ice-breaker questions
 */
export function generateIcebreakerQuestions(user1: User, user2: User, mode: Mode): IcebreakerQuestion[] {
  const questions: IcebreakerQuestion[] = [];
  const usedCategories = new Set<string>();

  // Extract profile data
  const interests1 = extractInterests(user1.bio || "");
  const interests2 = extractInterests(user2.bio || "");
  const traits1 = extractTraits(user1.bio || "");
  const traits2 = extractTraits(user2.bio || "");
  const commonInterests = findCommonInterests(user1, user2);

  // Question 1: Based on common interests or unique interest
  if (commonInterests.length > 0) {
    questions.push({
      id: "q1",
      question: `İkiniz de "${commonInterests[0]}" ile ilgileniyorsunuz. Bu konuda en sevdiğiniz şey ne?`,
      category: "hobby",
      basedOn: `Ortak ilgi: ${commonInterests[0]}`,
    });
    usedCategories.add("hobby");
  } else if (interests1.length > 0) {
    questions.push({
      id: "q1",
      question: `${user1.name}, "${interests1[0]}" ile ilgileniyormuşsun. ${user2.name}, sen bu konuda ne düşünüyorsun?`,
      category: "hobby",
      forUser: user2.id,
      basedOn: `${user1.name}'in ilgisi: ${interests1[0]}`,
    });
    usedCategories.add("hobby");
  } else if (interests2.length > 0) {
    questions.push({
      id: "q1",
      question: `${user2.name}, "${interests2[0]}" ile ilgileniyormuşsun. ${user1.name}, sen de denedin mi?`,
      category: "hobby",
      forUser: user1.id,
      basedOn: `${user2.name}'in ilgisi: ${interests2[0]}`,
    });
    usedCategories.add("hobby");
  }

  // Question 2: Personality-based or mode-specific
  if (traits1.length > 0 || traits2.length > 0) {
    const trait = traits1[0] || traits2[0];
    const traitOwner = traits1.length > 0 ? user1 : user2;
    const otherUser = traitOwner.id === user1.id ? user2 : user1;

    questions.push({
      id: "q2",
      question: `${traitOwner.name} kendini "${trait}" olarak tanımlıyor. ${otherUser.name}, sen kendini nasıl tanımlarsın?`,
      category: "personality",
      forUser: otherUser.id,
      basedOn: `${traitOwner.name}'in özelliği: ${trait}`,
    });
    usedCategories.add("personality");
  } else {
    // Use mode-specific question
    const modeQuestions = mode === "dating" ? DATING_QUESTIONS : BFF_QUESTIONS;
    const randomQ = modeQuestions[Math.floor(Math.random() * modeQuestions.length)];
    questions.push({
      id: "q2",
      question: randomQ,
      category: "personality",
    });
    usedCategories.add("personality");
  }

  // Question 3: Fun/lifestyle question
  const remainingCategories = ["lifestyle", "dreams", "fun"].filter(c => !usedCategories.has(c));
  const randomCategory = remainingCategories[Math.floor(Math.random() * remainingCategories.length)] as keyof typeof QUESTION_TEMPLATES;

  const categoryQuestions = QUESTION_TEMPLATES[randomCategory].filter(q => "generic" in q && q.generic);
  if (categoryQuestions.length > 0) {
    const randomQ = categoryQuestions[Math.floor(Math.random() * categoryQuestions.length)];
    questions.push({
      id: "q3",
      question: randomQ.q,
      category: randomCategory,
    });
  } else {
    // Fallback
    questions.push({
      id: "q3",
      question: mode === "dating"
        ? "Birlikte yapmak istediğiniz bir aktivite var mı?"
        : "Yeni arkadaşlıkta en çok neye değer verirsiniz?",
      category: "fun",
    });
  }

  // Ensure we have exactly 3 questions
  while (questions.length < 3) {
    const fallbackQuestions = mode === "dating" ? DATING_QUESTIONS : BFF_QUESTIONS;
    const unusedQuestions = fallbackQuestions.filter(
      q => !questions.some(existing => existing.question === q)
    );
    if (unusedQuestions.length > 0) {
      questions.push({
        id: `q${questions.length + 1}`,
        question: unusedQuestions[Math.floor(Math.random() * unusedQuestions.length)],
        category: "fun",
      });
    } else {
      break;
    }
  }

  return questions.slice(0, 3);
}

/**
 * Get question suggestions based on conversation context
 */
export function getFollowUpQuestions(previousQuestions: string[], mode: Mode): string[] {
  const allQuestions = mode === "dating"
    ? [...DATING_QUESTIONS, ...QUESTION_TEMPLATES.lifestyle.filter(q => q.generic).map(q => q.q)]
    : [...BFF_QUESTIONS, ...QUESTION_TEMPLATES.lifestyle.filter(q => q.generic).map(q => q.q)];

  return allQuestions
    .filter(q => !previousQuestions.includes(q))
    .slice(0, 3);
}
