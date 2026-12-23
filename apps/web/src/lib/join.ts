import { z } from "zod";
// Provisional UX only. The live room service will define the final code format.
export const joinCode = z
  .string()
  .trim()
  .regex(
    /^[0-9]{6}$/,
    "Enter exactly six digits, including any leading zeros.",
  );
