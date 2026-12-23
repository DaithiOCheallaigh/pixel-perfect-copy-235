export type SparkFeatureId = "study-guide" | "ai-coach" | "exam-readiness";

type FeatureItem = { title: string; desc: string };
type FeatureVideo = { src: string; alt: string };

export interface FeatureSection {
  title: string;
  text?: string;
  /** One lead clip or screen, full width. */
  video?: FeatureVideo;
  image?: { src: string; alt: string };
  /** Smaller clips shown side by side, each with its own caption. */
  clips?: (FeatureItem & FeatureVideo)[];
  cards?: FeatureItem[];
  columns?: 2 | 3;
}

export interface SparkFeatureEntry {
  id: SparkFeatureId;
  title: string;
  /** One-line card description on the case study. */
  summary: string;
  purpose: string;
  /** Card preview: a still, with the clip played on hover or focus. */
  poster: string;
  video: FeatureVideo;
  sections: FeatureSection[];
  /** Components page entry that belongs to this feature. */
  component?: { id: string; label: string };
}

export const sparkFeatures: SparkFeatureEntry[] = [
  {
    id: "study-guide",
    title: "USMLE Study Guide",
    summary: "Every exam system, from progress down to the resource.",
    purpose:
      "Every USMLE system mapped to the student's progress. They drill from system to topic, then into the resources behind it: Osmosis videos, topic overviews, clinical cases and 3D anatomy.",
    poster: "/images/work/spark-study-guide-poster.webp",
    video: { src: "/videos/spark-study-guide.mp4", alt: "MedEd Workspace USMLE Study Guide drilling from system to topic" },
    sections: [
      {
        title: "From system to topic",
        text: "The guide follows the USMLE content outline. Opening a system lists its topics, each with a progress bar and the number of questions answered, so a student can see what they have covered and what they haven't started.",
        image: { src: "/images/work/spark-study-guide-system.webp", alt: "Respiratory System page listing its topics, each with a progress bar and questions answered" },
      },
      {
        title: "Everything on a topic in one panel",
        text: "Choosing a topic opens a panel over the list. The student's results and a Quiz button sit at the top, with the learning resources grouped by type underneath. Closing it returns them to the same list.",
        image: { src: "/images/work/spark-study-guide-topic.webp", alt: "Neoplasms panel open over the topic list, with results, a Quiz button and learning resources" },
      },
      {
        title: "What students can do",
        cards: [
          { title: "Start with the weakest system", desc: "Systems can be sorted by percentage correct, lowest first." },
          { title: "Search for a topic", desc: "A search field sits above the systems, and again above the topics inside each one." },
          { title: "Learn, then test", desc: "Resources and the quiz for a topic are in the same panel, one click apart." },
        ],
      },
    ],
    component: { id: "tool-rail", label: "See the study tools rail" },
  },
  {
    id: "ai-coach",
    title: "AI Coach",
    summary: "Help on the Study page and after a wrong answer.",
    purpose:
      "The Coach helps in two places. On the Study page, students can ask it anything before they pick a tool. In a quiz, it helps them work out why an answer was wrong.",
    poster: "/images/work/spark-ai-coach-poster.webp",
    video: { src: "/videos/spark-ai-coach.mp4", alt: "MedEd Workspace AI Coach explaining why a chosen answer doesn't fit" },
    sections: [
      {
        title: "In a quiz: diagnose, don't tutor",
        text: "After a wrong answer, students ask the Coach what they missed. It explains why their choice doesn't fit and which findings in the question point to the right answer, building clinical reasoning rather than handing out answers.",
      },
      {
        title: "On the Study page: start with a question",
        text: "Design partners asked for a more engaging home page with less hierarchy, one that starts with a question. So the Study page now opens with the AI Coach: a single prompt at the top, above the student's focus topics and progress.\n\nAsking a question opens a full-screen chat with the answer. I kept the first version deliberately small, with one free-text prompt and no menus of suggestions to read first, so the squads could start building a basic integration.",
        video: {
          src: "/videos/spark-coach-ask.mp4",
          alt: "Laptop showing a student typing a question into the AI Coach on the Study page, then reading the answer in the full-screen chat",
        },
        clips: [
          {
            title: "Turn an answer into practice",
            desc: "Follow-ups stay in the same chat, so a student can go from comparing two cancers to \"make flashcards on this\" without opening another tool.",
            src: "/videos/spark-coach-follow-up.mp4",
            alt: "Laptop showing a student asking the AI Coach to turn its answer into flashcards",
          },
          {
            title: "Pick up where they left off",
            desc: "Every chat is saved and named after its first question. Students can search, rename or delete chats, and reopen one to carry on.",
            src: "/videos/spark-coach-history.mp4",
            alt: "Laptop showing a student searching their saved AI Coach chats and reopening one",
          },
        ],
      },
      {
        title: "What students use it for",
        cards: [
          { title: "Understand a topic", desc: "Ask about anything on the syllabus in their own words, such as how two similar conditions differ." },
          { title: "Make study material", desc: "Ask for practice questions, flashcards or a clinical case on the topic they are working on." },
          { title: "Return to earlier work", desc: "Search past chats before an exam and reopen the explanation that helped the first time." },
        ],
      },
      {
        title: "How it helps students",
        columns: 2,
        cards: [
          { title: "A clear place to start", desc: "The page opens with \"What do you want to work on?\" A student who isn't sure which tool they need can begin with a question." },
          { title: "Help without losing their place", desc: "The Coach opens over the Study page. Closing it returns them to the same spot, with the cursor back in the prompt." },
          { title: "Clear about what is AI", desc: "Every reply is labelled \"Generated by AI\", and a reminder to check important information sits under every prompt." },
          { title: "Usable from the keyboard", desc: "Enter sends, Escape closes, focus stays inside the chat while it is open, and screen readers are told when a response is being prepared." },
        ],
      },
    ],
    component: { id: "ask-coach", label: "Try the Ask AI Coach component" },
  },
  {
    id: "exam-readiness",
    title: "Exam Readiness",
    summary: "Mock exams, a score predictor and results by topic.",
    purpose:
      "Diagnostic and full-length mock exams, a score predictor, strengths and weaknesses by topic, and a history of past tests, so students know where they stand before exam day.",
    poster: "/images/work/spark-readiness-poster.webp",
    video: { src: "/videos/spark-readiness.mp4", alt: "MedEd Workspace exam readiness view with score predictor and topic strengths" },
    sections: [
      {
        title: "A plan for the exam",
        text: "Test prep keeps the diagnostic test, the full-length mock exams and the score predictor on one page. Each test shows its status, its score or time left, and the next action, so a student can see what is done and what comes next.",
        image: { src: "/images/work/spark-readiness-plan.webp", alt: "USMLE Readiness Plan with a completed diagnostic test and two mock exams, one completed and one not started" },
      },
      {
        title: "Where they stand",
        text: "Performance opens with the five strongest and five weakest topics from previous tests. The breakdown underneath covers every discipline, with the student's score beside the average.",
        image: { src: "/images/work/spark-readiness-performance.webp", alt: "My performance page with ranked lists of strengths and weaknesses" },
      },
      {
        title: "What students can do",
        cards: [
          { title: "Act on a weak topic", desc: "Each row in the breakdown has a Test button, so practice starts from the result." },
          { title: "Look back at past tests", desc: "A second tab lists earlier tests with score, time per question and total time." },
          { title: "Predict a score", desc: "Students add their NBME practice scores to see how likely they are to pass Step 1." },
        ],
      },
    ],
  },
];

/** `id` doubles as the URL slug. */
export const getSparkFeature = (slug: string | undefined) => sparkFeatures.find((f) => f.id === slug);

export const nextSparkFeature = (id: SparkFeatureId) =>
  sparkFeatures[(sparkFeatures.findIndex((f) => f.id === id) + 1) % sparkFeatures.length];
