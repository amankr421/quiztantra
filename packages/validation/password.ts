// Keep this module runtime independent. Never send password candidates to a third party.
const common = new Set(
  "password pass passwd passcode passphrase passwrd pasword passwordpassword passwordqwerty passwort pword pwd admin administrator adminadmin root user username guest default changeme letmein welcome welcomehome qwerty qwertyuiop qwertyui qwertyuiopa qwertyuiopasdfghjkl qwertyuiopasdfghjklzxcvbnm qwe qazwsx qweasd asdf asdfgh asdfghjkl zxcvbn zxcvbnm abc abcdef abcdefgh abcdefghijklmnopqrstuvwxyz abcd abcdabcd abcabc iloveyou iloveu love loveyou princess sunshine monkey dragon football baseball soccer cricket india bharat indian pakistan computer internet secret superman batman naruto pokemon michael charlie master shadow hello helloworld hunter trustnoone test testing testuser tester example temp temporary school student teacher quiz quiztantra google facebook samsung apple microsoft linkedin instagram whatsapp mobile hacker freedom whatever nothing access login secure security newpassword mypassword mypass passwordis god angel darling family happy birthday beautiful baby lucky ninja starwars mustang summer winter spring autumn fall january february march april may june july august september october november december".split(
    " ",
  ),
);
const walks = [
  "01234567890",
  "1234567890",
  "abcdefghijklmnopqrstuvwxyz",
  "qwertyuiop",
  "asdfghjkl",
  "zxcvbnm",
  "1qaz2wsx3edc4rfv",
  "1q2w3e4r5t6y7u8i9o0p",
  "qazwsxedcrfvtgb",
  "qweasdzxc",
  "q1w2e3r4t5y6u7i8o9p0",
  "qwerty1234567890",
].flatMap((s) => [s, Array.from(s).reverse().join("")]);

function predictable(value: string) {
  // Normalize only for comparison. The original string goes to Argon2id.
  const folded = value.normalize("NFKC").toLowerCase();
  const compact = folded.replace(/[^\p{L}\p{N}]/gu, "");
  const letters = compact.replace(/\p{N}/gu, "");
  const substitutions: Record<string, string> = {
    "@": "a",
    $: "s",
    "0": "o",
    "1": "i",
    "3": "e",
    "4": "a",
    "5": "s",
    "7": "t",
    "8": "b",
  };
  const decoded = folded
    .replace(/^[\d\W]+|[\d\W]+$/g, "")
    .replace(/[@$0134578]/g, (c) => substitutions[c]!)
    .replace(/[^a-z]/g, "");
  return (
    common.has(letters) ||
    common.has(decoded) ||
    new Set(Array.from(folded)).size < 4 ||
    (letters.length >= 3 && new Set(Array.from(letters)).size === 1) ||
    /^(.+)\1+$/u.test(compact) ||
    walks.some(
      (w) =>
        w.includes(compact) || (letters.length >= 4 && w.includes(letters)),
    )
  );
}

export function passwordIssue(value: string): string {
  const length = Array.from(value).length;
  if (length < 8 || length > 128) return "Use 8–128 characters.";
  if (!/[0-9]/.test(value)) return "Add a digit (0–9).";
  if (!/[\p{P}\p{S}]/u.test(value))
    return "Add a special character such as ! or #.";
  if (predictable(value))
    return "Choose a less common password. Avoid sequences and repeated patterns.";
  return "";
}
export function adminPasswordIssue(value: string) {
  if (Array.from(value).length < 12) return "Use at least 12 characters.";
  if (!/[A-Z]/.test(value)) return "Add an uppercase letter.";
  if (!/[a-z]/.test(value)) return "Add a lowercase letter.";
  return passwordIssue(value);
}
export const mismatch = "Passwords do not match.";
