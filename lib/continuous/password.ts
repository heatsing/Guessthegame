import { prime, rule, type Rule } from "./engine";

const numerals = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];
const products = [35, 24, 27, 18];
const months = [
  ["April", "may"],
  ["May", "june"],
  ["June", "july"],
  ["March", "april"],
];
const animals = [
  ["I hoot at night and turn my head almost all the way around.", "owl"],
  ["I purr, chase yarn and have whiskers.", "cat"],
  ["I fly at dusk and sleep upside down.", "bat"],
  ["I march in a colony and carry crumbs.", "ant"],
  ["I have a bushy tail and a reputation for being sly.", "fox"],
];
const tickets = [
  ["lfz", "key"],
  ["nbq", "map"],
  ["hfn", "gem"],
  ["jol", "ink"],
];
const signs = [
  ["Silent Umbrellas Nod", "sun"],
  ["Red Apples Pop", "rap"],
  ["Blue Umbrellas Spin", "bus"],
  ["Old Ants Knit", "oak"],
];
const colors = ["2acced", "ff2ebb", "ca2fee", "dce2ff"];
export const passwordVariants = 60;

export function challenge(index: number) {
  const i = index % passwordVariants;
  return {
    month: months[i % months.length],
    animal: animals[(i * 3) % animals.length],
    ticket: tickets[(i + Math.floor(i / 4)) % tickets.length],
    sign: signs[(i + Math.floor(i / 3)) % signs.length],
    hex: colors[(i + Math.floor(i / 5)) % colors.length],
    product: products[(i + Math.floor(i / 6)) % products.length],
    sum: 25 + (i % 6),
  };
}

function digits(s: string) {
  return s.match(/[0-9]/g) ?? [];
}
function runs(s: string): string[] {
  return s.match(/\d+/g) ?? [];
}
function digitSum(s: string) {
  return digits(s).reduce((a, b) => a + Number(b), 0);
}
function roman(s: string) {
  return (s.match(/[IVXLCDM]+/g) ?? []).map((n) => numerals.indexOf(n));
}
function validYear(y: string) {
  const n = Number(y);
  return /^20\d\d$/.test(y) && n % 4 === 0 && (n % 100 !== 0 || n % 400 === 0);
}
const contains = (term: string) => (s: string) => s.toLowerCase().includes(term);

export function passwordRules(index: number): Rule[] {
  const {
    month: [before, month],
    animal: [clue, animal],
    ticket: [cipher, ticket],
    sign: [phrase, sign],
    product,
    hex,
    sum,
  } = challenge(index);
  const mirror = animal.split("").reverse().join("");
  return [
    rule(
      "Make up a game password at least 5 characters long.",
      "Start with a made-up word. Never enter a real password.",
      (s) => s.length >= 5,
    ),
    rule("Include a digit.", "Any digit from 0 through 9 works.", (s) => /\d/.test(s)),
    rule("Add an uppercase letter.", "Try a capital G.", (s) => /[A-Z]/.test(s)),
    rule(
      "Include punctuation.",
      "Try a period or an exclamation mark.",
      (s) => /[!-~]/.test(s.replace(/[a-zA-Z0-9]/g, "")),
    ),
    rule(
      "Make all the digits add up to " + sum + ".",
      "Count each digit separately. For example, 18 contributes 9.",
      (s) => digitSum(s) === sum,
      { detail: (s) => "Digit sum " + digitSum(s) + " / " + sum },
    ),
    rule(
      "Include the full English name of the month after " + before + ".",
      "Write the month in lowercase to leave Roman numerals alone.",
      contains(month),
    ),
    rule(
      "Add a Roman numeral from I to X in uppercase.",
      "Use I, V or X. Separate numerals with punctuation.",
      (s) => roman(s).some((n) => n > 0),
    ),
    rule(
      "Name this animal in three letters. " + clue,
      "The animal starts with " + animal[0].toUpperCase() + ".",
      contains(animal),
    ),
    rule(
      "Multiply the Roman numerals to get " + product + ". Each group must be I through X.",
      "Separate groups with a dot. Only uppercase I, V, X, L, C, D and M count.",
      (s) => roman(s).every((n) => n > 0) && roman(s).reduce((v, n) => v * n, 1) === product,
      {
        detail: (s) =>
          "Groups " +
          (roman(s)
            .map((n) => (n > 0 ? String(n) : "invalid"))
            .join(" × ") || "—"),
      },
    ),
    rule(
      "Decode Rolo’s ticket. Shift each letter of “" + cipher + "” back one place and add the result.",
      "B becomes A. Your decoded word starts with " + ticket[0] + ".",
      contains(ticket),
    ),
    rule(
      "Include a four-digit leap year from 2000 to 2099, separate from other digits.",
      "In this range, look for a multiple of four. Punctuation can separate numbers.",
      (s) => runs(s).some(validYear),
    ),
    rule(
      "Keep exactly one lucky star in the password.",
      "Use the star button to insert ★ at the cursor.",
      (s) => s.split("★").length === 2,
      { action: "star" },
    ),
    rule(
      "Protect the star with square brackets.",
      "Put [ immediately before the star and ] immediately after it.",
      (s) => s.includes("[★]"),
    ),
    rule(
      "Add a separate three-digit palindrome with a different middle digit.",
      "The outer digits match. Try a pattern like 242.",
      (s) => runs(s).some((n) => n.length === 3 && n[0] === n[2] && n[0] !== n[1]),
    ),
    rule(
      "Rolo is hungry. Add his snack, :3, to the password.",
      "The snack adds three to the digit sum. Adjust another digit.",
      (s) => s.includes(":3"),
      { action: "snack" },
    ),
    rule("Move the snack right after the protected star.", "The closing bracket must touch the colon.", (s) =>
      s.includes("[★]:3"),
    ),
    rule(
      "Add the animal’s name again, this time backward.",
      "Keep the original animal too. Start the new copy with " + mirror[0] + ".",
      contains(mirror),
    ),
    rule(
      "Sparks! Tap all three sparks to save the treasure.",
      "Use the three spark buttons. Your text stays intact.",
      (_, e) => e.sparks === 7,
      { action: "sparks" },
    ),
    rule(
      "The sign reads “" + phrase + "”. Add its initials in order.",
      "Take the first letter of each word and join them.",
      contains(sign),
    ),
    rule(
      "Copy the lantern color as # plus six hex characters. RGB bytes are " + hex.match(/../g)!.join(" · ") + ".",
      "Remove the spaces between the three pairs and put # in front.",
      contains("#" + hex),
      { color: "#" + hex },
    ),
    rule(
      "Choose one letter to ban. It must stay out of the whole password.",
      "Pick a letter you can do without. Both uppercase and lowercase count.",
      (s, e) => !!e.banned && !s.toLowerCase().includes(e.banned),
      { action: "ban" },
    ),
    rule(
      "Add two identical vowels side by side.",
      "A double e works. Use lowercase to avoid changing the Roman product.",
      (s) => /([aeiou])\1/i.test(s),
    ),
    rule(
      "Keep exactly two Roman numeral groups.",
      "Use two factors of " + product + " from 1 to 10. Check for stray capital letters.",
      (s) => roman(s).length === 2,
    ),
    rule(
      "Add one correct addition fact in the form a+b=c. Use single digits.",
      "Zero is allowed. All three digits also count toward the sum.",
      (s) => [...s.matchAll(/(?<!\d)(\d)\+(\d)=(\d)(?!\d)/g)].some((m) => +m[1] + +m[2] === +m[3]),
    ),
    rule(
      "Include a leap year that is also a multiple of 100.",
      "One year fits both year rules. It starts with 20 and ends in 00.",
      (s) => runs(s).includes("2000"),
    ),
    rule(
      "Give Rolo a perch. Put exactly one @ in the password.",
      "One at sign is enough.",
      (s) => s.split("@").length === 2,
    ),
    rule(
      "The animal must appear before its mirror image.",
      "Read from left to right. Move the original animal ahead of the reversed name.",
      (s) =>
        s.toLowerCase().indexOf(animal) >= 0 && s.toLowerCase().indexOf(animal) < s.toLowerCase().indexOf(mirror),
    ),
    rule(
      "Start and finish with the same uppercase letter.",
      "Choose a capital that is not a Roman numeral. G works.",
      (s) => /^[A-Z]/.test(s) && s[0] === s.at(-1),
    ),
    rule(
      "Use a single exclamation mark, in the second position.",
      "The first two characters could be G!.",
      (s) => s[1] === "!" && s.split("!").length === 2,
    ),
    rule(
      "Put the star before the lantern’s hex code.",
      "Keep the brackets and the snack together when you move them.",
      (s) => s.includes("★") && s.indexOf("★") < s.toLowerCase().indexOf("#" + hex),
    ),
    rule(
      "Make the number of digits odd.",
      "A zero changes the count without changing the sum. Keep it separate from other numbers.",
      (s) => digits(s).length % 2 === 1,
      { detail: (s) => digits(s).length + " digits" },
    ),
    rule(
      "Include at least four hyphens as dividers.",
      "Hyphens also keep numbers and Roman groups apart.",
      (s) => s.split("-").length >= 5,
    ),
    rule(
      "Hide the password’s total length inside it as a separate number.",
      "Pick a target length first. Add that number, then pad with lowercase letters.",
      (s) => runs(s).includes(String(s.length)),
    ),
    rule(
      "Make the total length a prime number.",
      "Try 71, 73, 79, 83 or 89. Keep the length rule true as you edit.",
      (s) => prime(s.length),
    ),
    rule(
      "The two digits of your length must add up to 10.",
      "73 is a prime that works. Check the digit sum and update the embedded length.",
      (s) => s.length >= 10 && s.length < 100 && digitSum(String(s.length)) === 10,
    ),
  ];
}
