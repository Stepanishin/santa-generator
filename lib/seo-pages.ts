import type { Occasion, RecipientKind } from "./config";

/** Long-tail landing pages, one per real search intent. Each links into the wizard pre-filled. */
export interface SeoPage {
  slug: string;
  /** <title> without the brand suffix */
  title: string;
  description: string;
  h1: string;
  intro: string;
  points: string[];
  sample: string;
  faqs: [string, string][];
  kind: RecipientKind;
  occasion: Occasion;
}

export const SEO_PAGES: SeoPage[] = [
  {
    slug: "personalized-santa-video-for-kids",
    title: "Personalized Santa Video for Kids with Their Name",
    description:
      "Santa says your child's name, talks about what they did this year and puts them on the Nice List. Add their photo. Delivered by email in minutes.",
    h1: "A personalized Santa video for your child",
    intro:
      "Watch their face light up when Santa says their name, mentions their new bike or their love of dinosaurs, and announces they made the Nice List. You write a few details, we do the magic.",
    points: [
      "Santa says your child's name and talks about their real year",
      "Their photo appears in Santa's hands and on an official Nice List certificate",
      "Choose Classic, Fireside, Snowy or Workshop Santa, or Mrs. Claus",
      "Ready in minutes, emailed to you, easy to play on any phone or TV",
    ],
    sample:
      "Ho ho ho, Emma! I have your picture right here. Mom and Dad told me you learned to ride your bike all by yourself this year. I checked my list twice, and Emma, you are on the Nice List!",
    faqs: [
      ["What age is it for?", "Kids from about 2 to 10 believe it most, but older kids and adults love it too."],
      ["Can I mention specific things?", "Yes. Add their achievements, pets, friends or wishes and Santa weaves them into the message."],
      ["Is it safe for kids?", "Every message is checked to stay kind and family friendly, and we never show your video publicly."],
    ],
    kind: "child",
    occasion: "general",
  },
  {
    slug: "nice-list-video-from-santa",
    title: "Nice List Video from Santa: Official Nice List Certificate",
    description:
      "Santa checks his list twice and confirms your child is on the Nice List, ending with an official Nice List certificate with their name and photo.",
    h1: "Nice List video from Santa",
    intro:
      "Every video ends with an official North Pole Nice List certificate showing your child's name and photo, right after Santa announces the good news himself.",
    points: [
      "Santa announces they made the Nice List, by name",
      "An official Nice List certificate closes the video",
      "Their photo on the certificate and in Santa's hands",
      "Perfect to play on Christmas Eve or the first days of December",
    ],
    sample:
      "I checked my list twice, Liam, and I have very good news. You have been kind to your little sister and helpful at home. You are officially on the Nice List!",
    faqs: [
      ["What does the certificate look like?", "A North Pole record card with 'Nice List', the year, your child's name, their photo and Santa's signature."],
      ["Can I use it as motivation?", "Many parents play it early in December. Santa can gently encourage good habits too."],
    ],
    kind: "child",
    occasion: "kindness",
  },
  {
    slug: "santa-video-new-baby-sibling",
    title: "Santa Video for a New Big Brother or Big Sister",
    description:
      "A personalized message from Santa congratulating your child on becoming a big brother or big sister. With their name and photo.",
    h1: "Santa video for a new big brother or big sister",
    intro:
      "A new baby changes everything. Let Santa tell your older child how proud he is of the loving, helpful big brother or big sister they've become.",
    points: [
      "Santa celebrates their new role as a big sibling",
      "Mentions the baby's name if you add it",
      "Reassures them they are special and loved",
      "Ends with their Nice List certificate",
    ],
    sample:
      "Ho ho ho, Mia! I heard you became a big sister this year. The elves told me how gently you help with baby Noah. That is exactly what big sisters do, and you are on the Nice List!",
    faqs: [
      ["Can Santa mention the baby?", "Yes, add the baby's name in the details and Santa will include it."],
      ["Is it good for toddlers?", "Yes. Keep the details simple and choose the Magical or Heartfelt tone."],
    ],
    kind: "child",
    occasion: "new-sibling",
  },
  {
    slug: "babys-first-christmas-video-from-santa",
    title: "Baby's First Christmas Video Message from Santa",
    description:
      "A keepsake video where Santa welcomes your baby to their very first Christmas. Add a photo, share it with grandparents.",
    h1: "Baby's first Christmas, from Santa",
    intro:
      "Santa welcomes your little one to their very first Christmas, speaks to the proud family, and holds their photo. A keepsake to share with grandparents and replay every year.",
    points: [
      "Santa welcomes the baby by name",
      "Warm words for the whole family",
      "Baby's photo in Santa's hands",
      "Easy to share with grandparents by link",
    ],
    sample:
      "Hello, little Olivia, and welcome to your very first Christmas! I have your picture right here. Your family loves you so very much, and the North Pole is so happy you're here.",
    faqs: [
      ["Who is it for, the baby or the family?", "Both. Santa speaks to the baby and to the proud parents and grandparents."],
      ["Can I download it?", "Yes, you get an HD video file and a link to share."],
    ],
    kind: "child",
    occasion: "first-christmas",
  },
  {
    slug: "santa-video-good-grades",
    title: "Santa Video Message for Good Grades at School",
    description:
      "Santa congratulates your child on working hard at school this year. A personalized video with their name, their wins and the Nice List.",
    h1: "Santa video for a great year at school",
    intro:
      "Reading their first chapter book, acing spelling tests, or just trying their best: Santa noticed, and he wants to tell them himself.",
    points: [
      "Santa praises their real school achievements",
      "Encourages effort, not just results",
      "Their name, photo and a Nice List certificate",
      "Great for kids who need a confidence boost",
    ],
    sample:
      "Ho ho ho, Noah! The elves tell me you read twenty books this year and worked so hard on your math. I am very proud of you. Keep going, and yes, you're on the Nice List!",
    faqs: [["Can Santa encourage them for next year?", "Yes. Add a goal in the details, like learning to swim, and Santa will cheer them on."]],
    kind: "child",
    occasion: "good-grades",
  },
  {
    slug: "santa-video-after-moving",
    title: "Santa Video for Kids Who Moved to a New Home",
    description:
      "Worried Santa won't find the new house? Santa reassures your child he knows the new address. A personalized video with their name.",
    h1: "Santa knows your new address",
    intro:
      "Moving is a big deal for kids, and many worry Santa won't find them. Let Santa reassure them personally that he knows exactly where they live now.",
    points: [
      "Santa confirms he knows the new home",
      "Praises how brave they were with the move",
      "Mentions the new room, school or town if you like",
      "Calms Christmas worries in under a minute",
    ],
    sample:
      "Hello, Ava! I heard your family moved to a new house in Denver this year. Don't you worry, I've already updated my map, and the reindeer know the way. You were so brave!",
    faqs: [["Will Santa say the new city?", "Only if you add it to the details. You decide what Santa mentions."]],
    kind: "child",
    occasion: "moving",
  },
  {
    slug: "santa-video-message-for-adults",
    title: "Funny Personalized Santa Video Message for Adults",
    description:
      "A funny or heartfelt video message from Santa for grown-ups: partners, parents, friends. Personalized with their name and their year.",
    h1: "Santa videos for grown-ups",
    intro:
      "Adults deserve a little Christmas magic too. Surprise your partner, parents or best friend with a funny or heartfelt message from Santa about their year.",
    points: [
      "Funny or heartfelt tone, your choice",
      "Santa mentions their real wins (and gentle roasts)",
      "Great as a Christmas card replacement",
      "Share by link in a text or group chat",
    ],
    sample:
      "Ho ho ho, Mike! I hear you finally finished that kitchen renovation. Only took three years. I'm putting you on the Nice List, but only if you stop burning the cookies.",
    faqs: [["Can it be funny?", "Yes, pick the Funny tone. Santa keeps it playful and kind."]],
    kind: "adult",
    occasion: "general",
  },
  {
    slug: "santa-video-for-the-whole-family",
    title: "Personalized Santa Video for the Whole Family",
    description:
      "One video from Santa for the whole family. Santa greets everyone, mentions the year's highlights and wishes you a Merry Christmas.",
    h1: "One Santa video for the whole family",
    intro:
      "Siblings, parents, grandparents and the dog: Santa greets the whole family in one personalized video, perfect to play together on Christmas Eve.",
    points: [
      "Santa greets everyone in the family",
      "Mentions the year's highlights you share",
      "Add a family photo for Santa to hold",
      "Ends with a Merry Christmas card with your family name",
    ],
    sample:
      "Merry Christmas, Johnson family! What a year: a new puppy named Biscuit, a first trip to the ocean, and Lily's first lost tooth. I'm so proud of all of you.",
    faqs: [["Can I name everyone?", "Yes, list the names in the details and Santa will mention them."]],
    kind: "family",
    occasion: "general",
  },
];

export function getSeoPage(slug: string): SeoPage | undefined {
  return SEO_PAGES.find((p) => p.slug === slug);
}
