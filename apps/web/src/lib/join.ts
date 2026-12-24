import { z } from "zod";
export const joinCode = z
  .string()
  .trim()
  .regex(
    /^[0-9]{6}$/,
    "Enter exactly six digits, including any leading zeros.",
  );
