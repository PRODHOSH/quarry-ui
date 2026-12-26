export const LINKS = [
  { href: "#prices", label: "Prices" },
  { href: "#first-visit", label: "First visit" },
  { href: "#questions", label: "Questions" },
];

export type Treatment = { id: string; name: string; text: string; time: string; price: number; plan: number };

/** `plan` is the price for people on the yearly plan. */
export const TREATMENTS: Treatment[] = [
  { id: "check-up", name: "Check-up", text: "Exam, gum check and a straight answer", time: "30 min", price: 55, plan: 0 },
  { id: "clean", name: "Clean and polish", text: "With a hygienist, no scraping noises we can avoid", time: "40 min", price: 78, plan: 0 },
  { id: "filling", name: "White filling", text: "Matched to your own shade", time: "45 min", price: 140, plan: 119 },
  { id: "root", name: "Root canal", text: "One long visit instead of three short ones", time: "90 min", price: 520, plan: 442 },
  { id: "crown", name: "Crown", text: "Scanned, milled and fitted the same day", time: "2 h", price: 690, plan: 586 },
  { id: "aligners", name: "Clear aligners", text: "Whole treatment, retainers included", time: "6 to 12 months", price: 2400, plan: 2040 },
];
export const PLAN = 16;

export const FIRST_VISIT = [
  { at: "0 min", title: "A chair, not a queue", text: "You go straight through. Your forms were done on your phone." },
  { at: "5 min", title: "We talk first", text: "What hurts, what worries you, and what happened last time." },
  { at: "15 min", title: "A look around", text: "Photos and a scan on the screen, so you see what we see." },
  { at: "25 min", title: "A written plan", text: "What needs doing now, what can wait, and what each part costs." },
];

export const QUESTIONS = [
  { q: "I haven’t been for years. Will you tell me off?", a: "No. Most new patients say the same thing. We start from where you are, and we won’t lecture you." },
  { q: "I’m nervous. What can you do?", a: "Book a longer visit at no extra cost, agree a hand signal that stops everything, and ask for sedation if you want it." },
  { q: "Do you see children?", a: "Yes, from the first tooth. Check-ups are free until the age of twelve when a parent is a patient." },
  { q: "Can I pay in parts?", a: "Anything over €200 can be split over six months without interest." },
];

export const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"];
/** Free times on each day. */
export const TIMES: Record<string, string[]> = {
  Mon: ["08:30", "11:00", "16:15"],
  Tue: ["09:15", "10:45", "13:30", "17:00"],
  Wed: ["12:00", "18:30"],
  Thu: ["08:00", "09:30", "14:15", "15:45"],
  Fri: ["10:00", "13:00"],
};
