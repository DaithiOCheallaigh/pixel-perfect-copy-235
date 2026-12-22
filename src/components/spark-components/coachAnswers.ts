/** Sample answers, worded as in the Alpha prototype (public/embeds/spark-student.html). */
export interface CoachAnswer { title: string; intro?: string; groups: { heading?: string; items: string[] }[] }

export const SAMPLE_QUESTION = "Squamous cell vs adenocarcinoma";

const answers: { match: RegExp[]; answer: CoachAnswer }[] = [
  {
    match: [/squamous/, /adeno/],
    answer: {
      title: "Squamous cell vs adenocarcinoma",
      groups: [
        { heading: "Squamous cell carcinoma", items: ["Central (hilar)", "Strongest smoking link", "Cavitation", "Keratin pearls and intercellular bridges", "Hypercalcemia (PTHrP)"] },
        { heading: "Adenocarcinoma", items: ["Peripheral", "Most common in nonsmokers", "Glands and mucin; TTF-1/napsin A positive", "Targetable mutations", "Hypertrophic osteoarthropathy"] },
      ],
    },
  },
  {
    match: [/mnemonic|remember|memori[sz]e|memory/],
    answer: {
      title: "Memory hooks for lung tumors",
      groups: [{
        items: [
          "“Squamous and Small cell are Sentral” (central): both strongly smoking-linked",
          "Squamous → “Stones” (hypercalcemia, PTHrP) and cavitation",
          "Small cell → “SIADH and Steroids (ACTH)”, Lambert–Eaton",
          "Adeno → periphery, nonsmokers, clubbing",
        ],
      }],
    },
  },
  {
    match: [/(?<!non[ -])small[ -]cell|sclc\b(?<!nsclc)/],
    answer: {
      title: "Small cell carcinoma",
      intro: "A central tumor from neuroendocrine Kulchitsky cells: small round blue cells, chromogranin/synaptophysin/NSE positive, and almost always in smokers.",
      groups: [{
        items: [
          "Ectopic ADH → SIADH",
          "Ectopic ACTH → Cushing syndrome",
          "Lambert–Eaton: antibodies to presynaptic VGCC; weakness improves with repeated use",
          "Metastasizes early",
          "Managed with chemotherapy ± radiation rather than resection",
        ],
      }],
    },
  },
  {
    match: [/lung/, /types?\b|classif/],
    answer: {
      title: "The main lung cancer types at a glance",
      groups: [{
        items: [
          "Adenocarcinoma: most common overall and in nonsmokers/women; peripheral; TTF-1/napsin A; EGFR/ALK/ROS1 targets.",
          "Squamous cell: central, smoking, cavitation, keratin pearls, PTHrP → hypercalcemia.",
          "Small cell: central, smoking, neuroendocrine; ectopic ADH/ACTH, Lambert–Eaton; early metastasis; treated with chemo ± radiation, not surgery.",
          "Large cell: peripheral, anaplastic, poor prognosis; may secrete β-hCG.",
          "Carcinoid: low-grade neuroendocrine, endobronchial, younger nonsmokers.",
        ],
      }],
    },
  },
];

export const findAnswer = (question: string): CoachAnswer | undefined => {
  const q = question.toLowerCase();
  return answers.find((a) => a.match.every((m) => m.test(q)))?.answer;
};
