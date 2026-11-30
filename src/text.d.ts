/** Markdown files imported as text (`with { type: "text" }`); Bun inlines them into the bundle. */
declare module "*.md" {
  const text: string;
  export default text;
}
