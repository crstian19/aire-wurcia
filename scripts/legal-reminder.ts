/** Prints a reminder every 30 days without a manual review of the legal facts, and nothing the other days. */
import { reviewReminder } from '../src/lib/norms';

process.stdout.write(reviewReminder(new Date().toISOString().slice(0, 10)));
