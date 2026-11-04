// All wording on the public pages comes from the foundation's brief.
// Edit here to change the text on the site.

export const WHO_WE_ARE =
  "Anita Puzenyui Foundation is a non-profit legal entity that provides a platform for physicians and other healthcare providers to conduct research and deliver medical services. The foundation was founded in 2014 by Rev. Dr. (Mrs.) Anita Israel Ango, and its head office is in Makurdi, Benue State.";

export const VISION =
  "To become a leading humanitarian healthcare organisation committed to improving the health and well-being of individuals, families and communities through accessible, affordable and sustainable healthcare services.";

export const MISSION =
  "To promote quality healthcare through medical outreach programmes, health education, disease prevention, research, rehabilitation and humanitarian support for vulnerable populations, particularly women, children, rural dwellers and economically disadvantaged individuals.";

export const CORE_VALUES = [
  {
    name: "Godliness",
    text: "The foundation is Christian-based, and everything we do is centred on God.",
  },
  { name: "Excellence", text: "Excellence is our hallmark." },
  { name: "Integrity", text: "Integrity is our watchword." },
];

export const PILLARS_INTRO =
  "The foundation's pillars are centred on Matthew 25:35–36 (KJV):";

export const SCRIPTURE_REF = "Matthew 25:35–36 (KJV)";
export const SCRIPTURE =
  "For I was an hungred, and ye gave me meat: I was thirsty, and ye gave me drink: I was a stranger, and ye took me in: Naked, and ye clothed me: I was sick, and ye visited me: I was in prison, and ye came unto me.";

export const ORGANOGRAM = {
  board: "Board of Directors",
  ceo: "CEO / Founder",
  directors: [
    "Director, Human Resources",
    "Director, Finance",
    "Director, Medical Services",
  ],
  hods: [
    "HOD, Pharmacy",
    "HOD, Childcare Services",
    "HOD, Dental Services",
    "HOD, Vaccination Services",
    "HOD, Maternity and Delivery",
    "HOD, Laboratory Services",
  ],
};

export const WHAT_WE_DO_INTRO = [
  "Anita Puzenyui Foundation is a non-profit organisation that provides healthcare and charity to people in different locations. As a Christ-centred organisation, we reach out to widows, orphans, the elderly and the less privileged in our communities.",
  "We also rehabilitate abused and vulnerable girls and women, and we hold full medical outreaches in our local communities twice a year.",
];

export const AIMS = [
  "To promote accessible and affordable healthcare services for underserved communities.",
  "To organise free medical outreaches in rural and urban communities.",
  "To provide reproductive health education and maternal healthcare awareness.",
  "To promote dental health education and the prevention of dental diseases, including NOMA (cancrum oris).",
  "To organise cancer awareness and screening programmes.",
  "To promote the prevention of HIV/AIDS, hepatitis, malaria and tuberculosis.",
  "To support children, pregnant women and elderly people with essential healthcare services.",
  "To promote immunisation and the prevention of childhood diseases.",
  "To provide health education in schools, churches and communities.",
  "To support people living with disabilities and other vulnerable populations.",
  "To conduct public health research and community health needs assessments.",
  "To collaborate with hospitals, universities, government agencies and international health organisations.",
  "To provide healthcare assistance to indigent patients.",
  "To promote environmental sanitation, personal hygiene and safe drinking water.",
];

export type ProgrammeIcon =
  | "outreach"
  | "reproductive"
  | "child"
  | "dental"
  | "prevention"
  | "education";

export const PROGRAMMES: {
  department: string;
  activities: string;
  icon: ProgrammeIcon;
}[] = [
  {
    department: "Medical Outreach",
    activities: "Free medical consultations and basic treatment",
    icon: "outreach",
  },
  {
    department: "Reproductive Health",
    activities: "Family planning, antenatal education and maternal health",
    icon: "reproductive",
  },
  {
    department: "Child Health",
    activities:
      "Immunisation awareness, nutrition and childhood disease prevention",
    icon: "child",
  },
  {
    department: "Dental Health",
    activities: "Dental health education, screening and NOMA prevention",
    icon: "dental",
  },
  {
    department: "Disease Prevention",
    activities: "Cancer, malaria, HIV/AIDS and hypertension awareness",
    icon: "prevention",
  },
  {
    department: "Community Health Education",
    activities: "School health programmes and community sensitisation",
    icon: "education",
  },
];

export const HUMANITARIAN = [
  "Free medical treatment",
  "Medical assistance for internally displaced persons (IDPs)",
  "Support for children with sickle cell disease",
  "Emergency medical assistance for vulnerable families",
];

export const SERVICES = [
  "Medical consultation",
  "Vaccination",
  "Minor surgery",
  "Gynaecological and obstetric consultation",
  "Antenatal consultation",
  "Laboratory and medical tests",
  "Delivery",
  "Health education",
  "Clinical counselling",
  "Family planning",
  "Humanitarian medical outreach",
];

export const PARTNER_INTRO = [
  "Investors and partners are needed to raise the sum of one million US dollars (US$1,000,000) for the construction of a facility in Makurdi, Benue State.",
  "Below is the list of medicines and medical equipment needed from friends and partners of Anita Puzenyui Foundation.",
];

export const NEEDS: { group: string; items: string[] }[] = [
  {
    group: "Laboratory equipment",
    items: [
      "X-ray machine with printer",
      "Ultrasound machine with printer",
      "Microscope",
      "Centrifuge",
      "Haematology analyser",
      "Blood glucose meter",
      "Urine dipsticks",
      "Blood pressure monitors",
      "Stethoscope",
    ],
  },
  {
    group: "Laboratory supplies",
    items: [
      "Test tubes",
      "Slides and coverslips",
      "Pipettes and tips",
      "Blood collection tubes",
      "Sterile gloves",
      "Disinfectant",
    ],
  },
  {
    group: "Pharmacy medications",
    items: [
      "Analgesics (Paracetamol, Ibuprofen)",
      "Antibiotics (Amoxicillin, Ciprofloxacin)",
      "Antihistamines (Diphenhydramine, Loratadine)",
      "Antipyretics (Paracetamol)",
      "Antiseptics (Hydrogen peroxide, Chlorhexidine)",
      "Antihypertensives (Amlodipine, Lisinopril)",
      "Diuretics (Furosemide)",
      "Antidiabetics (Metformin, Insulin)",
      "Emergency drugs (Adrenaline, Atropine)",
      "Anticonvulsants (Diazepam)",
    ],
  },
  {
    group: "Pharmacy supplies",
    items: ["Prescription bottles", "Labels", "Pill counters", "Measuring cups"],
  },
  {
    group: "Paediatric ward medications",
    items: [
      "Antipyretics (Paracetamol, Ibuprofen)",
      "Antibiotics (Amoxicillin, Ceftriaxone)",
      "Oral rehydration salts",
      "Vaccines (as per schedule)",
      "Antihistamines (Diphenhydramine)",
      "Antiemetics (Ondansetron)",
    ],
  },
  {
    group: "Paediatric ward equipment",
    items: [
      "Paediatric stethoscope",
      "Infant weighing scale",
      "Thermometers (digital, rectal)",
      "Nebuliser",
      "Suction apparatus",
    ],
  },
  {
    group: "Maternity and delivery ward medications",
    items: [
      "Oxytocin",
      "Misoprostol",
      "Magnesium sulphate",
      "Nifedipine",
      "Antibiotics (Ampicillin, Gentamicin)",
      "Pain relievers (Ibuprofen, Paracetamol)",
    ],
  },
  {
    group: "Maternity and delivery ward equipment",
    items: [
      "Delivery kits (forceps, scissors, clamps)",
      "Fetal heart monitor",
      "Infant warmer",
      "Blood pressure monitor",
      "IV fluids and administration sets",
    ],
  },
  {
    group: "Minor theatre medications",
    items: [
      "Local anaesthetics (Lidocaine)",
      "Antibiotics (Cefazolin)",
      "Pain relievers (Paracetamol, Ibuprofen)",
      "Sterile saline",
    ],
  },
  {
    group: "Minor theatre equipment",
    items: [
      "Surgical instruments (scalpels, scissors, forceps)",
      "Sutures and needles",
      "Sterile drapes and gowns",
      "Autoclave",
      "Electrosurgical unit",
    ],
  },
  {
    group: "Dental medications",
    items: [
      "Local anaesthetics (Lidocaine)",
      "Antibiotics (Amoxicillin)",
      "Analgesics (Ibuprofen)",
    ],
  },
  {
    group: "Dental equipment",
    items: [
      "Dental chair and light",
      "Dental handpieces",
      "Steriliser",
      "Dental mirrors, probes and explorers",
      "Suction apparatus",
      "Dental X-ray machine",
    ],
  },
  {
    group: "Ophthalmology medications",
    items: [
      "Antibiotic eye drops (Tobramycin)",
      "Anti-inflammatory eye drops (Prednisolone)",
      "Lubricating eye drops",
      "Mydriatic eye drops (Tropicamide)",
    ],
  },
  {
    group: "Ophthalmology equipment",
    items: [
      "Slit lamp",
      "Ophthalmoscope",
      "Visual acuity charts",
      "Tonometer",
      "Sterile eye patches",
    ],
  },
];

export const NEEDS_NOTE =
  "Each department should also have basic emergency supplies such as sterile gloves, masks, syringes and IV fluids.";
