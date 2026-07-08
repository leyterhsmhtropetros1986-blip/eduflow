/** Μετάφραση συνηθισμένων Supabase Auth errors στα ελληνικά */
export function translateAuthError(message: string): string {
  const m = message.toLowerCase();

  if (m.includes("invalid login credentials") || m.includes("invalid email or password")) {
    return "Λάθος email ή κωδικός. Αν είναι η πρώτη σου φορά, κάνε Εγγραφή φροντιστηρίου.";
  }
  if (m.includes("email not confirmed")) {
    return "Το email δεν έχει επιβεβαιωθεί. Έλεγξε τα εισερχόμενά σου ή απενεργοποίησε email confirmation στο Supabase.";
  }
  if (m.includes("user already registered")) {
    return "Υπάρχει ήδη λογαριασμός με αυτό το email. Δοκίμασε Σύνδεση.";
  }
  if (m.includes("password should be at least")) {
    return "Ο κωδικός πρέπει να έχει τουλάχιστον 6 χαρακτήρες.";
  }
  if (m.includes("fetch failed") || m.includes("network") || m.includes("failed to fetch")) {
    return "Δεν υπάρχει σύνδεση με Supabase. Το project URL είναι λάθος ή λείπει ρύθμιση στο Vercel. Δημιούργησε project στο supabase.com, βάλε URL+key, κάνε Redeploy.";
  }
  if (m.includes("relation") && m.includes("does not exist")) {
    return "Λείπουν πίνακες Supabase. Τρέξε τα migrations 001 + 002 (βλ. supabase/SETUP.md).";
  }
  if (m.includes("jwt") || m.includes("apikey")) {
    return "Μη έγκυρο Supabase API key. Αντέγραψε το publishable/anon key από το Supabase Dashboard.";
  }

  return message;
}
