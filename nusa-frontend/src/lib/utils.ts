export function cn(
  ...inputs: Array<string | number | boolean | null | undefined>
): string {
  return inputs.filter((v) => typeof v === "string" && v.trim().length > 0).join(" ");
}
