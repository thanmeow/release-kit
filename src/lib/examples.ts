import type { FormValues } from "./schemas";

// Sample projects for the "Try an example" button. They cover every type,
// several tones and all output languages, so reviewers can see the range.
export const EXAMPLES: FormValues[] = [
  {
    topic:
      "A lo-fi song about missing the last local train home in Mumbai: rain on the empty platform, the city lights blurring, and the quiet calm of being alone at midnight.",
    type: "Song",
    genre: "Lo-fi",
    tone: "Emotional",
    language: "English",
    artist: "Mira Rao",
    credits: "Vocals: Mira Rao\nProduction: Kabir Shah\nVisuals: Studio Nightfall",
    audience: "Late-night lo-fi listeners and students",
  },
  {
    topic:
      "A 6-minute AI short film about an old robot in Hyderabad who paints the city's walls every night, and the girl who starts leaving colours out for him.",
    type: "Short film",
    genre: "Sci-fi",
    tone: "Cinematic",
    language: "Telugu",
    artist: "Arjun Varma",
    credits: "",
    audience: "Telugu film lovers and animation fans",
  },
  {
    topic: "A high-energy music video for a Punjabi-pop track about winning your first big gig after years of grinding in Delhi.",
    type: "Music video",
    genre: "Hip-hop",
    tone: "Hype",
    language: "Hinglish",
    artist: "DJ Raahi",
    credits: "Music & vocals: DJ Raahi\nDirected by: Neha K",
    audience: "Gen Z hip-hop fans in India",
  },
  {
    topic: "Trailer for a dark psychological thriller: a city that forgets one person every night, and the detective who wakes up as the next one.",
    type: "Trailer",
    genre: "Thriller",
    tone: "Dark",
    language: "Hindi",
    artist: "",
    credits: "",
    audience: "",
  },
];
